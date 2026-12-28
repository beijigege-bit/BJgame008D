import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {trafficIncidents,trafficRoadResult,validateRoadEvents}=await import('../assets/scripts/RoadIncidents.ts');
const {SIM_LANE,MOTOR_WORLD_X,WRONG_WORLD_X,travelWorldX,trafficFixture,trafficSignalLamp,trafficDoorLeaf}=await import('../assets/scripts/Street.ts');
const {CITY_ACTORS,actorPose}=await import('../assets/scripts/CityMotion.ts');
function make(index=0,gear=0,mode='normal'){
 const s=C.empty();s.player='traffic-qa';s.xp=C.GEAR[gear].xp;s.nextOrder=mode==='normal'?index:Math.max(3,index);s.dispatch.cursor=index;
 const p=C.modeOffer(s,mode,100000);if(!p?.available)return null;
 const r=new RideRun(p,s.xp);r.enableRoadTrip();return {r,p,s};
}
test('all available 30 normal/urgent/pair stages and gear tiers have actual authored traffic and checkpoint locations, away from stars and gates',()=>{
 const counts={normal:0,urgent:0,pair:0},kinds=new Set();
 for(const mode of Object.keys(counts))for(let i=0;i<30;i++)for(let gear=0;gear<4;gear++){
  const v=make(i,gear,mode);if(!v)continue;const {r}=v,scene=r.trip.trafficScenes.find(h=>h.kind!=='checkpoint'),officer=r.trip.trafficScenes.find(h=>h.kind==='checkpoint');
  assert.ok(scene&&officer,[mode,i+1,gear].join(' '));counts[mode]++;kinds.add(scene.kind);
  assert.ok(scene.at>20&&scene.at<r.parkingAt*r.worldScale);assert.ok(!r.trip.section(scene.at));assert.ok(!r.trip.separated(scene.at-3)&&!r.trip.separated(scene.at+3));
  assert.ok(r.pickups.every(v=>Math.abs(v.at*r.worldScale-scene.at)>=4-1e-8));
  assert.ok(r.obstacles.every(v=>Math.abs(v.at*r.worldScale-scene.at)>=4-1e-8));
  assert.ok(Math.abs(officer.at-scene.at)>22);
 }
 assert.deepEqual(counts,{normal:120,urgent:90,pair:60});assert.deepEqual([...kinds].sort(),['door','signal','turn','zebra']);
});
test('traffic safe and risky choices have canonical deterministic results, no safe fines or risky time advantage; fixtures are actual valid 3D meshes',()=>{
 for(const kind of Object.keys(trafficIncidents)){
  const [safe,bad]=trafficIncidents[kind].choices;
  assert.ok(safe.results.length>=14&&bad.results.length>=14);
  assert.equal(new Set(safe.results).size,safe.results.length);assert.equal(new Set(bad.results).size,bad.results.length);
  for(let gear=0;gear<4;gear++){
   const key='traffic-test',seed='stable',slot='traffic-'+kind+'-0',full=key+'|'+seed+'|'+slot;
   const a=trafficRoadResult(kind,0,gear,full),b=trafficRoadResult(kind,1,gear,full);
   assert.ok(a.safeChoice);assert.equal(a.violation,false);if(kind==='turn'&&a.cash>0){assert.ok(a.loss>0&&a.text.includes('赔付'))}else{assert.equal(a.cash,0);assert.equal(a.loss,0);}
   assert.ok(b.seconds>a.seconds&&b.loss>0&&b.cash<=0&&!b.safeChoice);assert.equal(b.violation,['signal','zebra'].includes(kind));
   assert.deepEqual(validateRoadEvents([{id:b.id,cash:999,seconds:0,loss:0}],gear,key,seed),[b]);
   assert.throws(()=>validateRoadEvents([{id:b.id.replace(/-\d+$/,'-999')}],gear,key,seed),/invalid traffic branch/);
  }
 }
 for(const mesh of [...Object.keys(trafficIncidents).map(trafficFixture),trafficFixture('checkpoint'),trafficSignalLamp(true),trafficSignalLamp(false),trafficDoorLeaf()]){
  const n=mesh.positions.length/3;assert.ok(n>0&&n<65536);assert.ok(mesh.indices.every(i=>i>=0&&i<n));assert.ok(mesh.positions.every(Number.isFinite));
 }
});
test('actual opposite lane position collides with opposing car, records wrong-way violation, no XP, manual return via adjacent lane',()=>{
 const {r}=make(0);r.trip.trafficScenes=[];r.trip.hazards=[];r.trip.legs=[];r.obstacles=[];r.pickups=[];r.pilot.gates=[];r.eventAt=Infinity;
 r.distance=35/r.worldScale;r.lane=0;r.x=-SIM_LANE;
 assert.equal(r.shift(-1),true);assert.equal(r.shift(-1),true);assert.equal(r.lane,-2);assert.equal(r.shift(-1),false);
 r.x=-3*SIM_LANE;assert.equal(travelWorldX(r.x),WRONG_WORLD_X);
 const a=CITY_ACTORS.find(a=>a.lane===WRONG_WORLD_X&&a.enabled!==false),pos=r.distance*r.worldScale;
 const clock=((a.start-pos+72)%72)/a.speed;
 assert.ok(Math.abs(actorPose(a,clock,pos).at-pos)<1e-6);
 r.tick(.012,clock);assert.equal(r.rideViolations.wrongWay,1);assert.ok(r.violations>=3);assert.equal(r.impact?.type,'motor');assert.equal(r.lane,-2);
 assert.equal(r.shift(1),true);assert.equal(r.lane,-1);assert.equal(r.shift(1),true);assert.equal(r.lane,0);
 for(let i=0;i<20;i++)r.tick(1/60,clock+(i+1)/60);assert.equal(r.x,-SIM_LANE);
});
test('scenic checkpoint does not impose instant fines; same five-second motor and wrong-way rule',()=>{
 const makeRun=()=>{const {r}=make(0);r.trip.legs=[];r.trip.trafficScenes=[{kind:'checkpoint',at:46,done:false,id:'traffic-checkpoint-0'}];r.trip.hazards=[];r.obstacles=[];r.pickups=[];r.pilot.gates=[];r.eventAt=Infinity;r.distance=40.95/r.worldScale;r.liveSeconds=12;r.trafficVisible=()=>false;return r};
 const legal=makeRun();assert.equal(legal.tick(.02,0),'running');assert.equal(legal.roadEvents.length,0);assert.ok(legal.trip.trafficScenes[0].done);
 const wrong=makeRun();wrong.lane=0;wrong.shift(-1);wrong.shift(-1);wrong.x=-3*SIM_LANE;
 assert.equal(wrong.tick(.02,0),'running');assert.equal(wrong.roadEvents.length,0);assert.equal(wrong.rideViolations.wrongWay,1);
 const a=makeRun(),b=makeRun();a.x=-2*SIM_LANE;b.x=-3*SIM_LANE;
 a.exposePolice(3,a.x);b.exposePolice(3,b.x);assert.equal(b.motorExposure,a.motorExposure);assert.ok(a.policeAheadAt!==undefined&&b.policeAheadAt!==undefined);
 for(const run of [a,b]){run.exposePolice(2,run.x);assert.equal(run.roadEvents.filter(v=>v.kind==='police').length,1);assert.ok(run.presentPolice());assert.ok(run.acknowledgePolice());assert.ok(!run.interceptPolice())}
});
