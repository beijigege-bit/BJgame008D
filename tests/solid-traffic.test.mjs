import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {TrafficPhysics}=await import('../assets/scripts/TrafficPhysics.ts');
const {actorTravel,CITY_ACTORS}=await import('../assets/scripts/CityMotion.ts');
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {SIM_LANE,MOTOR_WORLD_X,WRONG_WORLD_X,travelWorldX}=await import('../assets/scripts/Street.ts');
const {trafficRoadResult,driverCutoffResult,validateRoadEvents}=await import('../assets/scripts/RoadIncidents.ts');
const {Ledger}=await import('../server/ledger.mjs');
const open=()=>true;
function prepare(index=0){
 const s=C.empty();s.player='solid-traffic-test';s.nextOrder=s.dispatch.cursor=index;let p=C.pick(s,100);assert.ok(C.accept(s,p.assignmentId,100).ok);p=C.pick(s,100);
 const r=new RideRun(p,s.xp);r.enableRoadTrip();r.trip.legs=[];r.trip.hazards=[];r.trip.trafficScenes=[];r.obstacles=[];r.pickups=[];r.pilot.gates=[];r.eventAt=Infinity;
 return {s,p,r};
}
function noOverlap(physics,at,x){
 for(const b of physics.vehicles)assert.ok(Math.abs(x-b.a.lane)>=b.width-1e-5||Math.abs(b.at-at)>=b.length-1e-5,JSON.stringify({b:b.a.id,at,x,carAt:b.at,length:b.length,width:b.width}));
}
test('front car is physically solid: sustained boost follows its actual pace for seconds, contact only once; safe side move passes without clipping',()=>{
 for(const hz of [10,30,60,120]){
  const f=new TrafficPhysics();let at=35,x=MOTOR_WORLD_X,clock=0;f.step(at,at,x,x,0,clock,open,open);
  const slow=f.bodies.find(v=>v.a.id==='delivery-van'),rear=f.bodies.find(v=>v.a.id==='compact-mint');
  slow.at=at+9;rear.at=at+45;let contact=0,blocked=0;
  for(let k=0;k<6*hz;k++){
   const prior=at,oldSlow=slow.at,out=f.step(at,at+18/hz,x,x,1/hz,clock,open,open);clock+=1/hz;at=out.at;x=out.x;
   noOverlap(f,at,x);assert.ok(at>=prior-1e-6);if(out.blocked)blocked++;
   contact+=out.impacts.filter(v=>v.actor===slow.a).length;
   // Visible slow car stays in front - rider follows the exact moving tail.
   assert.ok(slow.at-at>=slow.length-1e-5||Math.abs(x-slow.a.lane)>=slow.width-1e-5);
   if(Math.abs(slow.at-oldSlow)<36)assert.ok(slow.at>=oldSlow-1e-6);
  }
  assert.ok(blocked>=2*hz&&contact===1,JSON.stringify({hz,blocked,contact,at,slow:slow.at}));
  const start=at;
  for(let k=0;k<3*hz;k++){const out=f.step(at,at+18/hz,x,-1.4,1/hz,clock,open,open);clock+=1/hz;at=out.at;x=out.x;noOverlap(f,at,x)}
  assert.ok(at-start>42);assert.ok(Math.abs(x+1.4)<1e-6);assert.ok(at>slow.at);
 }
});
test('rapid side swaps + opposite cars + large delta preserve solid footprints and never move rider backwards',()=>{
 for(const hz of [10,30,60,120]){
  const f=new TrafficPhysics();let at=0,x=0,clock=0,h=23451;
  for(let i=0;i<hz*40;i++){
   h=(Math.imul(1664525,h)+1013904223)>>>0;
   const target=[0,-1.4,-4.3,-7.1][h%4],before=at;
   const result=f.step(at,at+(8+h%11)/hz,x,target,1/hz,clock,open,open);clock+=1/hz;at=result.at;x=result.x;
   noOverlap(f,at,x);assert.ok(at>=before-1e-6);
   for(const a of f.vehicles)for(const b of f.vehicles)if(a.a.id!==b.a.id&&a.a.lane===b.a.lane){
    const gap=Math.abs(a.at-b.at),d=Math.min(gap,Math.abs(72-gap));assert.ok(d>=a.length+b.length-2-1e-4,JSON.stringify({a:a.a.id,b:b.a.id,d}));
   }
  }
 }
});
test('overspeeding vehicle actually approaches from behind and triggers single driver-fault event after physical contact, not just proximity',()=>{
 const fast=CITY_ACTORS.find(v=>v.burst);assert.ok(fast);
 assert.ok((actorTravel(fast,.02)-actorTravel(fast,0))/.02>19);
 const {r}=prepare();r.liveSeconds=12;r.distance=36/r.worldScale;r.lane=0;r.shift(-1);r.x=-2*SIM_LANE;r.motorViolation=true;r.violations=1;r.rideViolations.motorLane=1;
 r.tick(0,0);const car=r.trafficPhysics.bodies.find(v=>v.a===fast);car.at=r.distance*r.worldScale-car.length-.30;r.trafficPhysics.bodies.find(v=>v.a.id==='delivery-van').at=r.distance*r.worldScale+36;
 const initialAt=r.distance;let result;
 for(let i=0;i<60;i++){result=r.tick(1/120,i/120);if(result==='road')break}
 assert.equal(result,'road');assert.equal(r.trip.pending.type,'driver');assert.equal(r.violations,1);assert.equal(r.rideViolations.motorCollision,0);assert.ok(r.distance>=initialAt);
 noOverlap(r.trafficPhysics,r.distance*r.worldScale,travelWorldX(r.x));
 const before=r.time,v=r.trip.choose(r,0);assert.equal(v.kind,'driver');assert.equal(v.violation,false);assert.equal(before-r.time,v.seconds);assert.ok(!r.trip.driverCollision(r));
 const {r:clear}=prepare();clear.tick(0,0);
 for(let i=0;i<120;i++)clear.tick(1/60,i/60);
 assert.ok(!clear.roadEvents.some(v=>v.kind==='driver'));assert.ok(!clear.trip.pending);
});
test('seeded driver compensation is occasional, no payout on a clean avoid, canonical amount and positive receipt are exact and idempotent',()=>{
 for(const kind of ['turn','driver']){
  let paid=0,free=0;
  for(let i=0;i<100;i++){
   const key='assignment|O03|2',seed=String(i),slot=kind==='turn'?'traffic-turn-0':'driver-cutoff-0',full=key+'|'+seed+'|'+slot;
   const v=kind==='turn'?trafficRoadResult('turn',0,0,full):driverCutoffResult(0,0,full);
   assert.equal(v.violation,false);if(v.cash>0){paid++;assert.ok(v.cash>=8&&v.cash<=16);if(kind==='turn')assert.ok(v.loss>0)}else{free++;if(kind==='turn')assert.equal(v.loss,0)}
   assert.deepEqual(validateRoadEvents([{id:v.id,cash:999}],0,key,seed),[v]);
  }
  assert.ok(paid>0&&free>0);
 }
 const db=new Ledger(':memory:',()=>12345),account=db.create();const p=C.pick(account.state,12345);
 assert.ok(db.dispatch(account.token,{opId:'solid-accept',action:'accept',assignmentId:p.assignmentId}).result.ok);
 const key=p.assignmentId+'|'+p.order.id+'|'+p.index+'|'+p.plotSeed+'|driver-cutoff-0';
 const v=driverCutoffResult(0,0,key),payload={id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,distance:p.order.distance,complete:true,quality:95,violations:0,timingVersion:5,rideSeconds:31,roadEvents:[{...v,cash:999}]};
 const out=db.settle(account.token,payload);assert.equal(out.result.roadEvents[0].cash,v.cash);assert.equal(out.result.driverCompensation||0,v.cash);assert.equal(out.result.eventBonus||0,v.cash);assert.ok(db.settle(account.token,payload).duplicate);
 db.close();
});

