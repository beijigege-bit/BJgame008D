import {test} from 'node:test';
import assert from 'node:assert/strict';
import C from '../assets/scripts/RiderCore.ts';
import {Ledger} from '../server/ledger.mjs';
const t=Date.UTC(2026,11,26,20,59,59),nextDay=t+1000;
function state(xp=0){const s=C.empty();s.xp=xp;s.nextOrder=s.dispatch.cursor=3;C.pick(s,t);return s}
function refreshFree(s,now=t){while(C.refreshInfo(s,now).remaining){const p=C.pick(s,now);assert.equal(C.refresh(s,p.assignmentId,now).ok,true)}}
test('refresh allowance scales with rider level, does not alter first-three progression or refusal quota',()=>{
 const beginner=C.empty(),first=C.pick(beginner,t);assert.equal(C.refresh(beginner,first.assignmentId,t).ok,false);
 for(const [xp,limit] of [[0,1],[65,2],[175,3],[360,4]]){
  const s=state(xp),old=C.pick(s,t),refused=C.refusalInfo(s,t).remaining;
  assert.equal(C.refreshInfo(s,t).limit,limit);
  const r=C.refresh(s,old.assignmentId,t);assert.ok(r.ok);assert.equal(r.source,'free');assert.equal(r.remaining,limit-1);
  assert.notEqual(r.assignmentId,old.assignmentId);const current=C.pick(s,t);
  assert.notEqual(current.order.id,old.order.id);assert.equal(current.event.id,old.event.id);assert.equal(current.index,old.index);
  assert.equal(s.nextOrder,3);assert.equal(s.xp,xp);assert.equal(s.ledger.length,0);assert.equal(C.refusalInfo(s,t).remaining,refused);
  assert.equal(C.refresh(s,old.assignmentId,t).ok,false);assert.equal(C.refreshInfo(s,t).remaining,limit-1);
  refreshFree(s);assert.equal(C.refresh(s,C.pick(s,t).assignmentId,t).ok,false);
  const restored=C.restore(JSON.stringify(s));assert.equal(C.refreshInfo(restored,t).remaining,0);
  assert.equal(C.refreshInfo(restored,nextDay).remaining,limit);assert.equal(C.pick(restored,nextDay).assignmentId,C.pick(s,t).assignmentId);
 }
});
test('accepted order cannot refresh; quota is not consumed and matches configured order filters',()=>{
 const s=state(360),p=C.pick(s,t);assert.ok(C.setPreferences(s,{distance:'near',food:'liquid',reward:'high'}).ok);
 assert.ok(C.refresh(s,p.assignmentId,t).ok);const q=C.pick(s,t);assert.ok(q.order.distance<=460&&q.order.fragility>=1&&q.order.fare>=18);
 assert.ok(C.accept(s,q.assignmentId,t).ok);const n=C.refreshInfo(s,t).remaining;assert.equal(C.refresh(s,q.assignmentId,t).ok,false);
 assert.equal(C.refreshInfo(s,t).remaining,n);assert.equal(C.pick(s,t).assignmentId,q.assignmentId);
});
test('old save without refresh fields migrates cleanly, no lifetime order or refusal changes',()=>{
 const s=state(175);delete s.dispatch.refreshes;delete s.dispatch.adRefreshRewards;delete s.dispatch.adRefreshTicket;
 const r=C.restore(JSON.stringify(s));assert.equal(C.refreshInfo(r,t).remaining,3);assert.equal(C.refreshInfo(r,t).adRemaining,3);
 assert.deepEqual(r.dispatch.refreshes,[]);assert.deepEqual(r.dispatch.adRefreshRewards,[]);
});
test('ad permit requires free exhaustion; cancellation, wrong/expired/replayed tickets never spend an extra refresh',()=>{
 const s=state(65),first=C.pick(s,t);assert.equal(C.beginRefreshAd(s,first.assignmentId,'blocked',t).ok,false);
 refreshFree(s);let p=C.pick(s,t);assert.ok(C.beginRefreshAd(s,p.assignmentId,'ticket-cancel',t).ok);
 assert.equal(C.completeRefreshAd(s,'wrong',t).ok,false);C.cancelRefreshAd(s,'ticket-cancel');
 assert.equal(C.completeRefreshAd(s,'ticket-cancel',t).ok,false);assert.equal(C.refreshInfo(s,t).adRemaining,3);assert.equal(C.pick(s,t).assignmentId,p.assignmentId);
 assert.ok(C.beginRefreshAd(s,p.assignmentId,'expired',t).ok);assert.equal(C.completeRefreshAd(s,'expired',t+3600001).ok,false);
 C.cancelRefreshAd(s,'expired');
 for(let i=0;i<3;i++){p=C.pick(s,t);const ticket='signed-by-backend-'+i;assert.ok(C.beginRefreshAd(s,p.assignmentId,ticket,t).ok);
  const r=C.completeRefreshAd(s,ticket,t);assert.ok(r.ok&&r.refreshed);assert.equal(r.adRemaining,2-i);
  const after=C.pick(s,t);assert.notEqual(after.assignmentId,p.assignmentId);
  assert.ok(C.completeRefreshAd(s,ticket,t).duplicate);assert.equal(C.pick(s,t).assignmentId,after.assignmentId);
 }
 assert.equal(C.beginRefreshAd(s,C.pick(s,t).assignmentId,'no-more',t).ok,false);
 assert.equal(C.refreshInfo(s,nextDay).adRemaining,3);assert.equal(C.restore(JSON.stringify(s)).dispatch.adRefreshRewards.length,3);
});
test('completed ad preserves reward if another device already accepted; deferred credit cannot reroll accepted assignment',()=>{
 const s=state(360);refreshFree(s);const p=C.pick(s,t);assert.ok(C.beginRefreshAd(s,p.assignmentId,'carry',t).ok);
 assert.ok(C.accept(s,p.assignmentId,t).ok);let r=C.completeRefreshAd(s,'carry',t);assert.ok(r.ok&&!r.refreshed);assert.equal(r.credits,1);
 assert.equal(C.pick(s,t).assignmentId,p.assignmentId);assert.equal(C.refresh(s,p.assignmentId,t).ok,false);
 C.settle(s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,complete:true,quality:100,good:true,distance:p.order.distance,violations:0},t);
 const q=C.pick(s,t);r=C.refresh(s,q.assignmentId,t);assert.ok(r.ok);assert.equal(r.source,'ad');assert.equal(r.credits,0);
});
test('server owns quota and 05:00; same operation and ticket cannot reroll twice; ad requires configured server',()=>{
 let now=t;
 const l=new Ledger(':memory:',()=>now,{adRefreshEnabled:true}),a=l.create(),other=l.create();
 const op=(action,payload,id)=>l.dispatch(a.token,{opId:id,action,...payload});
 function assigned(){return C.pick(l.snapshot(a.token).state,now)}
 for(let i=0;i<3;i++){
  const p=assigned();assert.ok(op('accept',{assignmentId:p.assignmentId},'accept-tutorial-'+i).result.ok);
  l.settle(a.token,{id:p.assignmentId,orderId:p.order.id,assignmentId:p.assignmentId,eventId:p.event.id,complete:true,quality:100,good:true,distance:p.order.distance,violations:0});
 }
 let before=assigned(),free=op('refresh',{assignmentId:before.assignmentId},'refresh-first');
 assert.ok(free.result.ok);assert.ok(op('refresh',{assignmentId:before.assignmentId},'refresh-first').duplicate);assert.equal(assigned().assignmentId,free.result.assignmentId);
 assert.equal(op('refresh',{assignmentId:before.assignmentId},'refresh-stale').result.ok,false);
 while(C.refreshInfo(l.snapshot(a.token).state,now).remaining){assert.ok(op('refresh',{assignmentId:assigned().assignmentId},'refresh-' + assigned().assignmentId).result.ok)}
 const p=assigned(),permit=op('refresh-ad-begin',{assignmentId:p.assignmentId},'ad-begin');
 assert.ok(permit.result.ok);assert.equal(l.dispatch(other.token,{opId:'other-player-claim',action:'refresh-ad-complete',ticket:permit.result.ticket}).result.ok,false);
 assert.ok(op('refresh-ad-complete',{ticket:permit.result.ticket},'ad-claim').result.refreshed);
 const after=assigned();assert.notEqual(after.assignmentId,p.assignmentId);assert.ok(op('refresh-ad-complete',{ticket:permit.result.ticket},'ad-claim-second-op').result.duplicate);assert.equal(assigned().assignmentId,after.assignmentId);
 assert.equal(C.refreshInfo(l.snapshot(a.token).state,now).adRemaining,2);
 now=nextDay;assert.equal(C.refreshInfo(l.snapshot(a.token).state,now).adRemaining,3);assert.equal(C.refreshInfo(l.snapshot(a.token).state,now).remaining,C.refreshInfo(l.snapshot(a.token).state,now).limit);
 l.close();
 const disabled=new Ledger(':memory:',()=>now),b=disabled.create();
 assert.equal(disabled.snapshot(b.token).adRefreshEnabled,false);assert.equal(disabled.dispatch(b.token,{opId:'ad-disabled-1',action:'refresh-ad-begin',assignmentId:C.pick(b.state,now).assignmentId}).result.ok,false);disabled.close();
});
