import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');const {RideRun}=await import('../assets/scripts/RideRun.ts');const {Ledger}=await import('../server/ledger.mjs');
function state(index=3,xp=175,cursor=0){let s=C.empty();s.nextOrder=index;s.xp=xp;s.dispatch.cursor=cursor;return s}
function choose(s,mode){const p=C.pick(s);assert.ok(C.accept(s,p.assignmentId,Date.now(),mode).ok);return C.pick(s)}
function simulate(s,p,boost=false){
 const run=new RideRun(p,s.xp),dt=1/60,points=[...run.pilot.gates.map(g=>({at:g.at,lane:g.lane,kind:g.kind})),...run.pickups.map(g=>({at:g.at,lane:g.lane,kind:'star'}))].sort((a,b)=>a.at-b.at);
 let result,pickups=0,handoffs=0;
 for(let i=0;i<6500;i++){
  const next=points.find(q=>q.at>=run.distance-1e-7);
  const slow=run.pilot.gates.some(g=>!g.passed&&g.kind==='slow'&&(g.at-run.distance)*run.worldScale<=15);
  const parking=run.distance>=run.parkingAt||run.nearingFirstStop;
  if(parking)run.lane=run.targetLane;else if(next)run.lane=next.lane;
  run.held=boost&&!slow&&!parking;
  result=run.tick(dt);assert.ok(run.speed<=25.0001);
  if(result==='pickup'){pickups++;assert.ok(run.confirmPickup())}
  if(result==='event')assert.ok(run.resolve(true));
  if(result==='handoff'){
   handoffs++;const receipt=run.result(false);
   const checkpoint=C.confirmHandoff(s,p.assignmentId,{...receipt,rideSeconds:run.rideSeconds});
   assert.ok(checkpoint.ok);assert.ok(run.confirmHandoff(checkpoint.checkpoint));
  }
  if(result==='complete'||result==='failed')break;
 }
 return {run,result,pickups,handoffs};
}
test('mode selection unlocks only after three onboarding slots; accepted modes and deterministic pair cannot reroll',()=>{
 for(const [i,xp] of [[0,400],[2,400],[3,0]]){let s=state(i,xp),p=C.pick(s);assert.ok(!C.modeOffer(s,'urgent').available);assert.equal(C.accept(s,p.assignmentId,Date.now(),'pair').ok,false);assert.ok(C.modeOffer(s,'normal').available)}
 let s=state(3,65),base=C.pick(s),urgent=C.modeOffer(s,'urgent');assert.ok(urgent.available);assert.equal(urgent.order.id,base.order.id);assert.equal(C.modeOffer(s,'pair').available,false);
 assert.equal(C.pick(s).assignmentId,base.assignmentId);assert.equal(C.pick(s).accepted,false);
 const accepted=choose(s,'urgent');assert.equal(accepted.mode,'urgent');assert.equal(C.accept(s,base.assignmentId,Date.now(),'normal').ok,false);
 let pairState=state(3,175),p=choose(pairState,'pair'),copy=C.restore(JSON.stringify(pairState)),q=C.pick(copy);
 assert.equal(q.mode,'pair');assert.equal(q.secondary.id,p.secondary.id);assert.notEqual(q.base.place,q.secondary.place);assert.notEqual(q.base.shop,q.secondary.shop);
 assert.equal(q.saved,q.base.distance+q.secondary.distance-q.order.distance);assert.ok(q.saved>0);assert.ok(C.previewOffer(copy,'pair'));assert.equal(C.pick(copy).assignmentId,p.assignmentId);
});
test('all system templates support legal urgent and two-stop paired routes; safe delivery remains feasible after stochastic event costs',()=>{
 for(let i=0;i<30;i++)for(const [mode,xps] of [['urgent',[65,175,360]],['pair',[175,360]]])for(const xp of xps)for(const boost of [false,true]){
  const s=state(3,xp,i),p=choose(s,mode),{run,result,pickups,handoffs}=simulate(s,p,boost);
  const msg=i+' '+mode+' '+xp+' '+boost+' q='+run.quality+' t='+run.rideSeconds.toFixed(2)+' left='+run.time;
  assert.equal(result,'complete',msg);assert.ok(run.quality>=90,msg);assert.ok(run.time>-run.timing.grace,msg);if(boost)assert.ok(run.time>0,msg);
  assert.equal(pickups,mode==='pair'?1:0,msg);assert.equal(handoffs,mode==='pair'?1:0,msg);
  const r=C.settle(s,run.result(true));assert.equal(r.deliveredCount,mode==='pair'?2:1,msg);assert.equal(r.modeBonus,r.lateSeconds===0&&r.quality>=90&&(!r.firstDelivered||r.firstQuality>=90)?p.bonus:0,msg);
  assert.equal(C.stats(s).orders,mode==='pair'?2:1);assert.equal(s.nextOrder,4);assert.equal(s.xp,xp+r.xp);
 }
});
test('saved first handoff survives a reload and partial completion; no XP or bonus at intermediate checkpoint',()=>{
 const s=state(),p=choose(s,'pair'),run=new RideRun(p,s.xp);
 assert.equal(C.confirmHandoff(s,p.assignmentId,{distance:12,quality:100,eventId:p.event.id}).ok,false);
 assert.throws(()=>C.settle(s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,distance:p.order.distance,complete:true,quality:100,firstDelivered:true}),/first handoff/);
 const checkpoint=C.confirmHandoff(s,p.assignmentId,{distance:p.firstStop,quality:98,eventId:p.event.id,good:true,violations:0,rideSeconds:38,experienceIds:['xp-0-0','invalid']});
 assert.ok(checkpoint.ok);assert.equal(s.xp,175);assert.equal(s.ledger.length,0);assert.equal(checkpoint.checkpoint.experienceIds.length,1);
 assert.deepEqual(C.confirmHandoff(s,p.assignmentId,{quality:100}).checkpoint,checkpoint.checkpoint);
 const res=C.restore(JSON.stringify(s)),q=C.pick(res),resumed=new RideRun(q,res.xp);
 assert.ok(resumed.firstDelivered&&resumed.secondPicked);assert.equal(resumed.distance,p.firstStop);assert.equal(resumed.quality,98);assert.equal(resumed.time,checkpoint.checkpoint.remaining);
 const result=C.settle(res,{...resumed.result(false),distance:p.firstStop+1,quality:0,complete:false,modeBonus:999});
 assert.equal(result.deliveredCount,1);assert.equal(result.modeBonus,0);assert.ok(result.gross>0);assert.equal(C.stats(res).orders,1);assert.equal(C.stats(res).attempts,2);
 assert.equal(C.settle(res,resumed.result(false)).id,result.id);assert.equal(res.ledger.length,1);
});
test('SQLite validates unlock, mode, first handoff and duplicate settlement; server owns simulated bonus and count',()=>{
 const db=new Ledger(':memory:'),a=db.create();let p=C.pick(a.state);
 assert.equal(db.dispatch(a.token,{opId:'locked-urgent',action:'accept',assignmentId:p.assignmentId,mode:'urgent'}).result.ok,false);
 for(let i=0;i<7;i++){
  p=C.pick(db.snapshot(a.token).state);assert.ok(db.dispatch(a.token,{opId:'base-'+i,action:'accept',assignmentId:p.assignmentId}).result.ok);
  db.settle(a.token,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,distance:p.order.distance,quality:100,complete:true,good:true,violations:0});
 }
 let snap=db.snapshot(a.token);assert.ok(snap.state.xp>=175);p=C.pick(snap.state);
 assert.ok(db.dispatch(a.token,{opId:'pair-accept',action:'accept',assignmentId:p.assignmentId,mode:'pair'}).result.ok);
 p=C.pick(db.snapshot(a.token).state);assert.equal(p.mode,'pair');
 const fake={id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,distance:p.order.distance,quality:100,complete:true,good:true,violations:0,firstDelivered:true,modeBonus:999};
 assert.throws(()=>db.settle(a.token,fake),/first handoff/);
 assert.ok(!db.dispatch(a.token,{opId:'bad-stop',action:'handoff',assignmentId:p.assignmentId,eventId:p.event.id,distance:1,quality:100}).result.ok);
 let checkpoint=db.dispatch(a.token,{opId:'real-stop',action:'handoff',assignmentId:p.assignmentId,eventId:p.event.id,distance:p.firstStop,quality:100,good:true,violations:0,rideSeconds:36});
 assert.ok(checkpoint.result.ok);assert.equal(checkpoint.snapshot.total.orders,snap.total.orders);
 const final=db.settle(a.token,fake);assert.equal(final.result.modeBonus,5);assert.equal(final.result.deliveredCount,2);assert.equal(final.snapshot.total.orders,snap.total.orders+2);
 assert.ok(db.settle(a.token,fake).duplicate);assert.equal(db.snapshot(a.token).total.orders,snap.total.orders+2);db.close();
});
