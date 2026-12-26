import {test} from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {Ledger} from '../server/ledger.mjs';
import C from '../assets/scripts/RiderCore.ts';
const t=Date.UTC(2026,11,26,20,59,59),after=t+1000;
function finish(s,p,at=t){assert.ok(C.accept(s,p.assignmentId,at).ok);return C.settle(s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,complete:true,good:true,quality:100,distance:p.order.distance,violations:0},at)}
test('new rider has no refusal or filters, receives one durable system order and cannot choose or settle another',()=>{
 let s=C.empty();let p=C.pick(s,t);assert.equal(p.order.id,'O01');assert.equal(p.event.id,'E01');assert.equal(C.refusalInfo(s,t).limit,0);assert.equal(C.refuse(s,p.assignmentId,t).ok,false);assert.equal(C.setPreferences(s,{distance:'near'}).ok,false);
 assert.equal(C.pick(C.restore(JSON.stringify(s)),after).assignmentId,p.assignmentId);assert.throws(()=>C.settle(s,{id:'wrong-order',assignmentId:p.assignmentId,orderId:'O02',quality:100,distance:420,good:true,complete:true}),/wrong dispatched/);
 assert.throws(()=>C.settle(s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,quality:100,complete:true}),/not accepted/);
 assert.ok(C.accept(s,p.assignmentId,t).ok);let res=C.restore(JSON.stringify(s));assert.ok(C.pick(res,after).accepted);assert.equal(C.refuse(res,p.assignmentId,after).ok,false);assert.equal(finish(res,p).complete,true);assert.equal(C.pick(res,t).event.id,'E02');
});
test('distance unlock applies to next assignment only; one rejection consumes count not XP and never rerolls on reload',()=>{
 let s=C.empty();s.xp=65;let p=C.pick(s,t);assert.ok(C.setPreferences(s,{distance:'far'}).ok);assert.equal(C.setPreferences(s,{distance:'far',food:'liquid'}).ok,false);assert.equal(C.pick(s,t).assignmentId,p.assignmentId);
 const xp=s.xp;assert.equal(C.refuse(s,p.assignmentId,t).remaining,0);let q=C.pick(s,t);assert.notEqual(q.order.id,p.order.id);assert.ok(q.order.distance>460);assert.equal(q.event.id,p.event.id,'reject not a shortcut to reroll the event sequence');assert.equal(s.xp,xp);assert.equal(s.ledger.length,0);
 assert.equal(C.refuse(s,q.assignmentId,t).ok,false);let restored=C.restore(JSON.stringify(s));assert.equal(C.pick(restored,t).assignmentId,q.assignmentId);assert.equal(C.refusalInfo(restored,t).remaining,0);
 assert.equal(C.refusalInfo(restored,after).remaining,1);assert.equal(C.pick(restored,after).assignmentId,q.assignmentId);assert.equal(C.stats(restored,C.dayKey(t)).refused,1);assert.equal(C.stats(restored,C.dayKey(after)).refused,0);assert.equal(C.stats(restored).refused,1);
});
test('progressive additional conditions and rejection caps, correct filtering and rejection ledger',()=>{
 for(let [xp,cap] of [[0,0],[65,1],[175,2],[360,3]]){let s=C.empty();s.xp=xp;assert.equal(C.refusalInfo(s,t).limit,cap)}
 let s=C.empty();s.xp=360;let p=C.pick(s,t);assert.ok(C.setPreferences(s,{distance:'near',food:'liquid',reward:'high'}).ok);let r=C.refuse(s,p.assignmentId,t);assert.ok(r.ok);let q=C.pick(s,t);assert.ok(q.order.distance<=460&&q.order.fragility>=1&&q.order.fare>=18);assert.ok(C.refuse(s,q.assignmentId,t).ok);let d=C.pick(s,t);assert.ok(C.refuse(s,d.assignmentId,t).ok);assert.equal(C.refusalInfo(s,t).remaining,0);assert.equal(C.refuse(s,C.pick(s,t).assignmentId,t).ok,false)
});
test('accepted assignment and settings persist through return to lobby; rejecting a stale ID cannot consume a new one',()=>{let s=C.empty();s.xp=175;let p=C.pick(s,t);assert.ok(C.refuse(s,p.assignmentId,t).ok);let q=C.pick(s,t);assert.notEqual(q.assignmentId,p.assignmentId);assert.equal(C.refuse(s,p.assignmentId,t).ok,false);assert.equal(C.refusalInfo(s,t).remaining,1);assert.ok(C.accept(s,q.assignmentId,t).ok);assert.ok(C.setPreferences(s,{distance:'far',food:'stable'}).ok);let r=C.restore(JSON.stringify(s));assert.equal(C.pick(r,t).assignmentId,q.assignmentId);assert.ok(C.pick(r,t).accepted);assert.equal(C.refuse(r,q.assignmentId,t).ok,false);finish(r,q,t);let next=C.pick(r,t);assert.notEqual(next.assignmentId,q.assignmentId);assert.ok(next.order.distance>460&&next.order.fragility<1)});
test('server validates new rider refusal, authenticates, idempotently accepts/rejects, owns 05:00 reset',()=>{let now=t,l=new Ledger(':memory:',()=>now);let a=l.create(),p=C.pick(a.state,now);let b=l.dispatch(a.token,{opId:'op-never-reject',action:'reject',assignmentId:p.assignmentId});assert.equal(b.result.ok,false);assert.equal(l.dispatch(a.token,{opId:'op-never-reject',action:'reject',assignmentId:p.assignmentId}).duplicate,true);
 assert.equal(l.dispatch(a.token,{opId:'op-bad-pref',action:'preferences',preferences:{distance:'near'}}).result.ok,false);
 assert.ok(l.dispatch(a.token,{opId:'op-accept-1',action:'accept',assignmentId:p.assignmentId}).result.ok);
 for(let n=0;n<3;n++){
  if(n>0)p=C.pick(l.snapshot(a.token).state,now);
  l.dispatch(a.token,{opId:'op-accept-'+n+'-extra',action:'accept',assignmentId:p.assignmentId});
  l.settle(a.token,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,complete:true,good:true,quality:100,distance:p.order.distance,violations:0});
 }
 let snap=l.snapshot(a.token);assert.ok(snap.state.xp>=65);p=C.pick(snap.state,now);
 let r=l.dispatch(a.token,{opId:'op-reject-real',action:'reject',assignmentId:p.assignmentId});assert.equal(r.result.ok,true);assert.equal(r.result.remaining,0);
 assert.ok(l.dispatch(a.token,{opId:'op-reject-real',action:'reject',assignmentId:p.assignmentId}).duplicate);assert.equal(l.snapshot(a.token).today.refused,1);
 now=after;assert.equal(l.snapshot(a.token).today.refused,0);assert.equal(l.snapshot(a.token).total.refused,1);let q=C.pick(l.snapshot(a.token).state,now);assert.notEqual(p.assignmentId,q.assignmentId);assert.ok(l.dispatch(a.token,{opId:'op-next-day-reject',action:'reject',assignmentId:q.assignmentId}).result.ok);
 assert.throws(()=>l.dispatch('invalid',{opId:'op-invalid',action:'accept'}),/unauthorized/);l.close();
});
