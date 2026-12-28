import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from "node:module";
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {Ledger}=await import('../server/ledger.mjs');
const NOW=Date.UTC(2026,11,28,10,0);
function state(gear=0){const s=C.empty();s.player='long-order-test';s.nextOrder=s.dispatch.cursor=1;s.xp=C.GEAR[gear].xp;return s}
test('lower long order is optional at every progression/gear; restore pending normal assignment and quotas exactly',()=>{
 for(let index=0;index<30;index++)for(let gear=0;gear<4;gear++){
  const s=state(gear);s.nextOrder=s.dispatch.cursor=index;
  const first=C.pick(s,NOW),quota=C.refusalInfo(s,NOW),refresh=C.refreshInfo(s,NOW),preview=C.previewOffer(s,'normal',NOW);
  assert.equal(first.order.distance,C.orders[index].distance);assert.equal(first.index,index);
  assert.equal(preview.order.id,'O02');assert.equal(preview.order.distance,1060);assert.equal(preview.index,1);assert.ok(preview.available);
  const plan=C.routePlan(preview.order,preview.index,gear);assert.equal(plan.timing.deadline,96);assert.equal(plan.pilot.gates.length,24);assert.equal(plan.pickups.length,70);
  assert.equal(C.acceptLong(s,'wrong',NOW).ok,false);assert.ok(C.acceptLong(s,first.assignmentId,NOW).ok);
  const actual=C.pick(s,NOW);assert.notEqual(actual.assignmentId,first.assignmentId);assert.equal(actual.order.distance,1060);assert.ok(actual.accepted);assert.ok(actual.order.longTrial);
  assert.equal(s.nextOrder,index);assert.equal(C.acceptLong(s,actual.assignmentId,NOW).ok,false);assert.equal(C.accept(s,first.assignmentId,NOW).ok,false);assert.equal(C.refuse(s,actual.assignmentId,NOW).ok,false);
  assert.equal(C.refresh(s,actual.assignmentId,NOW).ok,false);assert.equal(C.longOffer(s,NOW).available,false);const suspended=C.previewOffer(s,'normal',NOW);assert.ok(suspended.suspended);assert.equal(suspended.assignmentId,first.assignmentId);assert.equal(suspended.order.distance,first.order.distance);assert.equal(suspended.available,false);
  const restored=C.restore(JSON.stringify(s)),active=C.pick(restored,NOW);assert.equal(active.assignmentId,actual.assignmentId);assert.equal(active.order.distance,1060);assert.equal(active.index,1);
  const r=C.settle(restored,{id:active.assignmentId,assignmentId:active.assignmentId,orderId:active.order.id,distance:1060,complete:true,quality:100,good:true,violations:0,timingVersion:5,rideSeconds:88,experienceIds:plan.pickups.map(v=>v.id)},NOW);
  assert.equal(r.deadline,96);assert.equal(r.distance,1060);assert.equal(r.xpPickup,70);assert.ok(r.longTrial);assert.equal(restored.nextOrder,index);assert.equal(restored.dispatch.cursor,index);
  const pending=C.pick(restored,NOW);assert.equal(pending.assignmentId,first.assignmentId);assert.equal(pending.plotSeed,first.plotSeed);assert.equal(pending.order.id,first.order.id);assert.equal(pending.event.id,first.event.id);assert.equal(pending.accepted,false);
  assert.equal(C.refusalInfo(restored,NOW).used,quota.used);assert.equal(C.refreshInfo(restored,NOW).used,refresh.used);
 }
});
test('ordinary second progression is restored to 420m/39s and upper accept cannot be replaced; long trial remains selectable again',()=>{
 const s=C.empty(),first=C.pick(s,NOW);assert.ok(C.accept(s,first.assignmentId,NOW).ok);
 assert.equal(C.acceptLong(s,first.assignmentId,NOW).ok,false);
 C.settle(s,{id:first.assignmentId,assignmentId:first.assignmentId,orderId:first.order.id,distance:first.order.distance,complete:true,quality:100,good:true,violations:0},NOW);
 const short=C.pick(s,NOW);assert.equal(short.order.id,'O02');assert.equal(short.order.distance,420);assert.equal(C.timingFor(short.order,short.index).deadline,39);assert.ok(!short.order.longTrial);
 assert.ok(C.longOffer(s,NOW).available);assert.ok(C.acceptLong(s,short.assignmentId,NOW).ok);
 const p=C.pick(s,NOW);const r=C.settle(s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,distance:420,complete:true,quality:100,good:true,violations:0},NOW);
 assert.ok(!r.complete,'A short run cannot claim long credit');assert.equal(r.xp,0);assert.equal(C.pick(s,NOW).assignmentId,short.assignmentId);
 for(const mode of ['urgent','pair']){const after=state(3);after.nextOrder=10;const offer=C.modeOffer(after,mode,NOW);assert.ok(offer.available);assert.equal(offer.base.distance,420);assert.notEqual(C.timingFor(offer.order,offer.index).deadline,96);assert.ok(C.accept(after,offer.assignmentId,NOW,mode).ok);assert.equal(C.acceptLong(after,offer.assignmentId,NOW).ok,false)}
});
test('authenticated server long action uses durable unique assignment and idempotent settle, restores original pending primary',()=>{
 const db=new Ledger(':memory:',()=>NOW),a=db.create(),primary=C.pick(a.state,NOW);
 assert.throws(()=>db.dispatch('invalid',{opId:'long-unauthorized',action:'accept-long',assignmentId:primary.assignmentId}),/unauthorized/);
 assert.equal(db.dispatch(a.token,{opId:'long-wrong-id',action:'accept-long',assignmentId:'wrong'}).result.ok,false);
 const action={opId:'long-accept-first',action:'accept-long',assignmentId:primary.assignmentId};
 const result=db.dispatch(a.token,action);assert.ok(result.result.ok);assert.equal(db.dispatch(a.token,action).duplicate,true);
 const active=C.pick(db.snapshot(a.token).state,NOW);assert.notEqual(active.assignmentId,primary.assignmentId);assert.equal(active.order.distance,1060);assert.ok(active.accepted);
 assert.equal(db.dispatch(a.token,{opId:'long-repeat-denied',action:'accept-long',assignmentId:active.assignmentId}).result.ok,false);
 assert.equal(db.dispatch(a.token,{opId:'long-reject-denied',action:'reject',assignmentId:active.assignmentId}).result.ok,false);
 assert.throws(()=>db.settle(a.token,{id:primary.assignmentId,assignmentId:primary.assignmentId,orderId:primary.order.id,distance:primary.order.distance,quality:100,complete:true,violations:0}),/wrong order/);
 const ids=C.routePlan(active.order,active.index,0).pickups.map(v=>v.id),request={id:active.assignmentId,assignmentId:active.assignmentId,orderId:active.order.id,quality:100,distance:active.order.distance,violations:0,complete:true,experienceIds:ids,timingVersion:5,rideSeconds:88};
 assert.throws(()=>db.settle(a.token,{...request,id:primary.assignmentId}),/wrong long assignment/);
 const receipt=db.settle(a.token,request);assert.equal(receipt.result.deadline,96);assert.equal(receipt.result.distance,1060);assert.equal(receipt.result.xpPickup,70);assert.ok(receipt.result.longTrial);assert.ok(db.settle(a.token,request).duplicate);
 const snap=db.snapshot(a.token),pending=C.pick(snap.state,NOW);assert.equal(pending.assignmentId,primary.assignmentId);assert.equal(pending.plotSeed,primary.plotSeed);assert.equal(pending.accepted,false);assert.equal(snap.state.nextOrder,0);assert.equal(snap.today.orders,1);assert.equal(snap.today.refused,0);db.close();
});

