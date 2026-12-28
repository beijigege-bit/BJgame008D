import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {Ledger}=await import('../server/ledger.mjs');
const actionCount=e=>e.kind==='choice'?e.options.length:2;
const safeAction=e=>e.kind==='choice'?e.correct:0;
function makeState(index,xp=0){const s=C.empty();s.nextOrder=index;s.xp=xp;return s}
function accepted(s,mode='normal'){const o=C.pick(s);assert.ok(C.accept(s,o.assignmentId,Date.now(),mode).ok);return C.pick(s)}
function skipTo(run,at,lane){
 run.liveSeconds=Math.max(run.liveSeconds,12);run.distance=at-.01;run.lane=lane;run.x=(lane-1)*2.25;run.speed=15;run.held=false;
 for(const o of run.obstacles)if(o.at<run.distance)o.hit=true;
 for(const p of run.pickups)if(p.at<run.distance)p.passed=true;
 for(const g of run.pilot?.gates||[])if(g.at<run.distance)g.passed=true;
}
test('all 38 individual option and minigame result pools have 11/12/13/14 unique authored outcomes with clear safe/unsafe consequences',()=>{
 const texts=new Set(),ids=new Set();
 for(const e of C.events)for(let a=0;a<actionCount(e);a++){
  const good=a===safeAction(e);
  const all=C.eventResults(e,a,3);
  for(let level=0;level<4;level++){
   const pool=C.eventResults(e,a,level);
   assert.equal(pool.length,11+level,e.id+' action '+a);
   assert.deepEqual(pool,all.slice(0,11+level));
   assert.equal(new Set(pool.map(p=>p.text)).size,pool.length);
  }
  for(const v of all){
   assert.ok(v.text.length>=10);assert.ok(!texts.has(v.text),v.text);texts.add(v.text);ids.add(v.id);
   assert.equal(v.good,good);assert.ok(good?v.quality>0&&!!v.tag:v.quality<0&&!v.tag);
   assert.equal(v.violation,!good&&['E06','E08'].includes(e.id));
  }
  const seen=new Set();
  for(let i=0;i<400;i++)seen.add(C.eventOutcome(e,a,3,'dispatch-'+i).id);
  assert.equal(seen.size,14);
 }
 assert.equal(texts.size,532);assert.equal(ids.size,532);
});
test('delivery events occur after final parking, never mid-ride; countdown, wheels, distance and parking penalty remain frozen until result',()=>{
 const parked=['E02','E07','E09','E11','E13','E14','E15'];
 for(const [i,e] of C.events.entries()){
  const s=makeState(i),p=accepted(s),run=new RideRun(p,s.xp);
  assert.equal(C.eventPhase(e),parked.includes(e.id)?'parked':'route');
  if(!parked.includes(e.id)){
   skipTo(run,run.eventAt,1);assert.equal(run.tick(.02),'event');assert.equal(run.parkedAt,undefined);
   const pos=run.distance,clock=run.time;assert.equal(run.tick(.1),'event');assert.equal(run.distance,pos);assert.equal(run.time,clock);
   assert.ok(run.resolve(safeAction(e)));continue;
  }
  skipTo(run,p.order.distance*.57,1);assert.equal(run.tick(.02),'running');assert.equal(run.eventStarted,false);
  skipTo(run,p.order.distance,run.stopLane);assert.equal(run.tick(.02),'event');assert.equal(run.distance,p.order.distance);assert.equal(run.speed,0);assert.equal(run.parkedAt,'final');
  const clock=run.time,seconds=run.rideSeconds,q=run.quality;
  for(let i=0;i<50;i++)assert.equal(run.tick(.1),'event');
  assert.equal(run.distance,p.order.distance);assert.equal(run.time,clock);assert.equal(run.rideSeconds,seconds);assert.equal(run.quality,q);
  assert.ok(run.resolve(safeAction(e)));assert.equal(run.resolve(safeAction(e)),false);
  assert.equal(run.tick(.1),'complete');assert.equal(run.time,clock-run.eventDelay);assert.equal(run.speed,0);assert.equal(run.rideSeconds,seconds+run.eventDelay);
  const receipt=C.settle(s,run.result(true));assert.equal(receipt.eventPhase,'parked');assert.equal(receipt.eventResultText,run.eventResult.text);
 }
});
test('wrong options are separate deterministic branches; same assignment retries cannot reroll, unsafe intents still penalized',()=>{
 const s=makeState(7,360),p=accepted(s);
 const r=new RideRun(p,s.xp),replay=new RideRun(p,s.xp),wrong=new RideRun(p,s.xp);
 for(const run of [r,replay,wrong]){skipTo(run,run.eventAt,1);assert.equal(run.tick(.02),'event')}
 assert.ok(r.resolve(1));assert.ok(replay.resolve(1));assert.ok(wrong.resolve(2));
 assert.equal(r.eventResult.id,replay.eventResult.id);assert.equal(r.eventResult.text,replay.eventResult.text);
 assert.notEqual(r.eventResult.id,wrong.eventResult.id);assert.notEqual(r.eventResult.text,wrong.eventResult.text);
 assert.equal(r.violations,1);assert.equal(wrong.violations,1);assert.ok(r.quality<100);
});
test('pair parked event is at first stop; confirmed handoff preserves exact authored result through reload and does not replay it',()=>{
 const s=makeState(6,175),p=accepted(s,'pair'),run=new RideRun(p,s.xp);
 skipTo(run,60,1);assert.equal(run.tick(.03),'pickup');assert.ok(run.confirmPickup());
 skipTo(run,p.firstStop,1);assert.equal(run.tick(.03),'event');assert.equal(run.parkedAt,'first');assert.equal(run.speed,0);
 const before=run.time;assert.equal(run.tick(.1),'event');assert.equal(run.time,before);
 assert.ok(run.resolve(p.event.correct));assert.equal(run.tick(.1),'handoff');
 const data=run.result(false),rejected=C.confirmHandoff(s,p.assignmentId,{...data,eventResultId:'E07-1-999'});
 assert.equal(rejected.ok,false);
 const ack=C.confirmHandoff(s,p.assignmentId,data);assert.ok(ack.ok);
 assert.equal(ack.checkpoint.eventResultId,run.eventResult.id);assert.equal(ack.checkpoint.eventResultText,run.eventResult.text);
 const restored=C.restore(JSON.stringify(s)),offer=C.pick(restored),resumed=new RideRun(offer,restored.xp);
 assert.ok(resumed.eventDone&&resumed.firstDelivered);assert.deepEqual(resumed.eventResult,run.eventResult);
 skipTo(resumed,p.order.distance,resumed.stopLane);assert.equal(resumed.tick(.03),'complete');
 const receipt=C.settle(restored,resumed.result(true));assert.equal(receipt.eventResultId,run.eventResult.id);assert.equal(receipt.eventResultText,run.eventResult.text);
});
test('SQLite rejects impossible IDs and trusts authored branch metadata instead of client-supplied text, tag, or correctness',()=>{
 const db=new Ledger(':memory:'),a=db.create(),p=C.pick(a.state);
 db.dispatch(a.token,{opId:'accept-event',action:'accept',assignmentId:p.assignmentId});
 const offer=C.pick(db.snapshot(a.token).state),run=new RideRun(offer,0);
 skipTo(run,run.eventAt,1);assert.equal(run.tick(.02),'event');assert.ok(run.resolve(0));
 skipTo(run,offer.order.distance,run.stopLane);assert.equal(run.tick(.02),'complete');
 const input=run.result(true),other=C.plotResults(offer.event,0,0,offer.assignmentId+'|'+offer.order.id+'|'+offer.index+'|'+offer.plotSeed).find(v=>v.id!==input.eventResultId);
 assert.throws(()=>db.settle(a.token,{...input,eventResultId:other.id}),/invalid event result/);
 const receipt=db.settle(a.token,{...input,eventResultText:'假文案',good:true,tag:'作弊'}).result;
 assert.equal(receipt.eventResultId,input.eventResultId);assert.equal(receipt.eventResultText,run.eventResult.text);
 assert.equal(receipt.good,false);assert.equal(receipt.tag,'');assert.equal(db.snapshot(a.token).state.ledger[0].eventResultText,run.eventResult.text);
 assert.ok(db.settle(a.token,input).duplicate);db.close();
});
