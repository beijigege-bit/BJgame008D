import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {roadSeparated,worldLaneX}=await import('../assets/scripts/Street.ts');
const {Ledger}=await import('../server/ledger.mjs');
function offer(index,xp=0,mode='normal',cursor=index%30){
 const s=C.empty();s.xp=xp;s.nextOrder=index;s.dispatch.cursor=cursor;
 const p=C.pick(s);assert.ok(C.accept(s,p.assignmentId,Date.now(),mode).ok);return {s,p:C.pick(s)};
}
function skip(run,world,lane=1,speed=15,held=false){
 // Synthetic waypoint jump represents a run beyond the introductory quiet window.
 run.liveSeconds=Math.max(run.liveSeconds,12);run.distance=(world-.04)/run.worldScale;run.lane=lane;run.x=(lane-1)*2.25;run.speed=speed;run.held=held;
 run.obstacles.forEach(o=>{if(o.at<run.distance)o.hit=true});
 run.pilot?.gates.forEach(g=>{if(g.at<run.distance)g.passed=true});
 run.pickups.forEach(p=>{if(p.at<run.distance)p.passed=true});
}
function safeController(s,p,boost,road=true){
 const run=new RideRun(p,s.xp);if(road)run.enableRoadTrip();
 const points=run.pilot?[...run.pilot.gates.map(g=>({at:g.at,lane:g.lane,kind:g.kind})),...run.pickups.map(g=>({at:g.at,lane:g.lane,kind:'star'}))].sort((a,b)=>a.at-b.at):[];
 let result='running';const dt=1/60;let maxSpeed=0;const popups=[];
 for(let i=0;i<8000;i++){
  const pos=run.distance*run.worldScale, next=points.find(g=>g.at>=run.distance-1e-7);
  const slow=run.pilot?.gates.some(g=>!g.passed&&g.kind==='slow'&&(g.at-run.distance)*run.worldScale<=15);
  const legacy=run.obstacles.find(o=>!o.hit&&!o.gateId&&o.at>=run.distance&&(o.at-run.distance)*run.worldScale<15);
  const park=run.distance>=run.parkingAt||run.nearingFirstStop;
  const h=run.trip?.approachingHazard(pos),gate=run.trip?.approach(pos);
  if(park)run.lane=run.targetLane;
  else if(h?.kind==='tipsy'&&h.at-pos<19&&(!legacy||h.at<legacy.at*run.worldScale))run.lane=(h.lane+2)%3;
  else if(next)run.lane=next.lane;
  else if(legacy)run.lane=(legacy.lane+1)%3;
  run.held=boost&&!slow&&!park&&legacy?.type!=='bump'&&!(h&&h.at-pos<20)&&!(gate&&gate.entry-pos<17);
  result=run.tick(dt);maxSpeed=Math.max(maxSpeed,run.speed);
  if(result==='road'||result==='event'){const at=run.liveSeconds;assert.ok(at>=10-1e-7);assert.ok(!popups.length||at-popups.at(-1)>5);popups.push(at)}
  if(result==='road'){
   const choices=run.trip.pending.incident.choices;
   const i=choices.map((v,i)=>({v,i})).filter(x=>!x.v.violation).sort((a,b)=>a.v.seconds-b.v.seconds)[0].i;
   assert.ok(run.trip.choose(run,i));
  }
  if(result==='event')assert.ok(run.resolve(true));
  if(result==='pickup')assert.ok(run.confirmPickup());
  if(result==='handoff'){
   const ack=C.confirmHandoff(s,p.assignmentId,run.result(false));assert.ok(ack.ok,JSON.stringify(ack));assert.ok(run.confirmHandoff(ack.checkpoint));
  }
  if(result==='complete'||result==='failed')break;
 }
 return {run,result,maxSpeed,popups};
}
test('road events are distinct from gate: first four delivery slots teach guard, granny, ball, tipsy; safe/unsafe choices freeze and charge exactly once',()=>{
 const first=offer(0),r0=new RideRun(first.p,0),t0=r0.enableRoadTrip();
 const g=t0.legs.find(l=>l.incident);assert.equal(g.incident.kind,'guard');assert.equal(t0.hazards.length,0);
 r0.eventAt=Infinity;skip(r0,g.entry-5.6);assert.equal(r0.tick(.02),'road');assert.equal(t0.pending.type,'gate');let time=r0.time,pos=r0.distance;assert.equal(r0.tick(.1),'road');assert.equal(r0.time,time);assert.equal(r0.distance,pos);
 const result=t0.choose(r0,0);assert.equal(result.kind,'gate');assert.equal(time-r0.time,result.seconds);assert.equal(t0.choose(r0,0),undefined);assert.equal(r0.roadEvents.length,1);
 const second=offer(1),r1=new RideRun(second.p,0),t1=r1.enableRoadTrip(),h=t1.hazards[0];assert.equal(h.kind,'elder');assert.ok(t1.legs.every(l=>l.incident?.kind!=='elder'));
 r1.eventAt=Infinity;skip(r1,h.at-4);assert.equal(r1.tick(.02),'road');assert.equal(t1.pending.type,'elder');time=r1.time;pos=r1.distance;assert.equal(r1.tick(.1),'road');assert.equal(r1.time,time);assert.equal(r1.distance,pos);
 const choice=t1.choose(r1,0);assert.equal(choice.kind,'elder');assert.ok(choice.loss>=0&&choice.loss<=8);assert.equal(time-r1.time,choice.seconds);
 const replay=new RideRun(second.p,0),t=replay.enableRoadTrip();replay.eventAt=Infinity;skip(replay,t.hazards[0].at-4);assert.equal(replay.tick(.02),'road');assert.deepEqual(t.choose(replay,0),choice);
 const dangerous=new RideRun(second.p,0),td=dangerous.enableRoadTrip();dangerous.eventAt=Infinity;skip(dangerous,td.hazards[0].at-4);dangerous.tick(.02);
 const unsafe=td.pending.incident.choices.findIndex(v=>v.violation);const bad=td.choose(dangerous,unsafe);assert.ok(bad.violation&&bad.loss>0&&bad.seconds>choice.seconds);assert.equal(dangerous.violations,1);
});
test('football and tipsy hazards use actual player speed and lateral position, no invisible or repeated hits',()=>{
 for(const [index,kind] of [[2,'football'],[3,'tipsy']]){
  const {p}=offer(index);const safe=new RideRun(p,0),bad=new RideRun(p,0);const st=safe.enableRoadTrip(),bt=bad.enableRoadTrip(),h=st.hazards[0];
  assert.equal(h.kind,kind);assert.ok(!roadSeparated(h.at)||st.section(h.at));
  const safeLane=kind==='tipsy'?(h.lane+2)%3:1,unsafeLane=kind==='tipsy'?h.lane:1;
  skip(safe,h.at,safeLane,15,false);assert.equal(safe.tick(.02),'running');assert.equal(safe.quality,100);assert.equal(safe.violations,0);assert.equal(safe.roadEvents[0].seconds,3);
  skip(bad,h.at,unsafeLane,25,true);assert.equal(bad.tick(.02),'running');assert.ok(bad.quality<100);assert.equal(bad.violations,1);assert.equal(bad.roadEvents[0].seconds,7);assert.equal(bad.held,false);
  const before=bad.roadEvents.length;bad.tick(.1);assert.equal(bad.roadEvents.length,before);
  const pose=st.hazardPose({...h,done:false},kind==='football'?'child':'tipsy',h.at);
  assert.ok(pose.visible);if(kind==='tipsy')assert.ok(Math.abs(pose.lat-worldLaneX(h.lane))<1e-6);
 }
});
test('clean unboosted delivery has only one second spare; real delay causes late fee, legal boost recovers it',()=>{
 const a=offer(0),clean=safeController(a.s,a.p,false,false);assert.equal(clean.result,'complete');assert.ok(clean.run.time+clean.run.eventDelay>.9&&clean.run.time+clean.run.eventDelay<1.1);
 // Compare the SAME authored random branch, not two unrelated accounts.
 // Unlucky funny outcomes can occasionally make even a safe ride late.
 // Verify that boost recovers time across a fixed panel of independent seeds.
 let onTime=0;
 for(let i=0;i<12;i++){
  const s=C.empty();s.player='pacing-comparison-'+i;const p=C.pick(s,i+1000);C.accept(s,p.assignmentId,i+1000);
  const raw=JSON.stringify(s),b=C.restore(raw),c=C.restore(raw),late=safeController(b,C.pick(b,i+1000),false,true),on=safeController(c,C.pick(c,i+1000),true,true);
  assert.equal(late.result,'complete');assert.ok(late.run.roadEvents.some(v=>v.kind==='gate'));const expected=Math.max(0,Math.ceil(late.run.eventDelay+late.run.roadEvents.reduce((a,v)=>a+v.seconds,0)-1-1e-6));assert.ok(late.run.overtime>=expected&&late.run.overtime<=expected+2);
  const lr=C.settle(b,late.run.result(true));assert.ok(lr.complete);assert.equal(lr.lateSeconds,late.run.overtime);assert.ok(lr.roadEvents.some(v=>v.kind==='gate')&&lr.roadEvents.some(v=>v.kind==='signal'));assert.equal(C.stats(b).late,lr.lateSeconds>0?1:0);
  assert.equal(on.result,'complete');assert.ok(on.run.time>late.run.time);assert.ok(on.run.roadEvents.length);
  const rr=C.settle(c,on.run.result(true));assert.equal(rr.latePenalty>0,on.run.overtime>0);if(on.run.time>0)onTime++;
 }
 assert.ok(onTime>=10,'at least 10 of 12 seeded safe boosted first orders should arrive on time: '+onTime);
});
test('every actual route offers safe acceleration recovery, across 30 normal templates, urgent and pair modes, four gear tiers',()=>{
 let runs=0,kinds=new Set(),late=0,clean=0,gates=0;
 for(let cursor=0;cursor<30;cursor++)for(const [mode,levels] of [['normal',[0,65,175,360]],['urgent',[65,175,360]],['pair',[175,360]]])for(const xp of levels){
  const index=mode==='normal'?cursor:Math.max(3,cursor),a=offer(index,xp,mode,cursor),{run,result,maxSpeed}=safeController(a.s,a.p,true,true);
  const note=[mode,cursor,xp,result,run.quality.toFixed(1),run.time.toFixed(1),...run.roadEvents.map(v=>v.kind+' '+v.seconds)].join(' ');
  assert.equal(result,'complete',note);assert.equal(run.violations,0,note);assert.ok(run.quality>=75,note);assert.ok(run.time>-run.timing.grace,note);if(run.time<=0)late++;assert.ok(maxSpeed<=25.000001,note);
  for(const v of run.roadEvents){kinds.add(v.kind);if(v.kind==='gate')gates++}
  const receipt=C.settle(a.s,run.result(true));assert.equal(receipt.latePenalty>0,run.overtime>0,note);assert.equal(receipt.deliveredCount??1,mode==='pair'?2:1,note);runs++;
 }
 assert.equal(runs,270);assert.ok(late<20,'at least 93% safe boosted deliveries should be on time');assert.ok(['elder','football','gate','tipsy'].every(k=>kinds.has(k)));assert.ok(gates>0);
});
test('timed receipt records true lateness, pair checkpoint restores elapsed and road records, never grants late mode bonus',()=>{
 const {s,p}=offer(3,175,'pair');let a=C.confirmHandoff(s,p.assignmentId,{distance:p.firstStop,quality:100,eventId:p.event.id,good:true,violations:0,rideSeconds:42,timingVersion:5,roadEvents:[{id:'gate-0:guard-0-1',kind:'gate',text:'门岗放行',seconds:3,loss:0,violation:false}]});
 assert.ok(a.ok);let r=new RideRun(C.pick(C.restore(JSON.stringify(s))),s.xp);assert.equal(r.rideSeconds,42);assert.equal(r.time,r.timing.deadline-42);assert.equal(r.roadEvents.length,1);
 r.distance=r.order.distance;r.rideSeconds=r.timing.deadline+5;r.time=-5;
 const receipt=C.settle(s,r.result(true));assert.equal(receipt.deliveredCount,2);assert.equal(receipt.lateSeconds,5);assert.ok(receipt.latePenalty>0);assert.equal(receipt.modeBonus,0);assert.equal(receipt.roadEvents.length,1);
 const base=offer(4),b=new RideRun(base.p,0);b.distance=b.order.distance;b.rideSeconds=b.timing.deadline+b.timing.grace;b.time=-b.timing.grace;assert.equal(C.settle(base.s,b.result(true)).complete,false);
});

