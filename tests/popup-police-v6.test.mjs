import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {SIM_LANE}=await import('../assets/scripts/Street.ts');
function make(index=0,xp=0){
 const s=C.empty();s.nextOrder=s.dispatch.cursor=index;s.xp=xp;const p=C.pick(s);
 assert.ok(C.accept(s,p.assignmentId,Date.now()).ok);const run=new RideRun(C.pick(s),xp),trip=run.enableRoadTrip();
 run.obstacles=[];run.pickups=[];run.pilot.gates=[];trip.legs=[];trip.hazards=[];trip.trafficScenes=[];run.eventAt=Infinity;run.trafficVisible=()=>false;
 return {run,trip,s};
}
test('tutorial clocks unchanged; normal routes progress to 60s, alternating longer jobs reach 80s without reducing world speed',()=>{
 const actual=[],speeds=[];
 for(let i=0;i<30;i++){
  const s=C.empty();s.nextOrder=s.dispatch.cursor=i;const p=C.pick(s),bike=C.routePlan(p.order,p.index,0),motor=C.routePlan(p.order,p.index,1);
  actual.push(bike.timing.deadline);
  const speed=plan=>p.order.distance/plan.timing.coast*plan.pilot.worldScale;
  assert.ok(Math.abs(speed(motor)/speed(bike)-1.1)<1e-10);
  if(i>=3)speeds.push(speed(bike));
  assert.equal(bike.pilot.deadline,bike.timing.deadline);
 }
 assert.deepEqual(actual.slice(0,3),[32,39,44]);assert.ok(actual.slice(3,10).every((d,i,a)=>i===0||d>=a[i-1]));
 assert.equal(actual[9],60);assert.equal(actual.at(-1),80);assert.equal(Math.max(...actual),80);
 assert.ok(actual.slice(9).filter(d=>d===60).length>=10);
 assert.ok(Math.max(...speeds)-Math.min(...speeds)<1e-7);
});
test('early actual collisions queue, no modal during first ten live seconds, strict greater-than-five-second spacing, paused reads consume no live time',()=>{
 const {run:r,trip:t}=make();
 const hit=type=>{r.obstacles.push({at:r.distance+.01,lane:1,type,hit:false})};
 hit('box');assert.equal(r.tick(.02),'running');assert.ok(r.quality<100);assert.ok(t.hasDeferred);assert.equal(t.pending,undefined);
 let state='running';while(r.liveSeconds<9.95){state=r.tick(.05);assert.equal(state,'running')}
 for(let i=0;i<10&&state!=='road';i++)state=r.tick(.02);
 assert.equal(state,'road');assert.equal(t.pending.type,'box');const first=r.liveSeconds,clock=r.time,dist=r.distance;
 assert.ok(first>=10-1e-7);
 assert.equal(r.tick(.1),'road');assert.equal(r.liveSeconds,first);assert.equal(r.time,clock);assert.equal(r.distance,dist);
 assert.ok(t.choose(r,0));hit('goose');assert.equal(r.tick(.05),'running');assert.ok(t.hasDeferred);
 while(r.liveSeconds-first<4.96){assert.equal(r.tick(.05),'running')}
 while((state=r.tick(.02))!=='road')assert.ok(r.liveSeconds-first<5.2);
 assert.ok(r.liveSeconds-first>5);assert.equal(t.pending.type,'duck');assert.ok(t.choose(r,0));
 assert.deepEqual(r.roadEvents.map(v=>v.kind),['box','duck']);assert.ok(!t.hasDeferred);
});
test('a main route story reached during the quiet window still opens after ten seconds instead of disappearing',()=>{
 const {run:r}=make();r.eventAt=r.distance+1;
 for(let i=0;i<99;i++)assert.equal(r.tick(.1),'running');
 assert.equal(r.eventStarted,false);let result=r.tick(.1);
 if(result==='running')result=r.tick(.02);
 assert.equal(result,'event');assert.ok(r.liveSeconds>=10-1e-7);assert.equal(r.eventStarted,true);assert.ok(r.resolve(true));
});
test('three-second warning disappears on real return before five seconds; no automatic steering, actual late catch still records once during warm-up',()=>{
 const setup=()=>{const {run:r}=make();r.distance=20/r.worldScale;r._lane=-1;r.x=-2*SIM_LANE;return r};
 const r=setup();for(let i=0;i<61;i++)assert.equal(r.tick(.05),'running');
 assert.ok(r.motorExposure>=3);assert.ok(r.policeAheadAt!==undefined);assert.match(r.motorHint,/前方交警/);
 assert.ok(r.shift(1));for(let i=0;i<8;i++)r.tick(.05);
 assert.equal(r.x,-SIM_LANE);assert.equal(r.policeAheadAt,undefined);assert.equal(r.motorExposure,0);assert.ok(!r.roadEvents.some(v=>v.kind==='police'));
 const caught=setup();for(let i=0;i<99;i++)assert.equal(caught.tick(.05),'running');
 assert.ok(!caught.roadEvents.some(v=>v.kind==='police'));
 assert.equal(caught.tick(.05),'running');assert.ok(caught.roadEvents.some(v=>v.kind==='police'));assert.equal(caught.roadEvents.filter(v=>v.kind==='police').length,1);assert.equal(caught.lane,-1);
 const at=caught.distance,time=caught.time;
 while(caught.liveSeconds<9.95){assert.equal(caught.tick(.05),'running');assert.equal(caught.distance,at);assert.equal(caught.time,time)}
 let result='running';for(let i=0;i<10&&result!=='police';i++)result=caught.tick(.02);
 assert.equal(result,'police');assert.ok(caught.liveSeconds>=10-1e-7);assert.ok(caught.acknowledgePolice());assert.ok(!caught.acknowledgePolice());assert.equal(caught.lane,-1);
 assert.ok(!caught.interceptPolice());assert.equal(caught.roadEvents.filter(v=>v.kind==='police').length,1);
});
