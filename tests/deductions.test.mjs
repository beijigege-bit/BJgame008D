import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {Ledger}=await import('../server/ledger.mjs');
const {policeRoadResult}=await import('../assets/scripts/RoadIncidents.ts');
const sum=lines=>lines.reduce((n,v)=>n+v.amount,0);
test('all gear levels, quality thresholds, capped violation counts, failed orders and overtime reproduce the exact rebalanced deduction total',()=>{
 const road=[policeRoadResult(),{id:'box:42',kind:'box',cash:-37,violation:false,plotTitle:'纸箱坏了'},{id:'duck:2',kind:'duck',cash:10,violation:false}];
 for(const g of C.GEAR)for(const quality of [0,1,20,40,59,60,61,79,80,81,99,100])for(let violations=0;violations<=8;violations++)for(const complete of [false,true])for(const lateSeconds of [0,1,3,4,17]){
  const lines=C.deductionBreakdown({quality,violations,complete,lateSeconds,risk:g.risk,eventTitle:'手搓导航',outcome:{cash:-17,violation:true},roadEvents:road,rideViolations:{motorLane:6,motorCollision:5}});
  const expected=Math.round((Math.ceil((100-quality)/20)+Math.min(5,violations)*5+(complete?0:3))*g.risk)+(lateSeconds?Math.round((2+Math.ceil(lateSeconds/4))*g.risk):0)+17+12+37;
  assert.equal(sum(lines),expected);assert.ok(lines.every(v=>Number.isInteger(v.amount)&&v.amount>0));assert.equal(new Set(lines.map(v=>v.id)).size,lines.length);
 }
});
test('server recomputes deductions from canonical road IDs, ignores forged money/detail rows, and persists exact history once',()=>{
 const db=new Ledger(':memory:'),a=db.create(),p=C.pick(a.state);
 try{
  db.dispatch(a.token,{opId:'deductions-accept',action:'accept',assignmentId:p.assignmentId});
  const rec=db.settle(a.token,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,quality:60,distance:p.order.distance,violations:3,rideViolations:{motorLane:1,motorCollision:1},complete:true,timingVersion:5,rideSeconds:C.timingFor(p.order,p.index).deadline+4,roadEvents:[{id:'motor-police-0:checked',cash:999,kind:'duck',violation:false,plotTitle:'伪造'}],deductions:[{id:'fake',amount:-99999}],penalty:0}).result;
  assert.equal(rec.penalty,2+3*5+3+12);assert.equal(sum(rec.deductions),rec.penalty);assert.equal(rec.income,rec.gross-rec.penalty);
  for(const id of ['damage','violation:motorLane','violation:motorCollision','cash:motor-police-0:checked','violation:motor-police-0:checked','late'])assert.ok(rec.deductions.some(v=>v.id===id),id);
  assert.equal(rec.deductions.find(v=>v.id==='cash:motor-police-0:checked').amount,12);
  assert.deepEqual(db.snapshot(a.token).state.ledger[0].deductions,rec.deductions);
  assert.deepEqual(db.settle(a.token,{id:p.assignmentId}).result.deductions,rec.deductions);
 }finally{db.close()}
});
test('legacy receipts only itemize preserved facts, keep unknown remainder and support reload',()=>{
 const old={penalty:78,eventCompensation:43,eventTitle:'手搓导航',eventCash:-13,latePenalty:6,lateSeconds:3,roadEvents:[{id:'motor-police-0:checked',kind:'police',cash:-20}]};
 const lines=C.receiptDeductions(old);assert.equal(sum(lines),78);assert.equal(lines.find(v=>v.id==='legacy').amount,29);assert.equal(lines.find(v=>v.id==='cash:legacy').amount,10);
 assert.deepEqual(C.receiptDeductions({penalty:0}),[]);
 const s=C.empty();s.ledger.push(old);assert.deepEqual(C.receiptDeductions(C.restore(JSON.stringify(s)).ledger[0]),lines);
});
test('live estimate and checkpoint classify ride violations without additional charges on save and resume',()=>{
 const s=C.empty();s.xp=175;s.nextOrder=4;s.dispatch.cursor=4;
 const p=C.pick(s);assert.ok(C.accept(s,p.assignmentId,Date.now(),'pair').ok);const accepted=C.pick(s);
 const run=new RideRun(accepted,s.xp);run.distance=run.firstStop;run.quality=77;run.violations=1;run.rideViolations.motorLane=1;run.rideSeconds=20;run.time=run.timing.deadline-20;run.applyRoadOutcome(policeRoadResult());run.eventStarted=run.eventDone=true;
 assert.ok(run.deductionPreview.some(v=>v.id==='cash:motor-police-0:checked'));assert.ok(run.deductionPreview.some(v=>v.id==='violation:motorLane'));
 const a=C.confirmHandoff(s,accepted.assignmentId,run.result(false));assert.ok(a.ok);
 const reload=C.restore(JSON.stringify(s)),resumed=new RideRun(C.pick(reload),reload.xp);assert.equal(resumed.rideViolations.motorLane,1);
 assert.equal(sum(run.deductionPreview),sum(resumed.deductionPreview));
 resumed.distance=resumed.order.distance;resumed.rideSeconds=resumed.timing.deadline+4;resumed.time=-4;
 const rec=C.settle(reload,resumed.result(true));assert.equal(rec.penalty,sum(resumed.deductionPreview));assert.equal(rec.deductions.filter(v=>v.id==='cash:motor-police-0:checked').length,1);
});