test('coasting follows a solid front vehicle without any extra fine/damage; holding boost into it charges one physical contact only',()=>{
 const {r}=prepare();r.distance=35/r.worldScale;r.lane=0;r.shift(-1);r.x=-2*SIM_LANE;r.motorViolation=true;r.rideViolations.motorLane=1;r.violations=1;
 r.tick(0,0);const slow=r.trafficPhysics.bodies.find(v=>v.a.id==='delivery-van');slow.at=r.distance*r.worldScale+slow.length+1;
 r.trafficPhysics.bodies.find(v=>v.a.burst).at=r.distance*r.worldScale+42;
 let clock=0,blocked=0;
 for(let i=0;i<240;i++){
  r.held=false;r.tick(1/60,clock);clock+=1/60;noOverlap(r.trafficPhysics,r.distance*r.worldScale,travelWorldX(r.x));if(r.trafficPhysics.blocked)blocked++;
 }
 assert.ok(blocked>0);assert.equal(r.quality,100);assert.equal(r.violations,1);assert.equal(r.rideViolations.motorCollision,0);
 for(let i=0;i<120;i++){r.held=true;r.tick(1/60,clock);clock+=1/60;noOverlap(r.trafficPhysics,r.distance*r.worldScale,travelWorldX(r.x));}
 assert.equal(r.rideViolations.motorCollision,1);assert.ok(r.quality<100);
});
test('hidden actor returning from a district/event exclusion cannot reappear overlapping the rider',()=>{
 const f=new TrafficPhysics();let at=30,x=MOTOR_WORLD_X,clock=0;
 f.step(at,at,x,x,0,clock,open,open);
 const v=f.bodies.find(v=>v.a.id==='delivery-van');v.at=at-v.length-1;
 const other=f.bodies.find(v=>v.a.burst);other.at=at+40;
 const visible=(a,p)=>a.id!==v.a.id||p>=at-1;
 for(let k=0;k<160;k++){
  const out=f.step(at,at+.05,x,x,.05,clock,visible,open);clock+=.05;at=out.at;x=out.x;
  if(visible(v.a,v.at))noOverlap(f,at,x);
 }
 assert.ok(at>30);
});
