/** All host integration lives here. Runtime channel comes from Creator's build flags,
 * never from a spoofable wx/tt alias, a player setting or a share query. */
import {WECHAT,BYTEDANCE,HTML5} from 'cc/env';
import {sys} from 'cc';
import {DouyinRecorder} from './DouyinRecorder';
export type {RecordResult} from './DouyinRecorder';

export type Channel='wechat'|'douyin'|'web'|'other';
export type AdKind='rewarded'|'interstitial';
export type AdResult='completed'|'closed'|'unavailable'|'error'|'busy';
type Store={getItem(k:string):string|null;setItem(k:string,v:string):void};
export type ChannelConfig={apiBase?:string;shareImageUrl?:string;rewardedAdUnitId?:string;interstitialAdUnitId?:string};
export const CHANNEL_CONFIG:Record<Channel,ChannelConfig>={
 // Production IDs are per AppID, supplied from each platform's own console.
 wechat:{apiBase:'',shareImageUrl:'',rewardedAdUnitId:'',interstitialAdUnitId:''},
 douyin:{apiBase:'',rewardedAdUnitId:'',interstitialAdUnitId:''},
 web:{apiBase:''},other:{},
};
export const RELEASE_CHANNEL:Channel='wechat'; // Build target recommendation, NOT a runtime override.
export const GAME_TITLE='外卖千万别洒';
const SHARE_MESSAGE='前面是减速带，后座是麻辣烫！';
type ShareInfo={title:string;imageUrl?:string;query?:string};
type Rect={left:number;top:number;right:number;bottom:number};
type WindowInfo={windowWidth:number;windowHeight:number;screenTop?:number;safeArea?:Rect;statusBarHeight?:number};
export type Insets={top:number;bottom:number;left:number;right:number;capsule?:Rect};
type Ad={
 show():Promise<unknown>;load?():Promise<unknown>;
 onClose(cb:(r?:{isEnded?:boolean})=>void):void;offClose?(cb:(r?:{isEnded?:boolean})=>void):void;
 onError(cb:(e:unknown)=>void):void;offError?(cb:(e:unknown)=>void):void;destroy?():void;
};
type Host={
 shareAppMessage?(o:ShareInfo):void;
 onShareAppMessage?(cb:()=>ShareInfo):void;offShareAppMessage?(cb:()=>ShareInfo):void;
 showShareMenu?(o:{menus?:string[]}):void;
 getGameRecorderManager?():any;getFileSystemManager?():any;
 getWindowInfo?():WindowInfo;getSystemInfoSync?():WindowInfo;getMenuButtonBoundingClientRect?():Rect;
 createRewardedVideoAd?(o:{adUnitId:string}):Ad;createInterstitialAd?(o:{adUnitId:string}):Ad;
 login?(o:{success(r:{code?:string}):void;fail(e:unknown):void}):void;
 request?(o:{url:string;method:'GET'|'POST';header:Record<string,string>;data?:unknown;timeout:number;success(r:{statusCode:number;data:unknown}):void;fail(e:unknown):void}):void;
 vibrateShort?(o:{type?:'light'|'medium'|'heavy';fail?():void}):void;
};
export function buildChannel(flags:{wechat:boolean;douyin:boolean;web:boolean}):Channel{
 if(flags.wechat&&!flags.douyin)return 'wechat';
 if(flags.douyin&&!flags.wechat)return 'douyin';
 return !flags.wechat&&!flags.douyin&&flags.web?'web':'other';
}
declare const wx:Host|undefined;
declare const tt:Host|undefined;
export function createPlatform(){
 const channel=buildChannel({wechat:WECHAT,douyin:BYTEDANCE,web:HTML5});
 const g=globalThis as any;
 // Some mini-game shims expose both names. Only the SDK belonging to the built target may be used.
 // Cocos' global adapters can also expose the API on GameGlobal.
 const host=channel==='wechat'?(typeof wx!=='undefined'?wx:g.wx??g.GameGlobal?.wx):channel==='douyin'?(typeof tt!=='undefined'?tt:g.tt??g.GameGlobal?.tt):undefined;
 return new RiderPlatform(channel,host,sys.localStorage);
}
export class RiderPlatform{
 readonly config:ChannelConfig;
 private host:Host|undefined;readonly channel:Channel;private storage:Store;
 private shareHandler?:()=>ShareInfo;
 private cancelAd?:()=>void;
 private disposed=false;
 constructor(channel:Channel,host:Host|undefined,storage:Store,config=CHANNEL_CONFIG[channel]){
  this.channel=channel;this.storage=storage;
  this.host=channel==='wechat'||channel==='douyin'?host:undefined;
  this.config=config;
 }
 get mini(){return this.channel==='wechat'||this.channel==='douyin'}
 get canShareCard(){return this.mini&&typeof this.host?.shareAppMessage==='function'}
 get canRecordVideo(){return this.channel==='douyin'&&typeof this.host?.getGameRecorderManager==='function'&&typeof this.host?.shareAppMessage==='function'&&typeof this.host?.getFileSystemManager==='function'}
 get canLogin(){return typeof this.host?.login==='function'}
 canAd(kind:AdKind){return !this.disposed&&!!(kind==='rewarded'?this.config.rewardedAdUnitId:this.config.interstitialAdUnitId)&&typeof (kind==='rewarded'?this.host?.createRewardedVideoAd:this.host?.createInterstitialAd)==='function'}
 /** Cocos' storage already dispatches to the active platform's local storage.
  * Keep existing keys to avoid resetting player XP, logs or preferences. */
 get(k:string){try{return this.storage.getItem(k)||''}catch{return ''}}
 set(k:string,v:string){this.storage.setItem(k,v)}
 makeRecorder(change:ConstructorParameters<typeof DouyinRecorder>[1]){
  return new DouyinRecorder(this.canRecordVideo?this.host as any:undefined,change);
 }
 private shareInfo(message=SHARE_MESSAGE):ShareInfo{
  const info:ShareInfo={title:'《'+GAME_TITLE+'》'+message,query:'from=share'};
  if(this.config.shareImageUrl)info.imageUrl=this.config.shareImageUrl;
  return info;
 }
 init(){
  if(this.disposed||!this.canShareCard||this.shareHandler)return;
  // Preserve Douyin's existing native video-menu behavior when its recorder is available.
  if(this.channel==='douyin'&&this.canRecordVideo)return;
  // Native menu handler is passive; it never shares, rewards, or requests contacts on startup.
  const handler=()=>this.shareInfo();
  try{if(this.host?.onShareAppMessage){this.host.onShareAppMessage(handler);this.shareHandler=handler}}catch{}
  try{this.host?.showShareMenu?.(this.channel==='wechat'?{menus:['shareAppMessage']}:{}); }catch{}
 }
 /** User gesture only. Neither channel grants rewards from this share path.
  * Return only that the panel was requested, never grant a reward for sharing. */
 shareCard(message?:string){
  if(this.disposed||!this.canShareCard)return false;
  try{this.host!.shareAppMessage!(this.shareInfo(message));return true}catch{return false}
 }
 /** Native window/safe areas are logical px, not physical rendering pixels. */
 insets():Insets|null{
  if(!this.mini||!this.host)return null;
  try{
   let info:WindowInfo|undefined;try{info=this.host.getWindowInfo?.()}catch{}
   info=info??this.host.getSystemInfoSync?.();
   if(!info||!(info.windowWidth>0)||!(info.windowHeight>0))return null;
   const w=info.windowWidth,h=info.windowHeight,screenTop=info.screenTop||0;
   const candidate=info.safeArea,area=candidate&&candidate.bottom>candidate.top&&candidate.right>candidate.left?candidate:undefined;
   const clamp=(n:number,max:number)=>Number.isFinite(n)?Math.max(0,Math.min(n,max)):0;
   let rect:Rect|undefined;try{rect=this.host.getMenuButtonBoundingClientRect?.()}catch{}
   const capsule=rect&&rect.right>rect.left&&rect.bottom>rect.top?{left:clamp(rect.left,w)/w,top:clamp(rect.top-screenTop,h)/h,right:clamp(rect.right,w)/w,bottom:clamp(rect.bottom-screenTop,h)/h}:undefined;
   return {top:clamp(Math.max(info.statusBarHeight||0,area?.top||0)-screenTop,h)/h,bottom:clamp(h-(area?area.bottom-screenTop:h),h)/h,left:clamp(area?.left||0,w)/w,right:clamp(w-(area?.right??w),w)/w,capsule};
  }catch{return null}
 }
 /** Optional platform login: caller exchanges this short-lived code on a trusted server.
  * No client secrets, account linking or forced login in offline first release. */
 loginCode():Promise<string>{
  return new Promise((resolve,reject)=>{
   if(!this.canLogin){reject(Error('当前渠道不支持登录'));return}
   try{this.host!.login!({success:r=>r.code?resolve(r.code):reject(Error('登录凭证为空')),fail:()=>reject(Error('登录失败，请重试'))})}catch(e){reject(e)}
  });
 }
 /** Native request for mini-games; XHR only in the browser. No cross-channel fallback. */
 requestJson(url:string,body?:unknown,token=''):Promise<any>{
  const method=body===undefined?'GET':'POST',header:Record<string,string>={};
  if(token)header.Authorization='Bearer '+token;if(body!==undefined)header['Content-Type']='application/json';
  const parse=(status:number,raw:unknown)=>{
   const value=typeof raw==='string'?JSON.parse(raw):raw;
   if(status<200||status>=300)throw Error((value as any)?.error||'请求失败');
   return value;
  };
  return new Promise((resolve,reject)=>{
   const finish=(status:number,raw:unknown)=>{try{resolve(parse(status,raw))}catch(e){reject(e)}};
   try{
    if(this.mini){
     if(!this.host?.request){reject(Error('当前渠道不支持网络请求'));return}
     if(!url.startsWith('https://')){reject(Error('小游戏网络服务必须使用 HTTPS'));return}
     this.host.request({url,method,header,data:body,timeout:8000,success:r=>finish(r.statusCode,r.data),fail:()=>reject(Error('连接失败，请重试'))});
    }else{
     const x=new XMLHttpRequest();x.open(method,url);x.timeout=8000;
     for(const k of Object.keys(header))x.setRequestHeader(k,header[k]);
     x.onload=()=>finish(x.status,x.responseText);x.onerror=x.ontimeout=()=>reject(Error('连接失败，请重试'));x.send(body===undefined?null:JSON.stringify(body));
    }
   }catch(e){reject(e)}
  });
 }
 vibrate(){if(this.host?.vibrateShort)try{this.host.vibrateShort(this.channel==='wechat'?{type:'light',fail:()=>{}}:{fail:()=>{}})}catch{}}
 /** Central ad gateway. Idle until genuine per-channel IDs are configured and
  * a future gameplay placement explicitly invokes it. No auto ads or test rewards. */
 showAd(kind:AdKind):Promise<AdResult>{
  if(this.cancelAd)return Promise.resolve('busy');
  if(!this.canAd(kind))return Promise.resolve('unavailable');
  const host=this.host!,id=(kind==='rewarded'?this.config.rewardedAdUnitId:this.config.interstitialAdUnitId)!;
  return new Promise(resolve=>{
   let ad:Ad|undefined,done=false,timer:ReturnType<typeof setTimeout>|undefined;
   const close=(r?:{isEnded?:boolean})=>finish(kind==='rewarded'&&r?.isEnded===true?'completed':'closed');
   const error=()=>finish('error');
   const finish=(code:AdResult)=>{
    if(done)return;done=true;this.cancelAd=undefined;if(timer!==undefined)clearTimeout(timer);
    try{ad?.offClose?.(close);ad?.offError?.(error);ad?.destroy?.()}catch{}
    resolve(code);
   };
   this.cancelAd=()=>finish('unavailable');timer=setTimeout(()=>finish('error'),180000);
   try{
    ad=kind==='rewarded'?host.createRewardedVideoAd!({adUnitId:id}):host.createInterstitialAd!({adUnitId:id});
    if(!ad?.onClose||!ad?.onError){finish('unavailable');return}
    ad.onClose(close);ad.onError(error);
    const play=()=>Promise.resolve(ad!.show());
    play().catch(async()=>{
     if(done)return;
     try{if(!ad!.load)throw Error('no load');await ad!.load();if(!done)await play()}catch{finish('error')}
    });
   }catch{finish('error')}
  });
 }
 dispose(){
  this.disposed=true;this.cancelAd?.();
  if(this.shareHandler)try{this.host?.offShareAppMessage?.(this.shareHandler)}catch{}
  this.shareHandler=undefined;
 }
}
/** Convert actual screen proportions to Creator SHOW_ALL design coordinates.
 * Keep established tall-screen positions unless native safe zones require moving inward. */
export function controlAnchors(width:number,height:number,W:number,H:number,insets:Insets|null,headerRight=520){
 const scale=Math.min(width/W,height/H);
 const vw=scale>0?width/scale:W,vh=scale>0?height/scale:H;
 const extra=Math.max(0,vh-H),shift=Math.min(145,Math.round(extra*.34));
 if(!insets)return {top:shift,bottom:-shift};
 const left=(W-vw)/2,right=left+vw;
 const topEdge=(H-vh)/2,bottomEdge=topEdge+vh;
 const cap=insets.capsule;
 let safeTop=topEdge+vh*insets.top+10;
 if(cap&&left+vw*cap.left<headerRight&&left+vw*cap.right>30)safeTop=Math.max(safeTop,topEdge+vh*cap.bottom+12);
 // Row starts at 63; footer label ends at 1312.
 const top=Math.min(shift,63-safeTop);
 const bottom=Math.max(-shift,1312-(bottomEdge-vh*insets.bottom-10));
 return {top,bottom,left,right};
}
