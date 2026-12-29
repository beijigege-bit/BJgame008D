import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import C from '../assets/scripts/RiderCore.ts';
import {THEMES} from '../assets/scripts/RiderThemes.ts';
import {equipmentProfile,shockRelief,recommendEquipment,themeApplicable,VEHICLE_TRAITS} from '../assets/scripts/RiderEquipmentTraits.ts';
import {climateFor} from '../assets/scripts/RiderClimate.ts';
import {Ledger} from '../server/ledger.mjs';
registerHooks({resolve(spec,ctx,next){if(ctx.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(spec))return next(spec+'.ts',ctx);return next(spec,ctx)}});
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const day={weather:'clear',period:'day'},rain={weather:'rain',period:'day'},night={weather:'clear',period:'night'};
const short={mode:'normal',order:{distance:420,fragility:1.25}},long={mode:'normal',order:{distance:560,fragility:1.25}},stable={mode:'normal',order:{distance:420,fragility:.65}},pair={...short,mode:'pair'};
const pr=(gear,theme,p=short,climate=day,deadline=60)=>equipmentProfile(gear,theme,p,climate,deadline);
const loss=(profile,type='water',held=false,progress=.7)=>shockRelief(profile,type,held,progress).factor;
test('profession vehicles have situational advantages and real tradeoffs rather than an all-purpose highest tier',()=>{
 assert.ok(VEHICLE_TRAITS[0].shift<VEHICLE_TRAITS[1].shift&&VEHICLE_TRAITS[1].shift<VEHICLE_TRAITS[2].shift&&VEHICLE_TRAITS[2].shift<VEHICLE_TRAITS[3].shift);
 assert.ok(VEHICLE_TRAITS[1].boost<VEHICLE_TRAITS[0].boost&&VEHICLE_TRAITS[1].boost<VEHICLE_TRAITS[3].boost);
 assert.equal(pr(2,'classic').steady,.34);assert.equal(pr(3,'classic').steady,.27);
 assert.equal(pr(3,'classic',long,day,80).steady,.48);assert.equal(pr(3,'classic',pair).steady,.48);
 assert.ok(loss(pr(2,'classic'))<loss(pr(3,'classic')));
});
test('theme advantages are conditional and never reward speeding or soften collisions; combined relief is bounded',()=>{
 assert.equal(loss(pr(0,'classic')),.94);
 assert.equal(loss(pr(0,'lemon')),.82);assert.equal(loss(pr(0,'lemon',stable)),1);
 assert.equal(loss(pr(0,'ocean',short,rain)),.78);assert.equal(loss(pr(0,'ocean')),1);
 assert.equal(pr(0,'night',short,night).earlyWarning,true);assert.equal(pr(0,'night').earlyWarning,false);
 assert.equal(loss(pr(0,'lion',long,day,80),'water',false,.49),1);
 assert.equal(loss(pr(0,'lion',long,day,80),'water',false,.5),.8);
 assert.equal(loss(pr(0,'lion',short,day,60)),1);
 for(let gear=0;gear<4;gear++)for(const t of THEMES)for(const p of [short,long,stable,pair])for(const c of [day,rain,night]){
  const profile=pr(gear,t.id,p,c,80);assert.ok(loss(profile)>=.65&&loss(profile)<=1);
  assert.equal(loss(profile,'water',true),1);
  for(const kind of ['motor','goose','box','barrier','cart','cone'])assert.equal(loss(profile,kind),1);
 }
});
test('recommendations respond to current order and environment, never suggest locked equipment',()=>{
 assert.equal(recommendEquipment(3,{...short,mode:'urgent'},day,35).vehicle,1);
 assert.equal(recommendEquipment(3,stable,day,60).vehicle,0);
 assert.equal(recommendEquipment(3,short,rain,60).vehicle,2);
 assert.deepEqual(recommendEquipment(3,long,day,80),{vehicle:3,theme:'lion'});
 assert.equal(recommendEquipment(2,stable,night,60).theme,'night');
 assert.equal(recommendEquipment(1,short,rain,60).theme,'ocean');
 assert.equal(recommendEquipment(0,short,day,60).theme,'lemon');
 for(let rank=0;rank<4;rank++)for(const p of [short,long,stable,pair])for(const c of [day,rain,night]){
  const r=recommendEquipment(rank,p,c,80);assert.ok(r.vehicle<=rank);assert.ok(THEMES.find(t=>t.id===r.theme).xp<=C.GEAR[rank].xp);
  assert.ok(themeApplicable(r.theme,p,c,80));
 }
});
function run(index,vehicle,theme,orderOverride={}){
 const s=C.empty();s.xp=360;s.nextOrder=s.dispatch.cursor=index;C.equipGear(s,vehicle);C.equipTheme(s,theme);const p=C.pick(s,0);C.accept(s,p.assignmentId,0);const accepted=C.pick(s,0);
 return new RideRun({...accepted,order:{...accepted.order,...orderOverride}},s.xp);
}
test('actual native simulation applies vehicle response, theme shock relief and night warning without changing route speed caps or deadline',()=>{
 const a=run(0,0,'classic'),b=run(0,3,'classic');a.lane=2;b.lane=2;a.tick(.07);b.tick(.07);assert.ok(a.x>b.x);
 const e=run(0,1,'classic'),f=run(0,2,'classic');e.held=f.held=true;e.tick(.08);f.tick(.08);assert.ok(e.speed>f.speed);assert.equal(e.timing.speedFactor,f.timing.speedFactor);assert.equal(e.timing.deadline,32);
 const classic=run(0,0,'classic'),lemon=run(0,0,'lemon');classic.hit({at:0,lane:1,type:'water',hit:true});lemon.hit({at:0,lane:1,type:'water',hit:true});assert.ok(lemon.quality>classic.quality);assert.equal(lemon.time,classic.time);assert.ok(lemon.message.includes('饮品卡座'));
 const ca=run(0,0,'classic'),la=run(0,0,'lemon');ca.hit({at:0,lane:1,type:'motor',hit:true});la.hit({at:0,lane:1,type:'motor',hit:true});assert.equal(ca.quality,la.quality);
 const rainy=run(2,2,'ocean'),normal=run(2,2,'classic');rainy.hit({at:0,lane:1,type:'water',hit:true});normal.hit({at:0,lane:1,type:'water',hit:true});assert.ok(rainy.quality>normal.quality);
 const early=run(1,1,'night'),base=run(1,1,'classic');assert.equal(early.warningRange,64);assert.equal(base.warningRange,42);assert.equal(early.hazardRange,44);
 const gate=early.nextGate;early.distance=gate.at-50/early.worldScale;base.distance=early.distance;assert.ok(early.pilotHint.includes('星夜预警'));assert.ok(!base.pilotHint.includes('星夜预警'));
});
test('server-held accepted theme is immutable through resume and settlement; next order uses queued choice',()=>{
 const l=new Ledger(':memory:',()=>0),a=l.create(),s=l.snapshot(a.token).state;s.xp=360;l.db.prepare('UPDATE accounts SET state=? WHERE id=?').run(JSON.stringify(s),a.id);
 let r=l.dispatch(a.token,{opId:'select-lemon',action:'equipment-theme',theme:'lemon'});const p=C.pick(r.snapshot.state,0);
 r=l.dispatch(a.token,{opId:'accept-theme',action:'accept',assignmentId:p.assignmentId});assert.equal(r.snapshot.state.dispatch.assigned.equipmentTheme,'lemon');
 r=l.dispatch(a.token,{opId:'queue-theme',action:'equipment-theme',theme:'ocean'});assert.equal(r.result.nextOrder,true);assert.equal(r.snapshot.state.equipmentTheme,'ocean');assert.equal(C.currentTheme(r.snapshot.state),'lemon');
 const result=l.settle(a.token,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,complete:false,quality:0,violations:0,distance:0});
 assert.equal(result.result.equipmentTheme,'lemon');assert.equal(C.currentTheme(result.snapshot.state),'ocean');l.db.close();
});
