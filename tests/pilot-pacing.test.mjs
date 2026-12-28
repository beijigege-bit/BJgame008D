import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {obstacle,pilotMarker}=await import('../assets/scripts/Street.ts');
const {Ledger}=await import('../server/ledger.mjs');

// A legal controller selects the next marked route point, releases well ahead
// of the yellow slow markers and never accelerates in the parking approach.
// This verifies feasibility, not real-player completion rates.
function safeRun(order,index,xp,mode='mixed',assignmentId='pilot-'+index,plotSeed=''){
 const run=new RideRun({order,event:C.events[index],index,assignmentId,plotSeed},xp);
 const plan=run.pilot;
 const points=[...plan.gates.map(g=>({at:g.at,lane:g.lane,kind:g.kind,id:g.id})),
   ...run.pickups.map(p=>({at:p.at,lane:p.lane,kind:'star',id:p.id}))].sort((a,b)=>a.at-b.at);
 let result,dt=1/60;
 for(let i=0;i<6000;i++){
  const next=points.find(p=>p.at>=run.distance-1e-7);
  const slow=plan.gates.some(g=>!g.passed&&g.kind==='slow'&&(g.at-run.distance)*run.worldScale<=15);
  const parking=run.distance>=run.parkingAt;
  if(parking)run.lane=run.stopLane;
  else if(next)run.lane=next.lane;
  run.held=!slow&&!parking&&(mode==='boost'||mode==='mixed'&&Math.floor(run.rideSeconds*1.15)%3!==0);
  const before=run.time;
  result=run.tick(dt);
  assert.ok(run.speed<=25.0001);
  if(result==='event'){
   const stopped=run.time;
   if(run.parkedAt)assert.ok(before-stopped>=0&&before-stopped<=dt+1e-6);
   else assert.ok(Math.abs(before-stopped-dt)<1e-6);
   assert.ok(run.resolve(true));assert.ok(Math.abs(stopped-run.time-run.eventDelay)<1e-5);
  }
  if(result==='complete'||result==='failed')break;
 }
 return {run,result};
}

test('three onboarding designs remain intact and later slots have unique deterministic gate sequences',()=>{
 for(const o of C.orders)for(let i=0;i<3;i++)for(let g=0;g<4;g++){
  const plan=C.routePlan(o,i,g),p=plan.pilot;
  assert.equal(p.stage,i+1);assert.equal(p.gates.length,[7,10,12][i]);
  assert.ok(plan.pickups.length>=30&&plan.pickups.length<=40);assert.equal(new Set(plan.pickups.map(v=>v.id)).size,plan.pickups.length);
  assert.ok(p.eventAt>o.distance*.45&&p.eventAt<o.distance*.56);
  assert.equal(p.fast,[25,31,35][i]);assert.equal(p.deadline,[32,39,44][i]);
  assert.ok(p.gates.some(g=>g.kind==='slow')&&p.gates.some(g=>g.kind==='double'));
  for(let j=0;j<p.gates.length;j++){
   const gate=p.gates[j],members=plan.obstacles.filter(x=>x.gateId===gate.id);
   assert.ok(gate.at<p.parkingAt&&Math.abs(gate.at-p.eventAt)*p.worldScale>21);
   assert.equal(members.length,gate.kind==='slow'?3:gate.kind==='double'?2:1);
   if(gate.kind!=='slow')assert.ok(!members.some(x=>x.lane===gate.lane));
   if(j)assert.ok((gate.at-p.gates[j-1].at)*p.worldScale>=24);
  }
  for(const star of plan.pickups){
   assert.ok(star.at>0&&star.at<p.parkingAt);
   assert.ok(Math.abs(star.at-p.eventAt)*p.worldScale>=20);
   assert.ok(plan.obstacles.every(x=>x.lane!==star.lane||Math.abs(star.at-x.at)*p.worldScale>=4));
  }
 }
 const signatures=new Set();
 for(let i=3;i<30;i++){
  const route=C.routePlan(C.orders[i],i,0),p=route.pilot;
  assert.equal(p.stage,i+1);assert.ok(route.pickups.length>=30&&route.pickups.length<=40);assert.ok(p.gates.length>=8&&p.gates.length<=12);
  assert.ok(p.gates.filter(g=>g.kind==='slow').length>=2);assert.ok(p.gates.some(g=>g.kind==='double'));
  signatures.add(p.gates.map(g=>[g.kind,g.type,g.lane]).join('|'));
  for(let j=0;j<p.gates.length;j++){
   const g=p.gates[j],members=route.obstacles.filter(o=>o.gateId===g.id);
   assert.ok(g.at<p.parkingAt);assert.ok(Math.abs(g.at-p.eventAt)*p.worldScale>25);
   assert.equal(members.length,g.kind==='slow'?3:g.kind==='double'?2:1);
   if(g.kind!=='slow')assert.ok(!members.some(o=>o.lane===g.lane));
   if(j)assert.ok((g.at-p.gates[j-1].at)*p.worldScale>=24);
  }
 }
 assert.equal(signatures.size,27);
 for(let i=30;i<65;i++){
  const p=C.routePlan(C.orders[i%30],i,0).pilot;assert.equal(p.stage,4+(i-3)%27);
 }
});

