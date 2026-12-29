import {DEBUG,PREVIEW} from 'cc/env';
import {createPlatform,RiderPlatform} from './RiderPlatform';
import C from './RiderCore';
import {beginOrderAd,cancelOrderAd,completeOrderAd} from './RiderOrderAds';
import type {OrderAdKind,RescueKind} from './RiderOrderAds';
/** API endpoints are selected in RiderPlatform.CHANNEL_CONFIG. Empty = offline mode. */
const KEY='rider-native-v1',PENDING_AD=KEY+'-pending-refresh-ad',PENDING_ORDER_AD=KEY+'-pending-order-ad';
export class RiderService{
 state:any;private token:string;private platform:RiderPlatform;private previewStage:number;private previewGear:number;private gmOriginalState:any=null;private gmStage=0;private gmGear=0;
 constructor(platform:RiderPlatform=createPlatform(),previewStage=0,previewGear=-1){
  this.platform=platform;this.previewStage=Number.isInteger(previewStage)&&previewStage>=1&&previewStage<=30?previewStage:0;
  this.previewGear=Number.isInteger(previewGear)&&previewGear>=0&&previewGear<=3?previewGear:-1;
  this.state=this.previewStage?this.freshState():C.restore(platform.get(KEY));
  this.token=this.previewStage?'':platform.get(KEY+'-token');
 }
 private serverOrderAdsEnabled=false;private orderAdBusy=false;private pendingOrderAd?:{ticket:string,kind:OrderAdKind,targetId:string};
 private serverAdRefreshEnabled=false;private adRefreshing=false;private pendingRefreshTicket='';
 private freshState(){
  const state=C.empty();
  if(this.previewStage){
   state.nextOrder=state.dispatch.cursor=this.previewStage-1;
   const level=this.previewGear>=0?this.previewGear:this.previewStage<3?0:this.previewStage<6?1:this.previewStage<11?2:3;
   state.xp=C.GEAR[level].xp;
  }
  return state;
 }
 private get apiBase(){return this.previewStage?'':this.platform.config.apiBase?.replace(/\/$/,'')||''}
 private offset=0;now(){return Date.now()+this.offset}
 private save(state=this.state){if(!this.previewStage&&!this.gmOriginalState)this.platform.set(KEY,JSON.stringify(state))}
 get canClearProgress(){return (PREVIEW||DEBUG)&&!this.apiBase}
 get gmTesting(){return !!this.gmOriginalState}
 /** Debug-only test session. Reuse the authentic system dispatch, route generation,
  * event sequence and progression; never write GM state into the actual save. */
 startGM(stage:number,gear:number){
  if(!this.canClearProgress)throw Error('当前模式不支持GM测试');
  if(!Number.isInteger(stage)||stage<1||stage>C.orders.length||!Number.isInteger(gear)||gear<0||gear>=C.GEAR.length)throw Error('无效订单或等级');
  const fresh=C.empty();fresh.nextOrder=fresh.dispatch.cursor=stage-1;
  fresh.xp=C.GEAR[gear].xp;fresh.recording=this.state.recording;
  const order=C.pick(fresh,this.now());
  if(!this.gmOriginalState)this.gmOriginalState=this.state;
  this.gmStage=stage;this.gmGear=gear;this.state=fresh;
  return order;
 }
 endGM(){
  if(!this.canClearProgress||!this.gmOriginalState)throw Error('当前没有GM测试');
  this.state=this.gmOriginalState;this.gmOriginalState=null;
  return this.pick();
 }
 clearProgress(){
  if(!this.canClearProgress)throw Error('当前模式不支持清除存档');
  if(this.gmTesting)return this.startGM(this.gmStage,this.gmGear);
  const fresh=this.freshState();
  fresh.recording=this.state.recording;
  const order=C.pick(fresh,this.now());
  // Commit one complete save before replacing the live state. Trial stages stay in memory.
  try{this.save(fresh)}catch{throw Error('清除失败，无法写入本机存档')}
  this.state=fresh;this.storePending('');this.storeOrderPending();
  return order;
 }
 private request(path:string,body?:any,token=this.token):Promise<any>{
  return this.platform.requestJson(this.apiBase+path,body,token);
 }
 private apply(snap:any){if(snap?.state){this.serverAdRefreshEnabled=snap.adRefreshEnabled===true;this.serverOrderAdsEnabled=snap.orderAdsEnabled===true;const recording=this.state.recording;this.state=snap.state;this.state.recording=recording;if(snap.now)this.offset=snap.now-Date.now();this.save()}}
 async init(){if(this.apiBase){if(!this.token){const r=await this.request('/api/session',{},'');this.token=r.token;this.platform.set(KEY+'-token',r.token)}this.apply(await this.request('/api/ledger'))}else {C.pick(this.state,this.now());this.save()}
  if(!this.previewStage){try{const p=JSON.parse(this.platform.get(PENDING_AD));if(p?.player===this.state.player&&typeof p.ticket==='string')this.pendingRefreshTicket=p.ticket}catch{}
   if(this.pendingRefreshTicket)try{await this.recoverRefreshReward()}catch{}
   try{const p=JSON.parse(this.platform.get(PENDING_ORDER_AD));if(p?.player===this.state.player&&typeof p.ticket==='string'&&typeof p.targetId==='string'&&['spill-film','company-fine','rescue','settlement-bonus'].includes(p.kind))this.pendingOrderAd=p}catch{}
   if(this.pendingOrderAd)try{await this.recoverOrderReward()}catch{}
  }
 }
 pick(){const p=C.pick(this.state,this.now());this.save();return p}
 async command(action:string,payload:any){if(this.apiBase){const r=await this.request('/api/dispatch',{opId:'op-'+Date.now()+'-'+Math.random().toString(36).slice(2),action,...payload});this.apply(r.snapshot);return r.result}
  if((this.gmTesting||this.previewStage)&&(action.startsWith('refresh-ad-')||action.startsWith('order-ad-')))return {ok:false,message:'GM测试不使用真实广告奖励'};
  const s=this.state,t=this.now();
  let r:any;
  if(action==='accept')r=C.accept(s,payload.assignmentId,t,payload.mode||'normal');
  else if(action==='accept-long')r=C.acceptLong(s,payload.assignmentId,t);
  else if(action==='reject')r=C.refuse(s,payload.assignmentId,t);
  else if(action==='handoff')r=C.confirmHandoff(s,payload.assignmentId,payload,t);
  else if(action==='refresh')r=C.refresh(s,payload.assignmentId,t);
  else if(action==='refresh-ad-begin')r=C.beginRefreshAd(s,payload.assignmentId,'ad-'+Date.now()+'-'+Math.random().toString(36).slice(2),t);
  else if(action==='refresh-ad-cancel')r=C.cancelRefreshAd(s,payload.ticket);
  else if(action==='refresh-ad-complete')r=C.completeRefreshAd(s,payload.ticket,t);
  else if(action==='order-ad-begin')r=beginOrderAd(s,payload.kind,payload.targetId,'orderad-'+Date.now()+'-'+Math.random().toString(36).slice(2),t,payload.rescueType);
  else if(action==='order-ad-cancel')r=cancelOrderAd(s,payload.ticket);
  else if(action==='order-ad-complete')r=completeOrderAd(s,payload.ticket,t);
  else if(action==='equipment-gear')r=C.equipGear(s,payload.gear);
  else if(action==='equipment-theme')r=C.equipTheme(s,payload.theme);
  else if(action==='preferences')r=C.setPreferences(s,payload.preferences);
  else throw Error('不支持的派单操作');
  this.save();return r;
 }
 get canRefreshAd(){return !this.previewStage&&!this.gmTesting&&(!this.apiBase||this.serverAdRefreshEnabled)&&this.platform.canAd('rewarded')}
 get hasPendingRefreshReward(){return !this.gmTesting&&!!this.pendingRefreshTicket}
 private storePending(ticket:string){
  this.pendingRefreshTicket=ticket;
  if(!this.previewStage)try{this.platform.set(PENDING_AD,ticket?JSON.stringify({player:this.state.player,ticket}):'')}catch{}
 }
 async recoverRefreshReward(){
  if(this.gmTesting||!this.pendingRefreshTicket)return {ok:false,message:'没有待领取的刷新奖励'};
  const result=await this.command('refresh-ad-complete',{ticket:this.pendingRefreshTicket});
  // On a transport failure command throws; retain the locally stored ticket for retry.
  // A disabled server may be temporary; preserve its ticket too.
  if(result.ok||result.message==='刷新凭证失效'||result.message==='今日广告刷新已用完')this.storePending('');
  return result;
 }
 async refreshWithAd(assignmentId:string){
  if(this.adRefreshing||this.orderAdBusy)return {ok:false,message:'正在处理，请稍候'};
  this.adRefreshing=true;
  try{
   if(this.hasPendingRefreshReward)return await this.recoverRefreshReward();
   if(!this.canRefreshAd)return {ok:false,message:'暂无可用广告，请直接接单或明日再刷新'};
   const permit=await this.command('refresh-ad-begin',{assignmentId});
   if(!permit.ok)return permit;
   const outcome=await this.platform.showAd('rewarded');
   if(outcome!=='completed'){
    // Cancellation does not consume the daily quota or change the assignment.
    try{await this.command('refresh-ad-cancel',{ticket:permit.ticket})}catch{}
    return {ok:false,message:outcome==='closed'?'未完整观看，订单未刷新':'广告暂不可用，订单未刷新'};
   }
   this.storePending(permit.ticket);
   return await this.recoverRefreshReward();
  }finally{this.adRefreshing=false}
 }