test('SQLite canonicalizes road outcome text and time deductions, with duplicate settlement protection',()=>{
 const db=new Ledger(':memory:'),a=db.create(),p=C.pick(a.state);db.dispatch(a.token,{opId:'road-v5-accept',action:'accept',assignmentId:p.assignmentId});
 const s=db.snapshot(a.token).state,accepted=C.pick(s),{run}=safeController(s,accepted,false,true),input=run.result(true);
 assert.ok(input.roadEvents.length);
 const real=input.roadEvents[0];assert.throws(()=>db.settle(a.token,{...input,roadEvents:[{...real,id:'gate-0:guard-0-999'}]}),/invalid road branch/);
 const response=db.settle(a.token,{...input,roadEvents:[{...real,text:'伪造文案',seconds:0,loss:99,violation:true}],latePenalty:0});
 assert.equal(response.result.roadEvents[0].text,real.text);assert.equal(response.result.roadEvents[0].seconds,real.seconds);assert.equal(response.result.latePenalty>0,run.overtime>0);
 assert.equal(db.snapshot(a.token).today.late,run.overtime>0?1:0);assert.ok(db.settle(a.token,input).duplicate);db.close();
});

test('real box and duck impacts pause into separate once-per-kind stories, unlike a clean dodge',()=>{
 for(const [index,type,kind] of [[0,'box','box'],[1,'goose','duck'],[6,'box','box'],[6,'goose','duck']]){
  const {p}=offer(index);
  const run=new RideRun(p,0),trip=run.enableRoadTrip(),o=run.obstacles.find(v=>v.type===type);
  assert.ok(o,index+' '+type);
  const safe=new RideRun(p,0),safeTrip=safe.enableRoadTrip();
  const g=run.pilot?.gates.find(g=>g.id===o.gateId);
  const safeLane=g?g.lane:(o.lane+1)%3;
  skip(safe,o.at*safe.worldScale,safeLane);assert.notEqual(safe.tick(.02),'road');assert.equal(safeTrip.pending,undefined);assert.ok(!safe.roadEvents.some(v=>v.kind===kind));
  run.eventAt=Infinity;skip(run,o.at*run.worldScale,o.lane,15,false);
  let time=run.time;assert.equal(run.tick(.02),'road');assert.equal(trip.pending.type,kind);assert.ok(run.quality<100);assert.ok(time-run.time>=1);
  time=run.time;const pos=run.distance;assert.equal(run.tick(.1),'road');assert.equal(run.time,time);assert.equal(run.distance,pos);assert.equal(run.held,false);
  const answer=trip.choose(run,0);assert.equal(answer.kind,kind);assert.equal(run.time,time-answer.seconds);assert.equal(trip.choose(run,0),undefined);
  assert.equal(run.roadEvents.filter(v=>v.kind===kind).length,1);
  assert.equal(trip.collision(run,o),false);
  const same=new RideRun(p,0),sameTrip=same.enableRoadTrip();same.eventAt=Infinity;skip(same,o.at*same.worldScale,o.lane);same.tick(.02);assert.deepEqual(sameTrip.choose(same,0),answer);
 }
});
test('partial last frame never bills a late fee, 30 orders at four gear tiers and two frame rates',()=>{
 for(let i=0;i<30;i++)for(const xp of [0,65,175,360])for(const dt of [1/30,1/60]){
  const {p,s}=offer(i,xp),r=new RideRun(p,xp);
  assert.ok(Math.abs(r.projection-(r.timing.deadline-r.timing.baseCoast/(xp?1.10:1)))<1e-8);
  r.eventDone=r.eventStarted=true;r.distance=p.order.distance-.004*r.cruiseRate;
  r.lane=r.stopLane;r.x=(r.stopLane-1)*2.25;r.rideSeconds=r.timing.deadline-.004;r.time=.004;
  assert.equal(r.tick(dt),'complete');assert.ok(Math.abs(r.time)<1e-6);
  assert.equal(C.settle(s,r.result(true)).latePenalty,0);
 }
});
test('one ordinary impact consumes more than cruise slack and a clear road permits recovery',()=>{
 for(const i of [0,4,18]){
  const {p}=offer(i),r=new RideRun(p,0);
  const o=r.obstacles.find(o=>!['bump','box','goose'].includes(o.type));
  skip(r,o.at*r.worldScale,o.lane);r.rideSeconds=r.distance/r.cruiseRate;r.time-=r.rideSeconds;r.tick(.02);
  assert.ok(r.projection<-.99);assert.ok(r.boostNeeded>2);assert.ok(!r.paceHint.includes('加速'));
  r.obstacles=[];r.pilot=undefined;r.eventStarted=r.eventDone=true;
  for(let j=0;j<40;j++)r.tick(1/60);
  assert.ok(r.paceHint.includes('加速'));r.held=true;
  for(let j=0;j<180;j++)r.tick(1/60);
  assert.ok(r.projection>0);assert.equal(r.boostNeeded,0);
 }
});
test('road warnings override time recovery, tipsy entries vary by dispatch seed and replay is stable',()=>{
 const sides=new Set(),lanes=new Set();
 for(let i=0;i<40;i++){
  const {p}=offer(3);p.plotSeed='entry-'+i;
  const r=new RideRun(p,0),t=r.enableRoadTrip(),h=t.hazards[0];
  sides.add(h.side);lanes.add(h.lane);assert.deepEqual(h,new RideRun(p,0).enableRoadTrip().hazards[0]);
  r.distance=(h.at-16)/r.worldScale;r.time-=3;
  assert.ok(!r.paceHint.includes('加速'));assert.match(t.hazardHint(h.at-16),/醉汉/);
 }
 assert.equal(sides.size,2);assert.equal(lanes.size,3);
});
test('a voluntary one-second stop consumes exactly the one-second cushion at any frame rate',()=>{
 for(const dt of [.1,1/30,1/60,1/120]){
  const {p}=offer(1);const r=new RideRun(p,0);r.enableRoadTrip();
  r.applyRoadOutcome({id:'one-second',kind:'elder',seconds:1,loss:0,violation:false,text:'礼让'});
  r.speed=0;r.tick(dt);assert.ok(Math.abs(r.projection)<1e-6);assert.equal(r.boostNeeded,0);
 }
});
test('default dispatch pacing separates gate choices and never asks two roadside questions on one approach',()=>{
 const gates=new Set();let last=-10;
 for(let i=0;i<30;i++){
  const s=C.empty();s.nextOrder=i;s.dispatch.cursor=i;s.dispatch.serial=i;
  const r=new RideRun(C.pick(s),[0,65,175,360][i<3?0:i<6?1:i<11?2:3]);
  const trip=r.enableRoadTrip(),gate=trip.legs.find(l=>l.incident);
  if(!gate)continue;
  assert.ok(i-last>=3);last=i;gates.add(gate.incident.kind);
  assert.ok(!trip.hazards.some(h=>h.kind==='elder'));assert.notEqual(r.event.id,'E05');
 }
 assert.equal(gates.size,6);
});
