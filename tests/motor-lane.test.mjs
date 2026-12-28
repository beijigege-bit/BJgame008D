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
 const r=new RideRun(p,xp);r.enableRoadTrip();r.trip.legs=legs;r.trip.hazards=[];r.obstacles=[];r.pickups=[];if(r.pilot)r.pilot.gates=[];
 r.eventAt=Infinity;r.distance=at/r.worldScale;r.lane=0;r.x=-SIM_LANE;return {r,s,p};
}
test('motor lane crossing uses curved-world adjacent lane; manual return works and violation is charged once per entry',()=>{
 for(const index of [0,3]){
  const {r}=make(index);assert.equal(r.shift(-1),true);assert.equal(r.lane,-1);assert.equal(r.shift(-1),false);assert.equal(r.lane,-1);
  for(let i=0;i<12;i++)r.tick(1/60,2+i/60);
  assert.equal(r.x,-2*SIM_LANE);assert.equal(travelWorldX(r.x),MOTOR_WORLD_X);assert.equal(r.violations,1);
  const pos=r.distance*r.worldScale;assert.ok(r.motorHint.includes('违规'));
  assert.equal(r.shift(1),true);let prev=r.x;for(let i=0;i<12;i++){r.tick(1/60,2.2+i/60);assert.ok(r.x>=prev-1e-9);prev=r.x}
  assert.equal(r.x,-SIM_LANE);assert.equal(r.violations,1);assert.ok(r.distance*r.worldScale>pos);
 }
});
test('automatic protected/district seam return is completed before geometry boundary at 30/60/120Hz and boosted maximum pace',()=>{
 for(const index of [0,3,29])for(const hz of [30,60,120])for(const seam of [66,54])for(const held of [false,true])for(const xp of [0,65,360]){
  const legs=seam===54?[{area:'estate',entry:54,exit:Infinity,done:true,opening:1,id:'test',place:'住宅'}]:[];
  const {r}=make(index,30.05,legs,xp);r.held=held;r.speed=held?25:15;
  assert.equal(r.shift(-1),true,'open can enter before seam');
  let reached=false,returned=false,at=0,clock=2;
  for(let i=0;i<1000;i++){
   const prior=r.x,priorAt=r.distance*r.worldScale;
   r.tick(1/hz,clock);clock+=1/hz;at=r.distance*r.worldScale;
   if(r.x< -SIM_LANE-.5)reached=true;
   if(reached&&r.x>=-SIM_LANE-1e-7&&at<seam)returned=true;
   // A smooth return, never a forbidden center at the seam itself.
   if(at>=seam){assert.equal(r.x,-SIM_LANE,JSON.stringify({index,hz,seam,held,at,priorAt,prior}));break;}
  }
  assert.ok(at>=seam&&reached&&returned,JSON.stringify({index,hz,seam,held,at,reached,returned}));
  assert.equal(r.shift(-1),false);assert.equal(r.lane,0);assert.ok(r.violations>=1);
 }
});
test('actual rendered car contact costs 2 seconds, reduces food quality and triggers return; collision does not repeat',()=>{
 const {r}=make(0,36);const pos=r.distance*r.worldScale;
 const actor=CITY_ACTORS[0];const clock=(pos-actor.start)/actor.speed;
 assert.equal(actorPose(actor,clock,pos).at,pos);assert.ok(!roadSeparated(pos));
 r.lane=-1;r.x=-2*SIM_LANE;r.held=true;r.speed=25;
 const time=r.time;r.tick(1/60,clock);
 assert.equal(r.impact?.type,'motor');assert.equal(r.lane,0);assert.equal(r.held,false);assert.ok(r.quality<100);assert.equal(r.violations,2);assert.ok(time-r.time>2);
 const q=r.quality,v=r.violations;for(let i=0;i<20;i++)r.tick(1/60,clock+(i+1)/60);
 assert.equal(r.quality,q);assert.equal(r.violations,v);assert.equal(r.x,-SIM_LANE);
});
test('motor lane incurs existing settlement penalty and cannot collect bicycle lane XP or safe combo',()=>{
 const {r,s}=make();r.lane=-1;r.x=-2*SIM_LANE;r.combo=4;
 const at=r.distance+.05;r.pickups=[{id:'test',at,lane:0,passed:false,collected:false}];r.pilot.gates=[{id:'test-gate',at,lane:0,kind:'single',type:'cone',passed:false}];r.obstacles=[{at,lane:0,type:'cone',hit:false,gateId:'test-gate'}];
 r.tick(.02,2);assert.equal(r.experience,0);assert.equal(r.safeGates,0);assert.equal(r.combo,0);assert.ok(r.violations>0);
 r.distance=r.order.distance;r.quality=100;r.rideSeconds=r.timing.deadline-1;
 const rec=C.settle(s,r.result(true));assert.ok(rec.penalty>=8);assert.ok(rec.violations>=1);assert.equal(s.streak,0);
});
