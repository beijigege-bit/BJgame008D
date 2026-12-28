import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {Ledger}=await import('../server/ledger.mjs');
const NOW=Date.UTC(2026,11,28,10,0);
function state(gear=0){const s=C.empty();s.player='long-order-test';s.nextOrder=s.dispatch.cursor=1;s.xp=C.GEAR[gear].xp;return s}
test('order-list preview, accepted second assignment, reload and server all agree on 1060m and 96s; unrelated modes and later O02 are unchanged',()=>{
 const s=C.empty();s.player='long-order-test';const first=C.pick(s,NOW),preview=C.previewOffer(s,'normal',NOW);
 assert.equal(first.order.id,'O01');assert.equal(first.order.distance,380);assert.equal(preview.order.id,'O02');
 assert.equal(preview.base.distance,1060);assert.equal(preview.order.distance,1060);assert.equal(C.routePlan(preview.order,preview.index,0).timing.deadline,96);
 assert.ok(C.accept(s,first.assignmentId,NOW).ok);C.settle(s,{id:first.assignmentId,assignmentId:first.assignmentId,orderId:first.order.id,distance:first.order.distance,complete:true,quality:100,good:true,violations:0},NOW);
 const actual=C.pick(s,NOW);assert.equal(actual.order.distance,preview.order.distance);assert.equal(actual.order.longTrial,true);
 assert.ok(C.accept(s,actual.assignmentId,NOW).ok);const restored=C.pick(C.restore(JSON.stringify(s)),NOW);
 assert.equal(restored.order.distance,1060);assert.equal(C.routePlan(restored.order,restored.index,0).pilot.gates.length,24);
 assert.equal(C.routePlan(restored.order,restored.index,0).pickups.length,42);
 const after=state(3);after.nextOrder=10;const next=C.pick(after,NOW);
 assert.equal(next.order.id,'O02');assert.equal(next.order.distance,420);assert.notEqual(C.timingFor(next.order,next.index).deadline,96);
 for(const mode of ['urgent','pair']){const offer=C.modeOffer(after,mode,NOW);assert.ok(offer.available);assert.equal(offer.base.distance,420);assert.notEqual(C.timingFor(offer.order,offer.index).deadline,96);}
 const db=new Ledger(':memory:',()=>NOW),a=db.create();let p=C.pick(a.state,NOW);
 db.dispatch(a.token,{opId:'long-accept-first',action:'accept',assignmentId:p.assignmentId});
 db.settle(a.token,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,distance:p.order.distance,quality:100,complete:true,good:true,violations:0});
 const snap=db.snapshot(a.token),b=C.pick(snap.state,NOW);assert.equal(b.order.distance,1060);
 db.dispatch(a.token,{opId:'long-accept-second',action:'accept',assignmentId:b.assignmentId});
 const active=C.pick(db.snapshot(a.token).state,NOW);assert.equal(C.routePlan(active.order,active.index,C.gearFor(snap.state.xp)).timing.deadline,96);
 const ids=C.routePlan(active.order,active.index,C.gearFor(snap.state.xp)).pickups.map(x=>x.id);
 const receipt=db.settle(a.token,{id:b.assignmentId,assignmentId:b.assignmentId,orderId:b.order.id,quality:100,distance:b.order.distance,violations:0,complete:true,experienceIds:ids,timingVersion:5,rideSeconds:88}).result;
 assert.equal(receipt.deadline,96);assert.equal(receipt.distance,1060);assert.equal(receipt.xpPickup,42);assert.equal(receipt.lateSeconds,0);db.close();
});

function ride(gear,hz,policy){
 const s=state(gear);let p=C.pick(s,NOW);assert.ok(C.accept(s,p.assignmentId,NOW).ok);p=C.pick(s,NOW);p.plotSeed='long-trial-fixed';
 const run=new RideRun(p,s.xp);run.enableRoadTrip();
 const points=[...run.pilot.gates.map(g=>({at:g.at,lane:g.lane,kind:g.kind})),...run.pickups.map(g=>({at:g.at,lane:g.lane,kind:'star'}))].sort((a,b)=>a.at-b.at);
 const dt=1/hz;let result,max=0;
 for(let j=0;j<hz*150;j++){
  const pos=run.distance*run.worldScale,next=points.find(g=>g.at>=run.distance-1e-7),park=run.distance>=run.parkingAt;
  const slow=run.pilot.gates.some(g=>!g.passed&&g.kind==='slow'&&(g.at-run.distance)*run.worldScale<=15),h=run.trip.approachingHazard(pos),gate=run.trip.approach(pos);
  if(park)run.lane=run.stopLane;else if(next)run.lane=next.lane;
  run.held=(policy==='boost'||policy==='mixed'&&(run.rideSeconds%4)<1.6)&&!park&&!slow&&!(h&&h.at-pos<20)&&!(gate&&gate.entry-pos<17);
  result=run.tick(dt);max=Math.max(max,run.speed);
  if(result==='road'){const choices=run.trip.pending.incident.choices;const pick=choices.map((v,i)=>({v,i})).filter(x=>!x.v.violation).sort((a,b)=>a.v.seconds-b.v.seconds)[0];assert.ok(run.trip.choose(run,pick.i));}
  if(result==='event')assert.ok(run.resolve(true));
  if(result==='complete'||result==='failed')break;
 }
 return {run,result,max};
}
test('long playable route retains bicycle/electric velocity relation, real road encounters, and satisfying mixed-throttle duration',()=>{
 for(let gear=0;gear<4;gear++)for(const hz of [30,60,120])for(const policy of ['mixed','boost']){
  const {run,result,max}=ride(gear,hz,policy),msg=[gear,hz,policy,result,run.rideSeconds.toFixed(2),run.quality,run.experience,run.safeGates].join(' ');
  assert.equal(result,'complete',msg);assert.ok(run.quality>=75,msg);assert.equal(run.violations,0,msg);
  assert.ok(run.time>0,msg);assert.ok(max<=25.0001,msg);assert.equal(run.timing.deadline,96);assert.equal(run.pilot.gates.length,24);
  assert.equal(run.pickups.length,42);assert.ok(run.experience>=39,msg);assert.equal(run.safeGates,24,msg);
  assert.ok(run.roadEvents.some(v=>v.kind==='elder'),msg);
  if(gear===0&&policy==='mixed')assert.ok(run.rideSeconds>=80&&run.rideSeconds<=100,msg);
 }
});