test('every route uses calibrated coast time and a legal boost with the same HUD cap',()=>{
 for(const [index,order] of C.orders.entries()){
  const run=new RideRun({order,index,event:C.events[0],assignmentId:'pace'},0);
  const cruise=order.distance/run.timing.coast;
  for(const [held,speed,factor] of [[false,15,1],[true,25,1+run.timing.gain],[false,15,1]]){
   run.held=held;run.speed=speed;
   const start=run.distance;
   for(let i=0;i<10;i++)run.tick(.02);
   const rate=(run.distance-start)/.2;
   assert.ok(Math.abs(rate-cruise*factor)<1e-6);
   assert.ok(Math.abs(rate*run.worldScale-cruise*run.worldScale*factor)<1e-6);
   assert.equal(run.speed,speed);
  }
 }
});

test('safe mixed routes complete every onboarding order; event cost is separate from clean riding time',()=>{
 for(const order of C.orders)for(let index=0;index<3;index++)for(const xp of [0,65,175,360])for(const mode of ['mixed','coast','boost']){
  const {run,result}=safeRun(order,index,xp,mode);
  const msg=order.id+' '+index+' '+xp+' '+mode+' '+run.rideSeconds.toFixed(2)+' '+run.quality+' XP '+run.experience;
  assert.equal(result,'complete',msg);assert.ok(run.quality>=100+Math.min(0,run.eventResult.quality),msg);assert.equal(run.experience,run.pickups.length,msg);
  assert.equal(run.safeGates,run.pilot.gates.length,msg);if(run.eventResult.quality>=0)assert.equal(run.bestCombo,run.pilot.gates.length+2,msg);else assert.ok(run.bestCombo>=1,msg);
  const cruise=run.timing.coast;
  assert.ok(run.rideSeconds-run.eventDelay>=run.timing.fast-.02&&run.rideSeconds-run.eventDelay<=cruise+.02,msg);
  if(mode==='coast')assert.ok(Math.abs(run.rideSeconds-run.eventDelay-cruise)<.02,msg);
  assert.ok(run.time>-run.timing.grace,msg);if(mode==='boost')assert.ok(run.time>0,msg);
 }
});

