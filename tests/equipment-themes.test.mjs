import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import C from '../assets/scripts/RiderCore.ts';
import {THEMES,activeTheme,equipTheme} from '../assets/scripts/RiderThemes.ts';
import {Ledger} from '../server/ledger.mjs';
registerHooks({resolve(spec,ctx,next){return spec==='./ClayMesh'?next(spec+'.ts',ctx):next(spec,ctx)}});
const model=await import('../assets/scripts/Courier.ts');
const digest=m=>createHash('sha256').update(JSON.stringify([m.positions,m.colors,m.indices])).digest('hex');
test('four independently modelled cosmetics work at every vehicle class; every surface is finite and GPU-index safe',()=>{
 for(let level=0;level<4;level++){
  const variants=THEMES.map(t=>[model.chassis(level,true,t.id),model.chassis(level,false,t.id),model.cargo(level,t.id),model.jacket(t.id),model.helmet(level===3,t.id)]);
  for(let component=0;component<5;component++)assert.equal(new Set(variants.map(v=>digest(v[component]))).size,5);
  for(const m of variants.flat()){
   const n=m.positions.length/3;assert.ok(n>0&&n<65536);assert.equal(m.colors.length,4*n);assert.equal(m.normals.length,3*n);
   assert.ok([...m.positions,...m.normals,...m.colors].every(Number.isFinite));
   assert.ok(m.indices.every(v=>Number.isInteger(v)&&v>=0&&v<n));
  }
 }
});
test('theme choice validates experience, survives old-save migration, and never changes XP, dispatch, gear or routes',()=>{
 const s=C.empty(),assignment=C.pick(s,0),route=C.routePlan(assignment.order,assignment.index,0);assert.equal(activeTheme(s),'classic');
 assert.equal(equipTheme(s,'lion').ok,false);assert.equal(equipTheme(s,'unknown').ok,false);
 assert.equal(equipTheme(s,'lemon').ok,true);assert.equal(C.gearFor(s.xp),0);assert.equal(C.pick(s,0).assignmentId,assignment.assignmentId);
 assert.deepEqual(C.routePlan(assignment.order,assignment.index,0),route);
 assert.equal(C.restore(JSON.stringify(s)).equipmentTheme,'lemon');delete s.equipmentTheme;assert.equal(C.restore(JSON.stringify(s)).equipmentTheme,'classic');
 s.xp=360;for(const t of THEMES)assert.equal(equipTheme(s,t.id).ok,true);
 assert.equal(C.restore(JSON.stringify(s)).equipmentTheme,'lion');assert.equal(C.restore(JSON.stringify({...s,xp:0})).equipmentTheme,'classic');
});
test('authoritative ledger persists equip choice, rejects locked themes and preserves dispatch without charge',()=>{
 const l=new Ledger(':memory:',()=>0),a=l.create(),orig=l.snapshot(a.token).state;
 const denied=l.dispatch(a.token,{opId:'locked-theme',action:'equipment-theme',theme:'lion'});assert.equal(denied.result.ok,false);assert.equal(denied.snapshot.state.equipmentTheme,'classic');
 const eq=l.dispatch(a.token,{opId:'equip-lemon',action:'equipment-theme',theme:'lemon'});assert.equal(eq.result.ok,true);
 assert.equal(l.snapshot(a.token).state.equipmentTheme,'lemon');assert.equal(eq.snapshot.state.xp,orig.xp);assert.deepEqual(eq.snapshot.state.ledger,orig.ledger);assert.deepEqual(eq.snapshot.state.dispatch,orig.dispatch);
 assert.equal(l.dispatch(a.token,{opId:'equip-lemon',action:'equipment-theme',theme:'lion'}).duplicate,true);
 l.db.close();
});

