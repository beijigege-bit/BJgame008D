import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {gateIncidents,elderIncident,collisionIncidents,plotIncidentResults,plotIncidentResult,validateRoadEvents}=await import('../assets/scripts/RoadIncidents.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {Ledger}=await import('../server/ledger.mjs');
const sum=(pool,field)=>pool.reduce((a,v)=>a+v.weight*v[field],0)/pool.reduce((a,v)=>a+v.weight,0);
test('every story action has 11–14 weighted endings with genuinely different cost and art; risk has a worse expected outcome',()=>{
 for(const e of C.events){
  const safe=e.kind==='choice'?e.correct:0;
  const p=C.plotResults(e,safe,3,'test');
  assert.equal(p.length,14);assert.equal(new Set(p.map(v=>v.plotTitle)).size,14);
  for(let a=0;a<(e.kind==='choice'?e.options.length:2);a++){
   for(let tier=0;tier<4;tier++){
    const q=C.plotResults(e,a,tier,'test');
    assert.equal(q.length,11+tier,e.id);assert.ok(new Set(q.map(v=>[v.seconds,v.quality,v.cash,v.visual].join())).size>=7);
    assert.ok(q.some(v=>v.cash<0));assert.ok(q.some(v=>v.visual==='quick'||v.visual==='twist'));
    if(a!==safe){assert.ok(q.every(v=>v.cash<=0));const z=C.plotResults(e,safe,tier,'test');assert.ok(sum(q,'seconds')>sum(z,'seconds'));assert.ok(sum(q,'quality')<sum(z,'quality'));assert.ok(sum(q,'cash')<sum(z,'cash'))}
   }
   const seen=new Set();for(let i=0;i<2500;i++){const seed='story-'+i,v=C.plotOutcome(e,a,3,seed);assert.equal(C.plotOutcome(e,a,3,seed).id,v.id);seen.add(v.id)}
   assert.equal(seen.size,14,e.id+' '+a);
  }
 }
});
test('every road choice has distinct plot beats and money/time/food variation; granny risk has rare comic near-miss yet higher loss',()=>{
 for(const e of [...gateIncidents,elderIncident,...collisionIncidents])for(let a=0;a<e.choices.length;a++){
  for(let tier=0;tier<4;tier++){const p=plotIncidentResults(e,a,tier,'test');assert.equal(p.length,11+tier,e.kind);assert.ok(new Set(p.map(v=>[v.seconds,v.loss,v.cash,v.visual].join())).size>=7);assert.ok(p.some(v=>v.cash<0));assert.ok(p.some(v=>v.seconds<=1)||e.choices[a].violation)}
  const seen=new Set();for(let i=0;i<3000;i++)seen.add(plotIncidentResult(e,a,3,'road-'+i).id);assert.equal(seen.size,14,e.kind+' '+a);
 }
 const safe=plotIncidentResults(elderIncident,0,0,'test'),risk=plotIncidentResults(elderIncident,2,0,'test');
 assert.ok(safe.some(v=>v.cash<=-120&&v.visual==='elderClaim'&&!v.violation));assert.ok(safe.some(v=>v.seconds===0&&v.loss===0));
 assert.ok(risk.some(v=>v.visual==='elderRun'&&v.cash===0&&v.violation));assert.ok(risk.every(v=>v.violation&&v.cash<=0&&v.seconds>=5));assert.ok(sum(risk,'cash')<sum(safe,'cash'));assert.ok(sum(risk,'loss')>sum(safe,'loss'));
});
test('same granny option can truly pay different amounts or cost zero; receipt canonicalizes amounts and deducts simulated cash exactly once',()=>{
 const db=new Ledger(':memory:');
 try{
  let found=false;
  for(let i=0;i<1000&&!found;i++){
   // Keep real backend account/assignment IDs and choose a legitimately authored unlucky branch.
   const a=db.create();let first=C.pick(a.state);
   db.dispatch(a.token,{opId:'accept-first-'+i,action:'accept',assignmentId:first.assignmentId});db.settle(a.token,{id:first.assignmentId,assignmentId:first.assignmentId,orderId:first.order.id,quality:100,distance:first.order.distance,violations:0,complete:true});
   const p=C.pick(db.snapshot(a.token).state);const gateSeed=p.assignmentId+'|'+p.order.id+'|'+p.index+'|'+p.plotSeed+'|street-elder-0';
   const v=plotIncidentResult(elderIncident,0,0,gateSeed);
   if(v.cash>=-100)continue;
   db.dispatch(a.token,{opId:'accept-plot-'+i,action:'accept',assignmentId:p.assignmentId});
   const id='street-elder-0:'+v.id;
   const result=db.settle(a.token,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,quality:95,distance:p.order.distance,violations:0,complete:true,timingVersion:5,rideSeconds:30,roadEvents:[{id,kind:'elder',cash:999,seconds:0,text:'伪造'}]}).result;
   assert.equal(result.eventCompensation,-v.cash);assert.equal(result.roadEvents[0].cash,v.cash);assert.ok(result.income<0);assert.equal(result.income,result.gross-result.penalty);assert.ok(result.penalty>=-v.cash);
   assert.ok(db.settle(a.token,{id:p.assignmentId}).duplicate);found=true;
  }
  assert.ok(found,'unlucky outcomes must be reachable');
 }finally{db.close()}
 const amounts=new Set(),seen=new Set();for(let i=0;i<2000;i++){
  const key='granny-'+i,slot='street-elder-0',v=plotIncidentResult(elderIncident,0,0,key+'|'+slot),id=slot+':'+v.id;
  amounts.add(v.cash);seen.add(v.seconds);
  assert.equal(validateRoadEvents([{id,cash:10000}],0,key)[0].cash,v.cash);
 }
 assert.ok(amounts.size>=7&&seen.size>=5);assert.ok(amounts.has(0));assert.ok([...amounts].some(v=>v<=-120));
});
