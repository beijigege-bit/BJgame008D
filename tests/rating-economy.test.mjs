import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {Ledger}=await import('../server/ledger.mjs');
const {plotIncidentResults,elderIncident}=await import('../assets/scripts/RoadIncidents.ts');
const now=Date.UTC(2026,11,28,5);
function mainResult(s,p,safe=true){
 const a=p.event.kind==='choice'?(safe?p.event.correct:(p.event.correct+1)%p.event.options.length):(safe?0:1);
 return C.plotOutcome(p.event,a,C.gearFor(s.xp),p.assignmentId+'|'+p.order.id+'|'+p.index+(p.plotSeed?'|'+p.plotSeed:''));
}
function receiptInput(s,p,changes={}){
 const t=C.timingFor(p.order,p.index,C.gearFor(s.xp));
 return {id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,eventResultId:mainResult(s,p).id,distance:p.order.distance,quality:98,complete:true,violations:0,timingVersion:5,rideSeconds:t.deadline-1,...changes};
}
function fixture(mode='normal',gear=0){
 const s=C.empty();s.xp=C.GEAR[gear].xp;s.nextOrder=3;
 let p=C.pick(s,now);assert.ok((mode==='long'?C.acceptLong(s,p.assignmentId,now):C.accept(s,p.assignmentId,now,mode)).ok);
 return {s,p:C.pick(s,now)};
}
test('5-star subsidy is server-owned, additive to actual income, based on full delivery, safe verified event, time and quality',()=>{
 for(const [mode,gear] of [['normal',0],['urgent',1],['pair',2],['long',3]]){
  const {s,p}=fixture(mode,gear);const input=receiptInput(s,p);
  if(mode==='pair')assert.ok(C.confirmHandoff(s,p.assignmentId,{...input,distance:p.firstStop,quality:97,rideSeconds:30},now).ok);
  const r=C.settle(s,{...input,rating:1,ratingBonus:999,experienceIds:[]},now);
  assert.equal(r.rating,5,mode);assert.equal(r.ratingBonus,mode==='pair'?6:3);
  assert.equal(r.income,r.gross-r.penalty);assert.equal(r.xp,r.xpBase);
  assert.equal(C.stats(s,C.dayKey(now)).ratingBonus,r.ratingBonus);assert.equal(C.stats(s).fiveStar,1);
  assert.equal(C.settle(s,input,now).ratingBonus,r.ratingBonus);assert.equal(s.ledger.length,1);
 }
});
test('missing evidence, unsafe main event, lateness, poor items, too-short timing and partial pair cannot claim five-star subsidy',()=>{
 for(const [changes,expected] of [
  [{quality:94},4],[{quality:84},3],[{quality:59},2],[{violations:1},3],[{violations:2},2],[{violations:4},1],
  [{rideSeconds:0},4],[{timingVersion:undefined},4],[{eventResultId:undefined},4],[{complete:false},1]
 ]){
  const {s,p}=fixture();const r=C.settle(s,receiptInput(s,p,changes),now);
  assert.equal(r.rating,expected,JSON.stringify(changes));assert.equal(r.ratingBonus,0);
 }
 {
  const {s,p}=fixture();const r=C.settle(s,receiptInput(s,p,{eventResultId:mainResult(s,p,false).id}),now);
  assert.ok(r.rating<5);assert.equal(r.ratingBonus,0);
 }
 {
  const {s,p}=fixture('pair',2),input=receiptInput(s,p);
  assert.ok(C.confirmHandoff(s,p.assignmentId,{...input,distance:p.firstStop,quality:90,rideSeconds:30},now).ok);
  const r=C.settle(s,input,now);assert.equal(r.rating,4);assert.equal(r.ratingBonus,0);
 }
 {
  const {s,p}=fixture(),t=C.timingFor(p.order,p.index);const r=C.settle(s,receiptInput(s,p,{rideSeconds:t.deadline+2}),now);assert.equal(r.rating,4);assert.equal(r.ratingBonus,0);
 }
});
test('SQLite ignores forged rating and bonus and floors claimed violations from a canonical police record',()=>{
 const db=new Ledger(':memory:',()=>now),a=db.create(),p=C.pick(a.state,now);
 try{
  assert.ok(db.dispatch(a.token,{opId:'rating-accept',action:'accept',assignmentId:p.assignmentId}).result.ok);
  const r=db.settle(a.token,receiptInput(a.state,p,{rating:5,ratingBonus:999,roadEvents:[{id:'motor-police-0:checked',kind:'police',violation:false,cash:999}],violations:0})).result;
  assert.equal(r.violations,1);assert.equal(r.rating,3);assert.equal(r.ratingBonus,0);assert.equal(r.deductions.find(x=>x.id==='cash:motor-police-0:checked').amount,12);
  const snap=db.snapshot(a.token);assert.equal(snap.state.ledger[0].rating,3);assert.equal(snap.total.fiveStar,0);assert.equal(snap.total.income,r.income);
 }finally{db.close()}
});
test('old receipts are not retroactively granted ratings or credited subsidies',()=>{
 const s=C.empty();s.ledger.push({id:'old',quality:100,complete:true,income:20,penalty:1,xp:15,distance:400,day:C.dayKey(now)});
 assert.equal(C.stats(s).rated,0);assert.equal(C.stats(s).ratingBonus,0);
 assert.equal(C.restore(JSON.stringify(s)).ledger[0].rating,undefined);
});
test('safe unlucky claims are modest, high-risk losses remain material and gear scaling is bounded',()=>{
 const safe=plotIncidentResults(elderIncident,0,3,'rating-test').filter(v=>v.cash<0),risk=plotIncidentResults(elderIncident,2,3,'rating-test').filter(v=>v.cash<0);
 assert.ok(safe.length&&risk.length);assert.ok(Math.min(...safe.map(v=>v.cash))>=-41);assert.ok(Math.min(...risk.map(v=>v.cash))<=-50);
 const sum=({quality,violations,lateSeconds,risk,complete})=>C.deductionBreakdown({quality,violations,lateSeconds,risk,complete}).reduce((a,v)=>a+v.amount,0);
 assert.equal(sum({quality:80,violations:1,lateSeconds:4,complete:true,risk:C.GEAR[0].risk}),9);
 assert.equal(sum({quality:80,violations:1,lateSeconds:4,complete:true,risk:C.GEAR[3].risk}),12);
 assert.equal(C.GEAR[3].risk,1.35);
});
