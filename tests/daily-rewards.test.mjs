import {test} from 'node:test';import assert from 'node:assert/strict';
import C from '../assets/scripts/RiderCore.ts';
import {climateFor} from '../assets/scripts/RiderClimate.ts';
import {Ledger} from '../server/ledger.mjs';
const time=Date.UTC(2026,11,28,5),day=C.dayKey(time);
const expected=new Map(C.DAILY_DELIVERY_REWARDS.map(m=>[m.orders,m.bonus]));
function accept(s,at=time,mode='normal'){
 let p=C.pick(s,at);assert.ok(C.accept(s,p.assignmentId,at,mode).ok);return C.pick(s,at);
}
function payload(p,patch={}){
 return {id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,quality:100,distance:p.order.distance,complete:true,good:true,violations:0,...patch};
}
function legacy(s,count,date=day){
 for(let i=0;i<count;i++)s.ledger.push({id:'legacy-'+date+'-'+i,day:date,at:time,quality:100,complete:true,income:20,penalty:0,xp:15,distance:400});
}
test('each daily milestone credits exactly once, automatically, and weather subsidy uses canonical assignment not payload',()=>{
 const s=C.empty();let previousIncome=0,bonus=0,weather=0;
 for(let n=1;n<=31;n++){
  const p=accept(s),w=climateFor(p),g=C.GEAR[C.gearFor(s.xp)],before=s.xp;
  const input=payload(p,{weather:'storm',weatherBonus:999,dailyRewardBonus:999,dailyRewards:[{orders:5,bonus:999}]});
  const r=C.settle(s,input,time);
  assert.equal(r.weather,w.weather);assert.equal(r.weatherBonus,w.weatherBonus);
  assert.equal(r.dailyRewardBonus,expected.get(n)||0);
  assert.deepEqual(r.dailyRewards,expected.has(n)?[{orders:n,bonus:expected.get(n)}]:[]);
  assert.equal(r.gross,Math.round(p.order.fare*g.bonus+7)+r.ratingBonus+r.weatherBonus+r.dailyRewardBonus);
  assert.equal(r.income,r.gross-r.penalty);assert.equal(s.xp,before+r.xp);
  bonus+=r.dailyRewardBonus;weather+=r.weatherBonus;previousIncome+=r.income;
  assert.deepEqual(C.settle(s,input,time+1),r);assert.equal(s.ledger.length,n);
 }
 assert.equal(bonus,132);const state=C.restore(JSON.stringify(s));
 assert.equal(C.stats(state,day).orders,31);assert.equal(C.stats(state,day).weatherBonus,weather);assert.equal(C.stats(state).dailyRewardBonus,132);assert.equal(C.stats(state).income,previousIncome);
 const progress=C.dailyRewardProgress(state,day);assert.equal(progress.earned,132);assert.equal(progress.next,null);assert.ok(progress.milestones.every(v=>v.paid));
});
test('old records count toward next threshold but cannot retroactively earn rewards, failure receives no weather or milestone payout',()=>{
 const s=C.empty();legacy(s,5);s.nextOrder=2;
 const old=C.stats(s).income;assert.equal(C.dailyRewardProgress(s,day).earned,0);assert.equal(C.dailyRewardProgress(s,day).next.orders,10);
 const p=accept(s);assert.equal(climateFor(p).weather,'rain');
 const failed=C.settle(s,payload(p,{complete:false,quality:0,distance:100,weatherBonus:999,dailyRewardBonus:999}),time);
 assert.equal(failed.weatherBonus,0);assert.equal(failed.dailyRewardBonus,0);assert.equal(C.dailyRewardProgress(s,day).orders,5);
 const paid=[];
 for(let i=0;i<5;i++){const current=accept(s),r=C.settle(s,payload(current),time);paid.push(r.dailyRewardBonus);}
 assert.deepEqual(paid,[0,0,0,0,15]);assert.equal(C.stats(s).income,old+s.ledger.slice(5).reduce((n,r)=>n+r.income,0));
 const prog=C.dailyRewardProgress(s,day);assert.deepEqual(prog.milestones.slice(0,2).map(m=>[m.orders,m.reached,m.paid]),[[5,true,false],[10,true,true]]);
});
test('full pair counts two and partial counts one, with no award or income before final settlement',()=>{
 for(const complete of [false,true]){
  const s=C.empty();s.xp=C.GEAR[2].xp;s.nextOrder=3;legacy(s,complete?3:4);
  const p=accept(s,time,'pair'),before=C.stats(s).orders;
  assert.equal(climateFor(p).weather,'storm');
  const hand=C.confirmHandoff(s,p.assignmentId,payload(p,{distance:p.firstStop,rideSeconds:C.timingFor(p.order,p.index).coast*.6}),time);
  assert.ok(hand.ok);assert.equal(C.stats(s).orders,before);assert.equal(C.stats(s).dailyRewardBonus,0);assert.equal(C.stats(s).weatherBonus,0);
  const resumed=C.restore(JSON.stringify(s));
  const info=C.pick(resumed,time),input=payload(info,{complete,distance:complete?info.order.distance:info.firstStop,quality:complete?100:0,weatherBonus:999,deliveredCount:999});
  const result=C.settle(resumed,input,time);
  assert.equal(result.deliveredCount,complete?2:1);assert.equal(result.weatherBonus,complete?12:6);
  assert.equal(result.dailyRewardBonus,8);assert.equal(C.dailyRewardProgress(resumed,day).orders,5);
  assert.equal(C.settle(resumed,input,time).dailyRewardBonus,8);
 }
});
test('SQLite ignores forged weather and thresholds, uses server business-day boundary, and retries cannot double-pay',()=>{
 let now=Date.UTC(2026,11,28,20,59,59,999);
 const db=new Ledger(':memory:',()=>now),a=db.create();
 function next(){
  let s=db.snapshot(a.token).state,p=C.pick(s,now);assert.ok(db.dispatch(a.token,{opId:'take-'+p.assignmentId,action:'accept',assignmentId:p.assignmentId}).result.ok);
  p=C.pick(db.snapshot(a.token).state,now);const input=payload(p,{weather:'storm',weatherBonus:999,dailyRewardBonus:999,dailyRewards:[{orders:5,bonus:999}],day:'evil',at:0});
  const r=db.settle(a.token,input).result;assert.equal(r.weatherBonus,climateFor(p).weatherBonus);assert.equal(r.day,C.dayKey(now));
  assert.equal(db.settle(a.token,input).duplicate,true);return r;
 }
 try{
  for(let i=0;i<4;i++)assert.equal(next().dailyRewardBonus,0);
  const before=next(),beforeDay=before.day;assert.equal(before.dailyRewardBonus,8);
  const snap=db.snapshot(a.token);assert.equal(snap.today.orders,5);assert.equal(snap.today.dailyRewardBonus,8);
  now+=1;assert.notEqual(C.dayKey(now),beforeDay);assert.equal(db.snapshot(a.token).today.orders,0);
  for(let i=0;i<4;i++)assert.equal(next().dailyRewardBonus,0);
  assert.equal(next().dailyRewardBonus,8);
  const final=db.snapshot(a.token);assert.equal(final.today.orders,5);assert.equal(final.today.dailyRewardBonus,8);assert.equal(final.total.orders,10);assert.equal(final.total.dailyRewardBonus,16);assert.equal(final.total.income,final.state.ledger.reduce((n,r)=>n+r.income,0));
  assert.equal(C.stats(final.state,beforeDay).dailyRewardBonus,8);
 }finally{db.close()}
});