test('all activated career gear can be selected; switching never demotes career or auto-replaces a pinned choice',()=>{
 const s=C.empty();s.xp=175;assert.equal(C.equippedGear(s),2);
 assert.equal(C.equipGear(s,3).ok,false);assert.equal(C.equipGear(s,-1).ok,false);assert.equal(C.equipGear(s,'1').ok,false);
 const original=C.pick(s,0);for(const gear of [0,1,2,0])assert.equal(C.equipGear(s,gear).ok,true);
 s.xp=360;assert.equal(C.gearFor(s.xp),3);assert.equal(C.equippedGear(s),0);assert.equal(C.pick(s,0).assignmentId,original.assignmentId);
 assert.equal(C.refusalInfo(s,0).limit,3);assert.equal(C.equipTheme(s,'lion').ok,true);
 assert.equal(C.restore(JSON.stringify(s)).equippedGear,0);assert.equal(C.restore(JSON.stringify(s)).equipmentTheme,'lion');
 const old={...s};delete old.equippedGear;assert.equal(C.equippedGear(C.restore(JSON.stringify(old))),3);
 assert.equal(C.equippedGear(C.restore(JSON.stringify({...s,equippedGear:100}))),3);
});

test('accepted normal, long and pair assignments lock their vehicle; later choice applies without rerolling or changing professional rank',()=>{
 for(const mode of ['normal','long','pair']){
  const s=C.empty();s.xp=360;s.nextOrder=s.dispatch.cursor=3;C.equipGear(s,0);
  const p=C.pick(s,0),accepted=mode==='long'?C.acceptLong(s,p.assignmentId,0):C.accept(s,p.assignmentId,0,mode);
  assert.equal(accepted.ok,true);const a=C.pick(s,0);assert.equal(a.vehicleGear,0);
  const result=C.equipGear(s,3);assert.equal(result.nextOrder,true);assert.equal(C.currentGear(s),0);assert.equal(C.equippedGear(s),3);
  const restored=C.restore(JSON.stringify(s)),resumed=C.pick(restored,0);
  assert.equal(resumed.assignmentId,a.assignmentId);assert.equal(resumed.vehicleGear,0);
  assert.equal(C.rideGear(resumed,restored.xp),0);assert.equal(C.refusalInfo(restored,0).limit,3);
  // Can fail/settle the active order normally; next order adopts the new vehicle.
  const receipt=C.settle(restored,{id:resumed.assignmentId,assignmentId:resumed.assignmentId,orderId:resumed.order.id,complete:false,good:false,quality:0,violations:0,distance:0},0);
  assert.equal(receipt.vehicleGear,0);assert.equal(C.currentGear(restored),3);
 }
});

test('server validates selected career gear and persists choice while protecting the accepted assignment',()=>{
 const l=new Ledger(':memory:',()=>0),a=l.create();
 let r=l.dispatch(a.token,{opId:'lock-career',action:'equipment-gear',gear:1});assert.equal(r.result.ok,false);
 // Set the test fixture to authentic max XP; no live account mutation.
 const s=l.snapshot(a.token).state;s.xp=360;l.db.prepare('UPDATE accounts SET state=? WHERE id=?').run(JSON.stringify(s),a.id);
 r=l.dispatch(a.token,{opId:'equip-bike',action:'equipment-gear',gear:0});assert.equal(r.result.ok,true);
 const p=C.pick(r.snapshot.state,0);r=l.dispatch(a.token,{opId:'accept-bike',action:'accept',assignmentId:p.assignmentId});
 assert.equal(r.snapshot.state.dispatch.assigned.vehicleGear,0);
 r=l.dispatch(a.token,{opId:'queue-scooter',action:'equipment-gear',gear:3});
 assert.equal(r.result.nextOrder,true);assert.equal(l.snapshot(a.token).state.equippedGear,3);assert.equal(l.snapshot(a.token).state.dispatch.assigned.vehicleGear,0);
 const result=l.settle(a.token,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,complete:false,quality:0,violations:0,distance:0});
 assert.equal(result.result.vehicleGear,0);assert.equal(result.snapshot.state.equippedGear,3);
 l.db.close();
});
