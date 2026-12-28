import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {CITY_ACTORS,actorPose}=await import('../assets/scripts/CityMotion.ts');
const {SIM_LANE,LANE,MOTOR_WORLD_X,travelWorldX,roadSeparated}=await import('../assets/scripts/Street.ts');
function make(index=0,at=30.2,legs=[],xp=0){
 const s=C.empty();s.xp=xp;s.nextOrder=index;s.dispatch.cursor=index;let p=C.pick(s);assert.ok(C.accept(s,p.assignmentId).ok);p=C.pick(s);
 const r=new RideRun(p,xp);r.enableRoadTrip();r.trip.legs=legs;r.trip.hazards=[];r.trip.trafficScenes=[];r.obstacles=[];r.pickups=[];if(r.pilot)r.pilot.gates=[];
 r.eventAt=Infinity;r.distance=at/r.worldScale;r.lane=0;r.x=-SIM_LANE;return {r,s,p};
}
test('motor lane crossing uses curved-world adjacent lane; manual return works and violation is charged once per entry',()=>{
 for(const index of [0,3]){
  const {r}=make(index);assert.equal(r.shift(-1),true);assert.equal(r.lane,-1);
  for(let i=0;i<12;i++)r.tick(1/60,2+i/60);
  assert.equal(r.x,-2*SIM_LANE);assert.equal(travelWorldX(r.x),MOTOR_WORLD_X);assert.equal(r.violations,1);
  const pos=r.distance*r.worldScale;assert.ok(r.motorHint.includes('违规'));
  assert.equal(r.shift(1),true);let prev=r.x;for(let i=0;i<12;i++){r.tick(1/60,2.2+i/60);assert.ok(r.x>=prev-1e-9);prev=r.x}
  assert.equal(r.x,-SIM_LANE);assert.equal(r.violations,1);assert.ok(r.distance*r.worldScale>pos);
 }
});
function safeClock(r){return (r.distance*r.worldScale+11-CITY_ACTORS[0].start)/CITY_ACTORS[0].speed}
test('continuing through ordinary divider seams never changes lane; crossing is blocked until the next physical gap',()=>{
 for(const index of [0,3,29])for(const hz of [30,60,120])for(const held of [false,true])for(const xp of [0,65,360]){
  const {r}=make(index,43.5,[],xp);r.liveSeconds=12;r.held=held;r.speed=held?25:15;
  assert.equal(r.shift(-1),true);let reached=false,protectedSeen=false,returned=false;
  for(let i=0;i<1200;i++){
   const result=r.tick(1/hz,safeClock(r)),at=r.distance*r.worldScale;
   if(result==='police')r.acknowledgePolice();
   if(r.x<-SIM_LANE-.5)reached=true;
   if(at>=66&&at<90){assert.equal(r.x,-2*SIM_LANE);assert.equal(r.shift(1),false);assert.equal(r.lane,-1);protectedSeen=true}
   if(at>92&&r.motorCrossingOpen&&r.lane===-1)assert.equal(r.shift(1),true);
   if(at>92&&r.x>=-SIM_LANE-1e-7){returned=true;break}
  }
  assert.ok(reached&&protectedSeen&&returned,JSON.stringify({index,hz,held,xp,reached,protectedSeen,returned,at:r.distance*r.worldScale}));
 }
});
test('real district and parking merge stop until manual return, with no barrier clipping at all gears and frame rates',()=>{
 for(const index of [0,3,29])for(const hz of [30,60,120])for(const held of [false,true])for(const xp of [0,65,360]){
  const legs=[{area:'estate',entry:78,exit:Infinity,done:true,opening:1,id:'test',place:'住宅'}];
  const {r}=make(index,43.5,legs,xp);r.trafficVisible=()=>false;r.held=held;r.speed=held?25:15;
  assert.equal(r.shift(-1),true);
  for(let i=0;i<1200&&!r.motorWaiting;i++){const result=r.tick(1/hz,safeClock(r));if(result==='police')r.acknowledgePolice()}
  assert.ok(r.motorWaiting);assert.ok(Math.abs(r.distance*r.worldScale-70)<1e-6);assert.equal(r.x,-2*SIM_LANE);
  assert.ok(r.trip.mergeTile(70));assert.equal(r.trip.separated(70),false);
  const time=r.time;for(let i=0;i<hz;i++)r.tick(1/hz,safeClock(r));
  assert.ok(Math.abs(time-r.time-1)<1e-6);assert.ok(Math.abs(r.distance*r.worldScale-70)<1e-6);
  assert.equal(r.shift(1),true);
  for(let i=0;i<2*hz;i++){const result=r.tick(1/hz,safeClock(r));if(result==='police')r.acknowledgePolice()}
  assert.equal(r.x,-SIM_LANE);assert.ok(r.distance*r.worldScale>78);assert.ok(!r.motorWaiting);
 }
 const {r}=make();r.distance=(r.targetStop*r.worldScale-8)/r.worldScale;r._lane=-1;r.x=-2*SIM_LANE;
 for(let i=0;i<60&&!r.motorWaiting;i++)r.tick(1/60,safeClock(r));
 assert.ok(r.motorWaiting);assert.equal(r.shift(1),true);assert.equal(r.lane,0);
});
test('actual rendered car contact costs 2 seconds, reduces food quality and does not auto-steer; collision does not repeat',()=>{
 const {r}=make(0,36);const pos=r.distance*r.worldScale;
 const actor=CITY_ACTORS[1];const clock=((pos-actor.start+72)%72)/actor.speed;
 assert.equal(actorPose(actor,clock,pos).at,pos);assert.ok(!roadSeparated(pos));
 r.lane=-1;r.x=-2*SIM_LANE;r.held=true;r.speed=25;
 const time=r.time;r.tick(1/60,clock);
 assert.equal(r.impact?.type,'motor');assert.equal(r.lane,-1);assert.equal(r.held,false);assert.ok(r.quality<100);assert.equal(r.violations,2);assert.ok(time-r.time>2);
 const q=r.quality,v=r.violations;for(let i=0;i<20;i++)r.tick(1/60,clock+(i+1)/60);
 assert.equal(r.quality,q);assert.equal(r.violations,v);assert.equal(r.x,-2*SIM_LANE);
 assert.equal(r.shift(1),true);for(let i=0;i<24;i++)r.tick(1/60,safeClock(r));assert.equal(r.x,-SIM_LANE);
});
test('police warning at 3s and actual interception at 5s are frame stable, with one canonical penalty',async()=>{
 const {validateRoadEvents,policeRoadResult}=await import('../assets/scripts/RoadIncidents.ts');
 const {r:base,p}=make(0,30.2);
 const outcomes=[];
 for(const hz of [30,60,120]){
  const r=new RideRun(p,0);r.enableRoadTrip();r.trip.legs=[];r.trip.hazards=[];r.trip.trafficScenes=[];r.obstacles=[];r.pickups=[];r.pilot.gates=[];r.eventAt=Infinity;
  r.distance=30.2/r.worldScale;r.liveSeconds=12;r.trafficVisible=()=>false;r.lane=0;r.x=-SIM_LANE;r.shift(-1);
  let caught=false,exposed=0;
  for(let i=0;i<1800;i++){
   const result=r.tick(1/hz,safeClock(r));
   if(result==='police'){caught=true;exposed=r.motorExposure;break}
  }
  assert.ok(caught&&exposed>=5-1e-7&&exposed<=5+1/hz+1e-6);assert.equal(r.roadEvents.length,1);
  const v=r.roadEvents[0];assert.deepEqual(v,policeRoadResult());
  const time=r.time,dist=r.distance;assert.equal(r.tick(.1),'police');assert.equal(r.time,time);assert.equal(r.distance,dist);
  assert.ok(r.acknowledgePolice());assert.equal(r.acknowledgePolice(),false);
  for(let i=0;i<200;i++)r.tick(1/hz,safeClock(r));
  assert.equal(r.roadEvents.filter(v=>v.kind==='police').length,1);
  outcomes.push(exposed);
 }
 assert.ok(Math.max(...outcomes)-Math.min(...outcomes)<.04);
 assert.deepEqual(validateRoadEvents([{id:'motor-police-0:checked',cash:500,seconds:0}],0,base.plotKey),[policeRoadResult()]);
 const {r}=make(0,30.2);for(let i=0;i<600;i++)r.tick(1/60,safeClock(r));
 assert.equal(r.roadEvents.length,0);assert.equal(r.violations,0);
});
test('motor lane incurs existing settlement penalty and cannot collect bicycle lane XP or safe combo',()=>{
 const {r,s}=make();r.lane=-1;r.x=-2*SIM_LANE;r.combo=4;
 const at=r.distance+.05;r.pickups=[{id:'test',at,lane:0,passed:false,collected:false}];r.pilot.gates=[{id:'test-gate',at,lane:0,kind:'single',type:'cone',passed:false}];r.obstacles=[{at,lane:0,type:'cone',hit:false,gateId:'test-gate'}];
 r.tick(.02,2);assert.equal(r.experience,0);assert.equal(r.safeGates,0);assert.equal(r.combo,0);assert.ok(r.violations>0);
 r.distance=r.order.distance;r.quality=100;r.rideSeconds=r.timing.deadline-1;
 const rec=C.settle(s,r.result(true));assert.ok(rec.penalty>=5);assert.ok(rec.violations>=1);assert.equal(s.streak,0);
});

