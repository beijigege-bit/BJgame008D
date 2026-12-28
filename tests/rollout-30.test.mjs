import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');

test('all electric vehicles travel exactly ten percent farther per second at equal throttle, at equal legal gauge, with identical road and deadline',()=>{
 for(let index=0;index<30;index++)for(const mode of ['normal','urgent','pair']){
  const order={...C.orders[index],mode},p={order,event:C.events[0],index,mode,firstStop:order.distance*.56,assignmentId:'speed-'+index};
  for(const dt of [1/30,1/60,1/120]){
   const runs=[0,65,175,360].map(xp=>new RideRun(p,xp));
   for(const r of runs){r.eventDone=r.eventStarted=true;r.secondPicked=true;r.firstDelivered=true;r.obstacles=[];r.pickups=[];r.pilot.gates=[];}
   for(const held of [false,true]){
    const moves=runs.map(r=>{
     r.distance=0;r.speed=held?25:15;r.held=held;
     for(let j=0;j<Math.round(1/dt);j++)r.tick(dt);
     return r.distance*r.worldScale;
    });
    for(let n=1;n<runs.length;n++){
     assert.ok(Math.abs(moves[n]/moves[0]-1.10)<1e-7,[index,mode,dt,held,moves].join(' '));
     assert.equal(runs[n].timing.speedFactor,1.1);assert.equal(runs[n].worldScale,runs[0].worldScale);
     assert.equal(runs[n].timing.deadline,runs[0].timing.deadline);
     assert.equal(runs[n].speed,runs[0].speed);assert.ok(runs[n].feelTrial);
    }
   }
  }
 }
});

test('all 30 route stages offer collectible dense star sequences at each gear and 30/60/120Hz; no player data changes during run',()=>{
 for(let index=0;index<30;index++)for(const xp of [0,65,175,360])for(const hz of [30,60,120]){
  const s=C.empty();s.xp=xp;s.nextOrder=index;s.dispatch.cursor=index;
  const p=C.pick(s);assert.ok(C.accept(s,p.assignmentId).ok);
  const active=C.pick(s),r=new RideRun(active,xp),dt=1/hz;
  const points=[...r.pilot.gates.map(g=>({at:g.at,lane:g.lane,kind:g.kind})),...r.pickups.map(x=>({at:x.at,lane:x.lane,kind:'xp'}))].sort((a,b)=>a.at-b.at);
  const safeCost=r.quality;let result;
  for(let j=0;j<hz*150;j++){
   const next=points.find(x=>x.at>=r.distance-1e-7),parking=r.distance>=r.parkingAt;
   const slow=r.pilot.gates.some(g=>!g.passed&&g.kind==='slow'&&(g.at-r.distance)*r.worldScale<=15);
   if(parking)r.lane=r.stopLane;else if(next)r.lane=next.lane;
   r.held=!parking&&!slow;
   result=r.tick(dt);
   if(result==='event')assert.ok(r.resolve(true));
   if(result==='complete'||result==='failed')break;
  }
  const label=[index+1,xp,hz,result,r.experience,r.safeGates,r.quality,r.time].join(' ');
  assert.equal(result,'complete',label);assert.equal(r.experience,r.pickups.length,label);assert.equal(r.safeGates,r.pilot.gates.length,label);
  assert.ok(r.quality>=safeCost+Math.min(0,r.eventResult.quality),label);assert.ok(r.time>0,label);
  assert.equal(s.xp,xp);assert.equal(s.ledger.length,0);
  const receipt=C.settle(s,r.result(true));assert.equal(receipt.xpPickup,r.pickups.length,label);assert.equal(receipt.pilotStage,index+1);
 }
});

test('paired order handoff restores bounded safe-combo data and XP after reload without crediting either early',()=>{
 const s=C.empty();s.nextOrder=8;s.dispatch.cursor=8;s.xp=175;
 const offer=C.pick(s);assert.ok(C.accept(s,offer.assignmentId,Date.now(),'pair').ok);const p=C.pick(s),r=new RideRun(p,s.xp);
 const gateCount=r.pilot.gates.filter(g=>g.at<=p.firstStop).length;
 const ack=C.confirmHandoff(s,p.assignmentId,{distance:p.firstStop,quality:100,eventId:p.event.id,good:true,violations:0,rideSeconds:38,experienceIds:['xp-0-0'],combo:999,bestCombo:999,safeGates:999});
 assert.ok(ack.ok);assert.equal(ack.checkpoint.safeGates,gateCount);assert.equal(ack.checkpoint.bestCombo,gateCount+2);assert.equal(ack.checkpoint.combo,gateCount+2);
 const restored=C.restore(JSON.stringify(s)),continued=new RideRun(C.pick(restored),restored.xp);
 assert.equal(continued.safeGates,gateCount);assert.equal(continued.bestCombo,gateCount+2);assert.equal(continued.combo,gateCount+2);assert.equal(continued.experience,1);
 assert.equal(restored.xp,175);assert.equal(restored.ledger.length,0);
});

test('all 30 stages and urgent/pair orders add denser ribbons while keeping original ID groups and route safety margins',()=>{
 for(let i=0;i<30;i++)for(const mode of ['normal','urgent','pair']){
  const s=C.empty();s.nextOrder=mode==='normal'?i:Math.max(i,3);s.dispatch.cursor=i;s.xp=360;
  const o=C.modeOffer(s,mode);assert.ok(o.available);
  const p=C.routePlan(o.order,o.index,3);
  const expected=mode==='normal'?(i===0?30:i<15?35:40):40;
  assert.equal(p.pickups.length,expected,[i+1,mode].join(' '));
  assert.equal(new Set(p.pickups.map(x=>x.id)).size,expected);
  for(let g=0;g<4;g++){const row=p.pickups.slice(g*5,g*5+5);assert.deepEqual(row.map(v=>v.id),[0,3,1,4,2].map(j=>'xp-'+g+'-'+j));}
  for(const v of p.pickups.slice(o.order.longTrial?40:20)){
   const world=v.at*p.pilot.worldScale;
   assert.ok((p.pilot.parkingAt-v.at)*p.pilot.worldScale>=8);
   assert.ok(Math.abs(world-p.pilot.eventAt*p.pilot.worldScale)>=25-1e-8);
   assert.ok(p.obstacles.every(x=>Math.abs(x.at-v.at)*p.pilot.worldScale>=6-1e-8));
  }
 }
});
