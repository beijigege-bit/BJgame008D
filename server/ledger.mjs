import {DatabaseSync} from 'node:sqlite';import {randomUUID,randomBytes,createHash} from 'node:crypto';import {createRequire} from 'node:module';
import C from '../assets/scripts/RiderCore.ts';
import {beginOrderAd,cancelOrderAd,completeOrderAd} from '../assets/scripts/RiderOrderAds.ts';
import {validateRoadEvents} from '../assets/scripts/RoadIncidents.ts';const hash=v=>createHash('sha256').update(v).digest('hex');
export class Ledger {
 constructor(path=':memory:',clock=Date.now,{adRefreshEnabled=false,orderAdsEnabled=false}={}){this.adRefreshEnabled=adRefreshEnabled;this.orderAdsEnabled=orderAdsEnabled;this.db=new DatabaseSync(path);this.clock=clock;this.db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, tokenHash TEXT UNIQUE NOT NULL, state TEXT NOT NULL); CREATE TABLE IF NOT EXISTS orders (player TEXT NOT NULL, id TEXT NOT NULL, day TEXT NOT NULL, result TEXT NOT NULL, PRIMARY KEY(player,id)); CREATE INDEX IF NOT EXISTS idx_orders_day ON orders(player,day); CREATE TABLE IF NOT EXISTS dispatch_ops (player TEXT NOT NULL, id TEXT NOT NULL, result TEXT NOT NULL, PRIMARY KEY(player,id));')}
 create(){const id=randomUUID(),token=randomBytes(32).toString('hex'),s=C.empty();s.player=id;C.pick(s,this.clock());this.db.prepare('INSERT INTO accounts VALUES (?,?,?)').run(id,hash(token),JSON.stringify(s));return {id,token,state:s}}
 auth(token){if(typeof token!=='string'||token.length!==64)return null;return this.db.prepare('SELECT id,state FROM accounts WHERE tokenHash=?').get(hash(token))||null}
 snapshot(token){let a=this.auth(token);if(!a)throw Error('unauthorized');let s=C.restore(a.state),day=C.dayKey(this.clock());C.pick(s,this.clock());this.db.prepare('UPDATE accounts SET state=? WHERE id=?').run(JSON.stringify(s),a.id);return {state:s,day,adRefreshEnabled:this.adRefreshEnabled,orderAdsEnabled:this.orderAdsEnabled,now:this.clock(),today:C.stats(s,day),total:C.stats(s),days:[...new Set([...s.ledger,...s.dispatch.refusals].map(v=>v.day))].sort().reverse()}}
 settle(token,input){let a=this.auth(token);if(!a)throw Error('unauthorized');if(!input||typeof input.id!=='string'||input.id.length<6||input.id.length>96)throw Error('invalid id');
  this.db.exec('BEGIN IMMEDIATE');try{
   const old=this.db.prepare('SELECT result FROM orders WHERE player=? AND id=?').get(a.id,input.id);if(old){this.db.exec('COMMIT');return {result:JSON.parse(old.result),snapshot:this.snapshot(token),duplicate:true}}
   const account=this.db.prepare('SELECT state FROM accounts WHERE id=?').get(a.id),s=C.restore(account.state),expected=C.pick(s,this.clock());
   if(input.orderId!==expected.order.id||input.eventId&&input.eventId!==expected.event.id||input.assignmentId&&input.assignmentId!==expected.assignmentId)throw Error('wrong order');if(input.assignmentId&&!expected.accepted)throw Error('order not accepted');
   if(expected.order.longTrial&&(input.id!==expected.assignmentId||input.assignmentId!==expected.assignmentId))throw Error('wrong long assignment');
   if(!Number.isFinite(input.quality)||!Number.isFinite(input.distance)||!Number.isFinite(input.violations)||input.distance<0||input.distance>expected.order.distance)throw Error('invalid result');
   const now=this.clock(),complete=!!input.complete&&input.distance>=expected.order.distance-1;
   const roadEvents=input.timingVersion===5?validateRoadEvents(input.roadEvents,C.gearFor(s.xp),expected.assignmentId+'|'+expected.order.id+'|'+expected.index,expected.plotSeed||''):input.roadEvents;
   const result=C.settle(s,{...input,roadEvents,complete,eventTitle:input.eventId?expected.event.title:'',tag:input.good&&input.eventId?expected.event.tag:''},now);
   C.pick(s,now);this.db.prepare('INSERT INTO orders VALUES (?,?,?,?)').run(a.id,result.id,result.day,JSON.stringify(result));this.db.prepare('UPDATE accounts SET state=? WHERE id=?').run(JSON.stringify(s),a.id);this.db.exec('COMMIT');return {result,snapshot:this.snapshot(token),duplicate:false}
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 dispatch(token,input){
  const a=this.auth(token);if(!a)throw Error('unauthorized');
  if(!input||typeof input.opId!=='string'||input.opId.length<6||input.opId.length>96)throw Error('invalid operation id');
  this.db.exec('BEGIN IMMEDIATE');try{
   const old=this.db.prepare('SELECT result FROM dispatch_ops WHERE player=? AND id=?').get(a.id,input.opId);
   if(old){this.db.exec('COMMIT');return {result:JSON.parse(old.result),snapshot:this.snapshot(token),duplicate:true}}
   const account=this.db.prepare('SELECT state FROM accounts WHERE id=?').get(a.id),s=C.restore(account.state),now=this.clock();C.pick(s,now);
   let result;
   if(input.action==='accept')result=C.accept(s,input.assignmentId,now,input.mode||'normal');
   else if(input.action==='accept-long')result=C.acceptLong(s,input.assignmentId,now);
   else if(input.action==='handoff'){
    const expected=C.pick(s,now);
    const roadEvents=input.timingVersion===5?validateRoadEvents(input.roadEvents,C.gearFor(s.xp),expected.assignmentId+'|'+expected.order.id+'|'+expected.index,expected.plotSeed||''):input.roadEvents;
    result=C.confirmHandoff(s,input.assignmentId,{...input,roadEvents},now);
   }
   else if(input.action==='reject')result=C.refuse(s,input.assignmentId,now);
   else if(input.action==='refresh')result=C.refresh(s,input.assignmentId,now);
   else if(input.action==='refresh-ad-begin')result=this.adRefreshEnabled?C.beginRefreshAd(s,input.assignmentId,randomUUID(),now):{ok:false,message:'当前服务未开放广告刷新'};
   else if(input.action==='refresh-ad-cancel')result=C.cancelRefreshAd(s,input.ticket);
   else if(input.action==='refresh-ad-complete')result=this.adRefreshEnabled?C.completeRefreshAd(s,input.ticket,now):{ok:false,message:'当前服务未开放广告刷新'};
   else if(input.action==='order-ad-begin')result=this.orderAdsEnabled?beginOrderAd(s,input.kind,input.targetId,randomUUID(),now,input.rescueType):{ok:false,message:'当前服务未开放配送广告奖励'};
   else if(input.action==='order-ad-cancel')result=cancelOrderAd(s,input.ticket);
   else if(input.action==='order-ad-complete'){
    result=this.orderAdsEnabled?completeOrderAd(s,input.ticket,now):{ok:false,message:'当前服务未开放配送广告奖励'};
    if(result.ok&&['company-fine','settlement-bonus'].includes(result.kind)&&!result.duplicate){
     const r=s.ledger.find(v=>v.id===result.targetId);
     // Keep the separately indexed settlement receipt in sync with the account.
     this.db.prepare('UPDATE orders SET result=? WHERE player=? AND id=?').run(JSON.stringify(r),a.id,r.id);
    }
   }
   else if(input.action==='equipment-gear')result=C.equipGear(s,input.gear);
   else if(input.action==='equipment-theme')result=C.equipTheme(s,input.theme);
   else if(input.action==='preferences')result=C.setPreferences(s,input.preferences);
   else throw Error('invalid dispatch action');
   // Successful and denied operations are both idempotent across retries.
   this.db.prepare('INSERT INTO dispatch_ops VALUES (?,?,?)').run(a.id,input.opId,JSON.stringify(result));
   this.db.prepare('UPDATE accounts SET state=? WHERE id=?').run(JSON.stringify(s),a.id);this.db.exec('COMMIT');
   return {result,snapshot:this.snapshot(token),duplicate:false}
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 close(){this.db.close()}
}