test('police records survive a pair checkpoint; remaining exposure starts a new stage consistently after handoff',async()=>{
 const {policeRoadResult}=await import('../assets/scripts/RoadIncidents.ts');
 const s=C.empty();s.xp=175;s.nextOrder=3;s.dispatch.cursor=3;
 let p=C.pick(s);assert.ok(C.accept(s,p.assignmentId,Date.now(),'pair').ok);p=C.pick(s);
 const r=new RideRun(p,s.xp);r.enableRoadTrip();r.distance=p.firstStop;r.eventDone=true;r.rideSeconds=20;r.quality=95;r.applyRoadOutcome(policeRoadResult());r.motorExposure=70;
 const ack=C.confirmHandoff(s,p.assignmentId,r.result(false));assert.ok(ack.ok);
 r.handoffWaiting=true;assert.ok(r.confirmHandoff(ack.checkpoint));assert.equal(r.motorExposure,0);
 const restored=new RideRun(C.pick(C.restore(JSON.stringify(s))),s.xp);restored.enableRoadTrip();
 assert.equal(restored.motorExposure,0);assert.equal(restored.roadEvents.filter(v=>v.kind==='police').length,1);assert.equal(restored.violations,r.violations);
 restored.exposePolice(10,-2*SIM_LANE);assert.equal(restored.roadEvents.length,1);
});
test('protected motor lane still has traffic collision risk and stays on the motor road',()=>{
 const {r}=make(0,72);r._lane=-1;r.x=-2*SIM_LANE;assert.ok(r.trip.separated(72));
 const a=CITY_ACTORS[1],clock=((72-a.start+72)%72)/a.speed;r.held=true;
 r.tick(1/60,clock);assert.equal(r.impact?.type,'motor');assert.equal(r.x,-2*SIM_LANE);assert.equal(r.lane,-1);
 assert.equal(r.shift(1),false);assert.ok(r.violations>=2);
});
