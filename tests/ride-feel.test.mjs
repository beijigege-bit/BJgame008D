import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {FEEL,LaneTransition,feelGateHit,isFeelPilot}=await import('../assets/scripts/RideFeel.ts');
const {SIM_LANE}=await import('../assets/scripts/Street.ts');
const build=(index=0,mode='normal')=>new RideRun({order:{...C.orders[index%30],...(mode!=='normal'?{mode}:{})},index,mode,event:C.events[index%15],assignmentId:'feel-'+index},0);
function emptyRoute(r){r.obstacles=[];r.pickups=[];if(r.pilot)r.pilot.gates=[];r.eventStarted=r.eventDone=true}
function reach(r,predicate,dt,max=2){let t=0;while(t<max&&!predicate()){r.tick(dt);t+=dt}return t}

test('all routes use exact 180ms steering and quicker boost release at three frame rates',()=>{
 for(let i=0;i<60;i++)for(const mode of ['normal','urgent','pair'])assert.ok(build(i,mode).feelTrial);
 assert.equal(isFeelPilot(-1,'normal'),false);
 for(const hz of [30,60,120]){
  const dt=1/hz,r=build(),old=build();old.legacyFeel=true;emptyRoute(r);emptyRoute(old);
  r.shift(1);old.shift(1);r.tick(dt);old.tick(dt);
  assert.ok(r.x>old.x,'instant perceptible movement');
  const tm=dt+reach(r,()=>r.x>=SIM_LANE-1e-7,dt);assert.ok(tm>=FEEL.singleShift-1e-7&&tm<=FEEL.singleShift+dt+1e-7,hz+' '+tm);
  assert.ok(r.x<=SIM_LANE);
  r.held=old.held=true;
  const fast=reach(r,()=>r.speed>=24,dt),slow=reach(old,()=>old.speed>=24,dt);
  assert.ok(fast<slow&&fast<=.27+dt);assert.ok(r.speed<=25);
  r.speed=old.speed=25;r.held=old.held=false;
  assert.ok(reach(r,()=>r.speed<=17.5,dt)<reach(old,()=>old.speed<=17.5,dt));
 }
});
test('rapid direction reversal rebases the lane curve without overshoot or a fourth lane',()=>{
 const m=new LaneTransition();let x=m.step(0,SIM_LANE,.06);
 assert.ok(x>0&&x<SIM_LANE);
 const reversed=m.step(x,-SIM_LANE,.016);assert.ok(reversed<x&&reversed>=-SIM_LANE);
 x=reversed;for(let i=0;i<30;i++){x=m.step(x,-SIM_LANE,1/60);assert.ok(Math.abs(x)<=SIM_LANE)}
 assert.equal(x,-SIM_LANE);assert.equal(m.step(x,-999,1/60),-SIM_LANE);
});
test('render-position collision tolerance never permits squeezing between two blocked lanes; impact costs existing 2s only',()=>{
 const cone={lane:1,type:'cone'},box={lane:0,type:'box'};
 assert.equal(feelGateHit([cone],SIM_LANE*.44),undefined);
 assert.equal(feelGateHit([cone],SIM_LANE*.35),cone);
 assert.ok(feelGateHit([cone,box],-.5*SIM_LANE));
 const r=build(),g=r.pilot.gates[0],o=r.obstacles.find(v=>v.gateId===g.id);
 r.distance=g.at-.01;r.lane=o.lane;r.x=(o.lane-1)*SIM_LANE;r.speed=15;r.held=false;
 const before=r.rideSeconds;r.tick(.02);assert.ok(r.impact);assert.equal(r.feedback.seconds,2);
 assert.ok(Math.abs(r.rideSeconds-before-2-.02)<1e-6);assert.equal(r.stumble,FEEL.impactRecover);
});
test('five collected stars form a real consecutive chain but do not change XP awards; a missed star breaks it',()=>{
 const r=build();r.obstacles=[];r.pilot.gates=[];r.eventStarted=r.eventDone=true;
 const group=r.pickups.slice(0,5);
 for(let i=0;i<5;i++){const p=group[i];r.distance=p.at-.01;r.lane=p.lane;r.x=(p.lane-1)*SIM_LANE;r.tick(.02);assert.equal(r.pickupChainThisFrame,i+1);assert.equal(r.experience,i+1)}
 const other=build();other.obstacles=[];other.pilot.gates=[];other.eventStarted=other.eventDone=true;
 const [a,b,c,d,e,f]=other.pickups;
 for(const [p,lane] of [[a,a.lane],[b,(b.lane+1)%3],[c,c.lane]]){other.distance=p.at-.01;other.lane=lane;other.x=(lane-1)*SIM_LANE;other.tick(.02)}
 assert.equal(other.pickupChainThisFrame,1);assert.equal(other.experience,2);
 for(const [p,chain] of [[d,2],[e,3],[f,1]]){other.distance=p.at-.01;other.lane=p.lane;other.x=(p.lane-1)*SIM_LANE;other.tick(.02);assert.equal(other.pickupChainThisFrame,chain)}
});