test('collision uses actual lateral position, paired obstacles count once, slow gate requires releasing, and combo resets without changing income',()=>{
 const order=C.orders[0],p={order,event:C.events[0],index:0,assignmentId:'pilot'},r=new RideRun(p,0);
 const first=r.pilot.gates[0];
 r.distance=first.at-.2;r.lane=2;r.x=0;r.held=true;r.tick(.03);
 assert.ok(first.passed&&r.impact);assert.equal(r.combo,0);assert.ok(r.feedback.loss>0);assert.equal(r.feedback.kind,'impact');assert.ok(r.stumble>0);
 const gate=r.pilot.gates[1];r.distance=gate.at-.2;r.lane=gate.lane;r.x=(gate.lane-1)*2.25;r.held=false;r.tick(.03);
 assert.equal(r.combo,1);assert.equal(r.feedback.kind,'safe');assert.equal(r.safeGates,1);
 const slow=r.pilot.gates.find(g=>g.kind==='slow');
 r.distance=slow.at-.2;r.held=false;r.speed=15;r.tick(.03);
 assert.equal(r.combo,2);assert.equal(r.feedback.kind,'slow');assert.equal(r.safeGates,2);
 const b=new RideRun(p,0);const slow2=b.pilot.gates.find(g=>g.kind==='slow');b.distance=slow2.at-.2;b.speed=25;b.held=true;b.tick(.03);
 assert.ok(b.impact&&b.feedback.kind==='impact');assert.ok(b.quality>60&&b.quality<100,'three bump props cause one loss, not three');
 assert.equal(b.pilot.gates.filter(g=>g.passed).length,4);
 b.tick(.03);assert.equal(b.feedback,undefined);
});

test('pilot settlement persists bounded route stats and unchanged IDs/XP/income, including SQLite replays',()=>{
 const l=new Ledger(':memory:'),a=l.create(),p=C.pick(a.state);l.dispatch(a.token,{opId:'accept-p',action:'accept',assignmentId:p.assignmentId});
 const run=safeRun(p.order,0,0,'mixed',p.assignmentId,p.plotSeed).run;run.eventSeconds=6.7;
 const input=run.result(true),original=C.restore(JSON.stringify(l.snapshot(a.token).state)),baseline=C.settle(original,{...input,pilotStage:undefined});
 const r=l.settle(a.token,input).result;
 assert.equal(r.pilotStage,1);assert.equal(r.safeGates,7);assert.equal(r.bestCombo,run.bestCombo);assert.equal(r.eventSeconds,6.7);
 assert.equal(r.rideSeconds,Math.round(run.rideSeconds*10)/10);assert.equal(r.xpPickup,run.pickups.length);assert.equal(r.xp,baseline.xp);assert.equal(r.income,baseline.income);
 assert.ok(l.settle(a.token,input).duplicate);
 const p2=C.pick(l.snapshot(a.token).state);l.dispatch(a.token,{opId:'accept-p2',action:'accept',assignmentId:p2.assignmentId});
 const malicious=l.settle(a.token,{...input,id:p2.assignmentId,assignmentId:p2.assignmentId,orderId:p2.order.id,eventId:p2.event.id,eventResultId:undefined,pilotStage:2,bestCombo:999,safeGates:999,rideSeconds:999,eventSeconds:999,distance:p2.order.distance}).result;
 const secondPlan=C.routePlan(p2.order,p2.index,0);assert.equal(secondPlan.timing.deadline,39);assert.equal(malicious.bestCombo,secondPlan.pilot.gates.length+2);assert.equal(malicious.safeGates,secondPlan.pilot.gates.length);assert.equal(malicious.rideSeconds,secondPlan.timing.deadline+secondPlan.timing.grace*2);assert.equal(malicious.eventSeconds,600);
 l.close();
});

test('new clay barrier, cart and road indicators are finite indexed 3D meshes',()=>{
 for(const m of [obstacle('cart').m,obstacle('barrier').m,pilotMarker(true),pilotMarker(false)]){
  assert.ok(m.indices.length>0);assert.equal(m.positions.length,m.normals.length);
  const n=m.positions.length/3;assert.equal(m.colors.length,n*4);
  assert.ok([...m.positions,...m.normals,...m.colors].every(Number.isFinite));
  assert.ok(m.indices.every(i=>i>=0&&i<n&&Number.isInteger(i)));
 }
});