 canOrderAd(kind:OrderAdKind){return !this.previewStage&&!this.gmTesting&&(!this.apiBase||this.serverOrderAdsEnabled)&&(!this.pendingOrderAd||this.pendingOrderAd.kind===kind)&&this.platform.canAd('rewarded')}
 get canSimulateOrderAd(){return this.gmTesting&&this.canClearProgress}
 get orderRewardPending(){return !this.gmTesting&&!this.previewStage?this.pendingOrderAd:undefined}
 private storeOrderPending(p?:{ticket:string,kind:OrderAdKind,targetId:string}){
  this.pendingOrderAd=p;
  if(!this.previewStage&&!this.gmTesting)try{this.platform.set(PENDING_ORDER_AD,p?JSON.stringify({player:this.state.player,...p}):'')}catch{}
 }
 async recoverOrderReward(){
  const p=this.orderRewardPending;if(!p)return {ok:false,message:'没有待领取的配送广告奖励'};
  const result=await this.command('order-ad-complete',{ticket:p.ticket});
  // A lost network response after watching the video must not force replay.
  if(result.ok||result.message==='奖励凭证失效'||result.message==='奖励对应订单已结束或已领取')this.storeOrderPending();
  return result;
 }
 async watchOrderAd(kind:OrderAdKind,targetId:string,rescueType?:RescueKind,simulate=false){
  if(simulate){
   // Explicit GM-only simulation, never a fake host completion or persisted
   // production claim. startGM keeps a fully separate in-memory state.
   if(!this.canSimulateOrderAd)return {ok:false,message:'仅GM隔离测试支持模拟广告'};
   const permit=beginOrderAd(this.state,kind,targetId,'gm-orderad-'+Date.now()+'-'+Math.random().toString(36).slice(2),this.now(),rescueType);
   return permit.ok?{...completeOrderAd(this.state,permit.ticket!,this.now()),simulation:true}:permit;
  }
  if(this.orderAdBusy||this.adRefreshing)return {ok:false,message:'正在处理广告，请稍候'};
  this.orderAdBusy=true;
  try{
   if(this.orderRewardPending)return await this.recoverOrderReward();
   if(!this.canOrderAd(kind))return {ok:false,message:'正式广告位暂不可用'};
   const permit=await this.command('order-ad-begin',{kind,targetId,rescueType});
   if(!permit.ok)return permit;
   const outcome=await this.platform.showAd('rewarded');
   if(outcome!=='completed'){
    try{await this.command('order-ad-cancel',{ticket:permit.ticket})}catch{}
    return {ok:false,message:outcome==='closed'?'未完整观看，未领取奖励':'广告暂不可用，未领取奖励'};
   }
   this.storeOrderPending({ticket:permit.ticket,kind,targetId});
   return await this.recoverOrderReward();
  }finally{this.orderAdBusy=false}
 }
 async settle(input:any){if(this.apiBase){const r=await this.request('/api/settle',input);this.apply(r.snapshot);return r.result}
  const r=C.settle(this.state,input,this.now());this.save();return r
 }
 recording(enabled:boolean){this.state.recording=enabled;this.save()}
}
