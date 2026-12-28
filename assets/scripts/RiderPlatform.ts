/** All host integration lives here. Runtime channel comes from Creator's build flags,
 * never from a spoofable wx/tt alias, a player setting or a share query. */
import {WECHAT,BYTEDANCE,HTML5} from 'cc/env';
import {sys} from 'cc';
import {DouyinRecorder} from './DouyinRecorder';
import {GAME_TITLE} from './RiderBrand';
export {GAME_TITLE} from './RiderBrand';
import {canvasCrop,drawReport,POSTER_WIDTH,reportHeight} from './RiderShareArt';
import type {Crop,ReportArt} from './RiderShareArt';
import {FRIEND_INCOME_KEY,FRIEND_RANK_SCOPE,FRIEND_RANK_WIDTH,FRIEND_RANK_HEIGHT} from './RiderRank';
export type {RecordResult} from './DouyinRecorder';

export type Channel='wechat'|'douyin'|'web'|'other';
export type AdKind='rewarded'|'interstitial';
export type AdResult='completed'|'closed'|'unavailable'|'error'|'busy';
type Store={getItem(k:string):string|null;setItem(k:string,v:string):void};
export type ChannelConfig={apiBase?:string;shareImageUrl?:string;rewardedAdUnitId?:string;interstitialAdUnitId?:string;ratingOpenLink?:string;};
// Same official shared friend-recommendation component as this owner's Paper Train project
// BJgame006D/assets/scripts/platform/WeChatAdapter.ts; not a game-club or cross-game link.
const WX_RECOMMEND_OPENLINK='TWFRCqV5WeM2AkMXhKwJ03MhfPOieJfAsvXKUbWvQFQtLyyA5etMPabBehga950uzfZcH3Vi3QeEh41xRGEVFw';
export const CHANNEL_CONFIG:Record<Channel,ChannelConfig>={
 // Production IDs are per AppID, supplied from each platform's own console.
 wechat:{apiBase:'',shareImageUrl:'',rewardedAdUnitId:'',interstitialAdUnitId:'',ratingOpenLink:WX_RECOMMEND_OPENLINK},
 douyin:{apiBase:'',rewardedAdUnitId:'',interstitialAdUnitId:''},
 web:{apiBase:''},other:{},
};
export const RELEASE_CHANNEL:Channel='wechat'; // Build target recommendation, NOT a runtime override.
const SHARE_MESSAGE='前面是减速带，后座是麻辣烫！';
type ShareInfo={title:string;imageUrl?:string;query?:string;channel?:string;templateId?:string;extra?:Record<string,any>;success?:(r:any)=>void;fail?:(r:any)=>void};
type NativeCallback={success?:(r:any)=>void;fail?:(r:any)=>void};
type CanvasHost={width:number;height:number;getContext?:(type:string)=>any;toTempFilePathSync?:(o:any)=>string;toTempFilePath?:(o:any)=>void;dispose?:()=>void};
type PageManager={show(o:{openlink:string}):Promise<unknown>;on?:(event:'show'|'destroy'|'error',cb:()=>void)=>void;onClose?:(cb:()=>void)=>void;destroy():void};
type GridPanel={show():Promise<unknown>;destroy():void;onStateChange?:(f:(r:{state:string})=>void)=>void};
type Rect={left:number;top:number;right:number;bottom:number};
type WindowInfo={windowWidth:number;windowHeight:number;screenTop?:number;safeArea?:Rect;statusBarHeight?:number};
export type Insets={top:number;bottom:number;left:number;right:number;capsule?:Rect};
type Ad={
 show():Promise<unknown>;load?():Promise<unknown>;
 onClose(cb:(r?:{isEnded?:boolean})=>void):void;offClose?(cb:(r?:{isEnded?:boolean})=>void):void;
 onError(cb:(e:unknown)=>void):void;offError?(cb:(e:unknown)=>void):void;destroy?():void;
};
type OpenRankContext={canvas?:{width:number;height:number};postMessage(message:Record<string,unknown>):void};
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
 setKeepScreenOn?(o:NativeCallback&{keepScreenOn:boolean}):void;
 showFavoriteGuide?(o:NativeCallback&{type:'customize'|'tip'|'bar'}):void;
 addShortcut?(o:NativeCallback):void;
 openFeedback?(o:NativeCallback):void;
 createPageManager?():PageManager;
 createGridGamePanel?(o:{gridCount:'nine'}):GridPanel;
 createCanvas?():CanvasHost;
 getOpenDataContext?():OpenRankContext;
 setUserCloudStorage?(o:NativeCallback&{KVDataList:{key:string;value:string}[]}):void;
 getSetting?(o:NativeCallback):void;
 authorize?(o:NativeCallback&{scope:string}):void;
 openSetting?(o:NativeCallback):void;
 getPrivacySetting?(o:NativeCallback):void;
 requirePrivacyAuthorize?(o:NativeCallback):void;
 showShareImageMenu?(o:NativeCallback&{path:string}):void;
 previewImage?(o:NativeCallback&{urls:string[];current?:string}):void;
 saveImageToPhotosAlbum?(o:NativeCallback&{filePath:string}):void;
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
 private disposed=false;private rankLastScore:number|undefined;private rankSync:Promise<boolean>|null=null;private rankWanted:number|undefined;private rankVisible=false;
 private cancelRating?:()=>void;private gridPanel?:GridPanel;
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
 get keepAwake(){return this.get('rider-keep-screen-on')==='1'}
 get canKeepAwake(){return this.mini&&typeof this.host?.setKeepScreenOn==='function'}
 /** Persist only a successful native request. Reapply saved choice when returning to foreground. */
 setKeepAwake(value:boolean,persist=true):Promise<boolean>{
  if(!this.canKeepAwake)return Promise.resolve(false);
  return this.nativeBool(cb=>this.host!.setKeepScreenOn!({...cb,keepScreenOn:value})).then(ok=>{if(ok&&persist)this.set('rider-keep-screen-on',value?'1':'0');return ok});
 }
 get canFavorite(){return this.channel==='douyin'&&typeof this.host?.showFavoriteGuide==='function'}
 get canShortcut(){return this.channel==='douyin'&&typeof this.host?.addShortcut==='function'}
 get canFeedback(){return this.channel==='douyin'&&typeof this.host?.openFeedback==='function'}
 get canRecommendGames(){return this.channel==='douyin'&&typeof this.host?.createGridGamePanel==='function'}
 async recommendGames(){
  if(!this.canRecommendGames)return false;
  if(this.gridPanel)return true;
  try{
   const grid=this.gridPanel=this.host!.createGridGamePanel!({gridCount:'nine'});
   grid.onStateChange?.(r=>{if(r.state==='close'||r.state==='error')this.removeGrid()});
   await grid.show();return true;
  }catch{this.removeGrid();return false}
 }
 private removeGrid(){const grid=this.gridPanel;this.gridPanel=undefined;try{grid?.destroy()}catch{}}
 get canEvaluate(){return this.channel==='wechat'&&!!this.config.ratingOpenLink&&typeof this.host?.createPageManager==='function'}
 private nativeBool(invoke:(cb:NativeCallback)=>void,timeout=10000):Promise<boolean>{
  return new Promise(resolve=>{
   let finished=false;let timer:ReturnType<typeof setTimeout>;
   const done=(ok:boolean)=>{if(finished)return;finished=true;clearTimeout(timer);resolve(ok)};
   timer=setTimeout(()=>done(false),timeout);
   try{invoke({success:()=>done(true),fail:()=>done(false)})}catch{done(false)}
  });
 }
 /** Native WeChat friend leaderboard: only the game score leaves main context.
  * All relationship/nickname data remains inside the platform open data context. */
 get canFriendRank(){return !this.disposed&&this.channel==='wechat'&&typeof this.host?.getOpenDataContext==='function'&&typeof this.host?.setUserCloudStorage==='function'&&typeof this.host?.getSetting==='function'&&typeof this.host?.authorize==='function'}
 get friendRankOptedIn(){return this.get('rider-friend-rank-opt-in')==='1'}
 private rankRead(invoke:(cb:NativeCallback)=>void,timeout=10000):Promise<any>{
  return new Promise(resolve=>{let done=false;const finish=(v:any)=>{if(done)return;done=true;clearTimeout(timer);resolve(v)};const timer=setTimeout(()=>finish(null),timeout);
   try{invoke({success:finish,fail:()=>finish(null)})}catch{finish(null)}
  });
 }
 async friendRankAuthorization(settings=false):Promise<boolean>{
  if(!this.canFriendRank)return false;
  const h=this.host!;
  if(h.getPrivacySetting){
   const privacy=await this.rankRead(cb=>h.getPrivacySetting!(cb));
   if(!privacy)return false;
   if(privacy.needAuthorization&&(!h.requirePrivacyAuthorize||!await this.nativeBool(cb=>h.requirePrivacyAuthorize!(cb),90000)))return false;
  }
  let value=await this.rankRead(cb=>h.getSetting!(cb));if(!value||this.disposed)return false;
  const scope=value.authSetting?.[FRIEND_RANK_SCOPE];
  if(scope===false&&settings&&h.openSetting)value=await this.rankRead(cb=>h.openSetting!(cb),90000);
  else if(scope!==true&&scope!==false){
   if(await this.nativeBool(cb=>h.authorize!({...cb,scope:FRIEND_RANK_SCOPE}),90000))value={authSetting:{[FRIEND_RANK_SCOPE]:true}};
   else return false;
  }
  if(this.disposed||value?.authSetting?.[FRIEND_RANK_SCOPE]!==true)return false;
  try{this.set('rider-friend-rank-opt-in','1')}catch{return false}
  return true;
 }
 /** No permission prompt in the background; upload only after an explicit
  * player opt-in and while friend scope is still authorized. Coalesce scores. */
 async syncFriendIncome(value:number):Promise<boolean>{
  if(!this.canFriendRank||!this.friendRankOptedIn||!Number.isFinite(value))return false;
  this.rankWanted=Math.round(Math.max(-1e9,Math.min(1e9,value)));
  if(this.rankSync)return this.rankSync;
  this.rankSync=(async()=>{
   const h=this.host!;
   const setting=await this.rankRead(cb=>h.getSetting!(cb));
   if(this.disposed||setting?.authSetting?.[FRIEND_RANK_SCOPE]!==true)return false;
   while(this.rankWanted!==this.rankLastScore){
    if(this.disposed||!this.friendRankOptedIn||this.rankWanted===undefined)return false;
    const score=this.rankWanted,ok=await this.nativeBool(cb=>h.setUserCloudStorage!({...cb,KVDataList:[{key:FRIEND_INCOME_KEY,value:String(score)}]}));
    if(!ok)return false;
    this.rankLastScore=score;
   }
   return true;
  })();
  try{return await this.rankSync}finally{this.rankSync=null}
 }
 showFriendIncome(score:number){
  if(!this.canFriendRank||!this.friendRankOptedIn)return null;
  try{const ctx=this.host!.getOpenDataContext!();if(!ctx?.canvas)return null;
   ctx.canvas.width=FRIEND_RANK_WIDTH;ctx.canvas.height=FRIEND_RANK_HEIGHT;
   ctx.postMessage({type:'riderShowIncomeRank',myIncome:Math.round(Number.isFinite(score)?score:0),width:FRIEND_RANK_WIDTH,height:FRIEND_RANK_HEIGHT});
   this.rankVisible=true;return ctx.canvas;
  }catch{return null}
 }
 hideFriendIncome(){
  if(!this.rankVisible)return;this.rankVisible=false;
  try{this.host?.getOpenDataContext?.().postMessage({type:'riderHideIncomeRank'})}catch{}
 }
 favorite():Promise<boolean>{return this.canFavorite?this.nativeBool(cb=>this.host!.showFavoriteGuide!({...cb,type:'customize'}),90000):Promise.resolve(false)}
 shortcut():Promise<boolean>{return this.canShortcut?this.nativeBool(cb=>this.host!.addShortcut!(cb),90000):Promise.resolve(false)}
 feedback():Promise<boolean>{return this.canFeedback?this.nativeBool(cb=>this.host!.openFeedback!(cb),90000):Promise.resolve(false)}
 /** Open the actual WeChat friend recommendation page within the button
  * gesture. 'true' means the page opened, never that a player recommended it. */
 evaluate():Promise<boolean>{
  if(!this.canEvaluate)return Promise.resolve(false);
  this.cancelRating?.();
  return new Promise(resolve=>{
   let page:PageManager|undefined,timer:ReturnType<typeof setTimeout>;
   const close=(destroy=true)=>{
    if(this.cancelRating!==close)return;this.cancelRating=undefined;clearTimeout(timer);resolve(false);
    if(destroy)try{page?.destroy()}catch{}
   };
   this.cancelRating=close;timer=setTimeout(()=>close(),10000);
   const opened=()=>{if(this.cancelRating===close){clearTimeout(timer);resolve(true)}};
   try{
    page=this.host!.createPageManager!();
    page.on?.('show',opened);page.on?.('destroy',()=>close(false));page.on?.('error',()=>close());page.onClose?.(()=>close());
    // show with the shared openlink loads the component itself and stays in the gesture.
    page.show({openlink:this.config.ratingOpenLink!}).then(opened,()=>close());
   }catch{close()}
  });
 }
 get canPoster(){
  if(this.disposed)return false;
  if(this.channel==='web')return typeof document!=='undefined'&&typeof document.createElement==='function';
  if(!this.host?.createCanvas)return false;
  return this.channel==='wechat'?!!(this.host.showShareImageMenu||this.host.previewImage||this.host.saveImageToPhotosAlbum):this.channel==='douyin'&&!!(this.host.shareAppMessage||this.host.saveImageToPhotosAlbum);
 }
 /** Build and publish a single long image, never a game-link chat card.
  * The native host's image menu/publisher is opened only from the player's button. */
 async publishReport(report:ReportArt):Promise<'opened'|'saved'|'unavailable'|'error'>{
  if(!this.canPoster)return 'unavailable';
  let canvas:CanvasHost|undefined;
  try{
   if(this.channel==='web'){
    const c=document.createElement('canvas');
    c.width=POSTER_WIDTH;c.height=reportHeight(report);const g=c.getContext('2d');if(!g)return 'error';drawReport(g,report);
    const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='rider-report.png';a.click();return 'saved';
   }
   canvas=this.host!.createCanvas!();canvas.width=POSTER_WIDTH;canvas.height=reportHeight(report);
   const ctx=canvas.getContext?.('2d');if(!ctx)return 'error';drawReport(ctx,report);
   const opts={x:0,y:0,width:canvas.width,height:canvas.height,destWidth:canvas.width,destHeight:canvas.height,fileType:'png'};
   // WeChat supports a synchronous export; Douyin recommends waiting after createCanvas.
   let path:string;
   if(this.channel==='wechat'&&canvas.toTempFilePathSync)path=canvas.toTempFilePathSync(opts);
   else {
    if(this.channel==='douyin')await new Promise(r=>setTimeout(r,32));
    path=await this.exportCanvas(canvas,opts);
   }
   if(!path)return 'error';
   return await this.openImage(path,report.title);
  }catch{return 'error'}finally{try{canvas?.dispose?.()}catch{}}
 }
 private exportCanvas(canvas:CanvasHost,opts:any):Promise<string>{
  try{if(canvas.toTempFilePathSync)return Promise.resolve(canvas.toTempFilePathSync(opts))}catch{}
  return new Promise((resolve,reject)=>{
   if(!canvas.toTempFilePath){reject(Error('canvas export unavailable'));return}
   let timer:ReturnType<typeof setTimeout>;timer=setTimeout(()=>reject(Error('canvas export timeout')),12000);
   try{canvas.toTempFilePath({...opts,success:(r:any)=>{clearTimeout(timer);resolve(r.tempFilePath||'')},fail:(e:any)=>{clearTimeout(timer);reject(e)}})}catch(e){clearTimeout(timer);reject(e)}
  });
 }
 private openImage(path:string,title:string):Promise<'opened'|'saved'|'error'>{
  const host=this.host!;
  return new Promise(resolve=>{
   const finish=(r:'opened'|'saved'|'error')=>{clearTimeout(timer);resolve(r)};
   const timer=setTimeout(()=>finish('error'),120000);
   const success=()=>finish('opened'),fail=()=>finish('error');
   try{
    if(this.channel==='wechat'&&host.showShareImageMenu)host.showShareImageMenu({path,success,fail});
    else if(this.channel==='wechat'&&host.previewImage)host.previewImage({urls:[path],current:path,success,fail});
    else if(this.channel==='douyin'&&host.shareAppMessage)host.shareAppMessage({title:GAME_TITLE,channel:'picture',extra:{picturePath:[path],contentTitle:title,contentDescription:'游戏内模拟战绩 · 安全骑行'},success,fail});
    else if(host.saveImageToPhotosAlbum)host.saveImageToPhotosAlbum({filePath:path,success:()=>finish('saved'),fail});
    else finish('error');
   }catch{finish('error')}
  });
 }
 get canEquipmentShare(){return this.canShareCard&&this.channel==='wechat'}
 /** The in-game vehicle panel itself is captured at 5:4. Use the actual screen
  * canvas from Creator (not wx.createCanvas, which is an offscreen canvas here). */
 shareEquipment(canvas:CanvasHost|undefined,region:Crop,message:string){
  if(!this.canEquipmentShare||!canvas?.toTempFilePathSync)return false;
  const crop=canvasCrop(canvas,region);if(!crop)return false;
  try{
   const imageUrl=canvas.toTempFilePathSync({...crop,destWidth:500,destHeight:400,fileType:'jpg',quality:.93});
   if(!imageUrl)return false;
   this.host!.shareAppMessage!({...this.shareInfo(message),imageUrl,query:'from=gear'});return true;
  }catch{return false}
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
 vibrate(type:'light'|'medium'|'heavy'='light'){if(this.host?.vibrateShort)try{this.host.vibrateShort(this.channel==='wechat'?{type,fail:()=>{}}:{fail:()=>{}})}catch{}}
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
  this.hideFriendIncome();this.disposed=true;this.cancelAd?.();this.removeGrid();
  this.cancelRating?.();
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