function ride(gear,hz,policy){
 const s=state(gear);let p=C.pick(s,NOW);assert.ok(C.acceptLong(s,p.assignmentId,NOW).ok);p=C.pick(s,NOW);p.plotSeed='long-trial-fixed';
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
  assert.equal(run.pickups.length,70);assert.ok(run.experience>=65,msg);assert.equal(run.safeGates,24,msg);
  assert.ok(run.roadEvents.some(v=>v.kind==='elder'),msg);
  if(gear===0&&policy==='mixed')assert.ok(run.rideSeconds>=80&&run.rideSeconds<=100,msg);
 }
});

test('used refusal and refresh counts are not reset or consumed by optional long and the suspended offer stays identical',()=>{
 const s=state(3);s.nextOrder=10;let p=C.pick(s,NOW);
 assert.ok(C.refuse(s,p.assignmentId,NOW).ok);p=C.pick(s,NOW);
 assert.ok(C.refresh(s,p.assignmentId,NOW).ok);p=C.pick(s,NOW);
 const refusal=C.refusalInfo(s,NOW),refresh=C.refreshInfo(s,NOW);assert.ok(refusal.used>0&&refresh.used>0);
 assert.ok(C.acceptLong(s,p.assignmentId,NOW).ok);const active=C.pick(s,NOW);
 assert.equal(C.refusalInfo(s,NOW).used,refusal.used);assert.equal(C.refreshInfo(s,NOW).used,refresh.used);
 C.settle(s,{id:active.assignmentId,assignmentId:active.assignmentId,orderId:active.order.id,distance:1060,complete:true,quality:100,violations:0,timingVersion:5,rideSeconds:90},NOW);
 assert.equal(C.pick(s,NOW).assignmentId,p.assignmentId);assert.equal(C.refusalInfo(s,NOW).used,refusal.used);assert.equal(C.refreshInfo(s,NOW).used,refresh.used);
});
