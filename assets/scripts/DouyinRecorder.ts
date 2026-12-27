/** Cocos Creator 3.8.8 native Douyin screen-record adapter. No wx fallback or camera fallback. */
export type RecordState = 'unsupported'|'idle'|'starting'|'recording'|'stopping'|'processing'|'ready'|'sharing'|'error'|'short';
export type RecordResult = {roundId:string; state:RecordState; videoPath?:string; duration?:number; message?:string; videoId?:string};
type StopResult={videoPath?:string;duration?:number};
type Recorder={
 start(o:{duration:number;isMarkOpen?:boolean;frameRate?:number}):void;stop():void;
 onStart(cb:()=>void):void;onStop(cb:(r:StopResult)=>void):void;onError(cb:(e:any)=>void):void;
 offStart?(cb:()=>void):void;offStop?(cb:(r:StopResult)=>void):void;offError?(cb:(e:any)=>void):void;
 clipVideo?(o:{path:string;timeRange:number[];success(r:{videoPath?:string}):void;fail(e:any):void}):void;
 recordClip?(o:{timeRange:number[];success?():void;fail?(e:any):void}):void;
 pause?():void;resume?():void;
};
type TT={
 getGameRecorderManager?():Recorder;getFileSystemManager?():{accessSync(path:string):void};
 shareAppMessage?(o:{title:string;channel:'video';extra:{videoPath:string;withVideoId:true;hashtag_list:string[]};success(res:{videoId?:string}):void;fail(e:any):void}):void;
};
export class DouyinRecorder {
 private api:TT|undefined;private recorder:Recorder|undefined;
 private current:RecordResult={roundId:'',state:'idle'};private startAt=0;private stopRequested=false;
 private serial=0;private highlightAt=0;private blockedAfterError=false;private timer:ReturnType<typeof setTimeout>|undefined;
 private change:(v:RecordResult)=>void;private clock:()=>number;private destroyed=false;private paused=false;private pausedAt=0;private pausedMs=0;
 constructor(api:TT|undefined=undefined,change:(v:RecordResult)=>void=()=>{},clock:()=>number=Date.now){
  this.change=change;this.clock=clock;this.api=api;try{this.recorder=api?.getGameRecorderManager?.()}catch{}
  if(!this.recorder||!api?.shareAppMessage){this.current={roundId:'',state:'unsupported',message:'当前环境不支持抖音录屏'};return}
  try{this.recorder.onStart(this.onStart);this.recorder.onStop(this.onStop);this.recorder.onError(this.onError)}catch{
   try{this.recorder.offStart?.(this.onStart);this.recorder.offStop?.(this.onStop);this.recorder.offError?.(this.onError)}catch{}
   this.recorder=undefined;this.current={roundId:'',state:'unsupported',message:'当前环境不支持抖音录屏'};
  }
 }
 state(){return {...this.current}}
 private set(state:RecordState,extra:Partial<RecordResult>={}){if(this.destroyed)return;this.current={roundId:this.current.roundId,state,...extra};this.change(this.state())}
 private clear(){if(this.timer!==undefined){clearTimeout(this.timer);this.timer=undefined}}
 private guard(serial:number,id:string){return !this.destroyed&&this.serial===serial&&this.current.roundId===id}
 private valid(path:string|undefined):path is string{if(!path||!this.api?.getFileSystemManager)return false;try{this.api.getFileSystemManager().accessSync(path);return true}catch{return false}}
 /** Call during the current order's start. Never block the gameplay if unavailable or still stopping. */
 begin(roundId:string,enabled=true){if(this.destroyed||!enabled||!this.recorder||!roundId||this.blockedAfterError)return false;if(['starting','recording','stopping','processing','sharing'].includes(this.current.state))return false;
  this.clear();this.serial++;this.stopRequested=false;this.highlightAt=0;this.paused=false;this.pausedAt=0;this.pausedMs=0;this.startAt=this.clock();this.current={roundId,state:'starting'};this.change(this.state());
  try{this.recorder.start({duration:300,isMarkOpen:true,frameRate:24});return true}catch(e){this.set('error',{message:'录屏无法启动，本单可以继续'});return false}
 }
 private onStart=()=>{if(this.destroyed||this.current.state!=='starting')return;this.startAt=this.clock();this.set('recording');if(this.stopRequested)this.finish(this.current.roundId)};
 /** Mark the climax for metrics. In P0 the native trim uses only the last 25 seconds (no overlapping SDK recording clips). */
 mark(roundId:string){if(this.current.roundId!==roundId||this.current.state!=='recording'||this.paused)return;this.highlightAt=this.clock()}
 /** Call after the receipt/reversal animation is visible; users may continue immediately. */
 finish(roundId:string){if(this.current.roundId!==roundId)return;if(this.current.state==='starting'){this.stopRequested=true;return}if(this.current.state!=='recording')return;
  this.set('stopping');try{this.recorder?.stop()}catch{this.set('error',{message:'未获得有效录屏，可继续下一单'})}}
 hide(){if(this.current.state!=='recording'||this.paused)return;try{if(this.recorder?.pause){this.recorder.pause();this.paused=true;this.pausedAt=this.clock()}}catch{}}
 show(){if(!this.paused)return;try{this.recorder?.resume?.();this.pausedMs+=Math.max(0,this.clock()-this.pausedAt)}catch{}this.paused=false}
 private onError=(_e:any)=>{if(this.destroyed||!['starting','recording','stopping'].includes(this.current.state))return;this.clear();this.blockedAfterError=true;this.set('error',{message:'本单录屏不可用，可在设置中检查录屏权限，不影响配送'})};
 private onStop=(r:StopResult)=>{
  if(this.destroyed)return;if(this.blockedAfterError){this.blockedAfterError=false;return}if(!['recording','stopping'].includes(this.current.state))return;
  const id=this.current.roundId,serial=this.serial;this.clear();const elapsed=Math.max(0,(this.clock()-this.startAt-this.pausedMs-(this.paused?this.clock()-this.pausedAt:0))/1000);
  // Use the known wall-clock minus pause duration; native Stop callback duration may differ by SDK.
  const seconds=Math.min(300,elapsed);
  if(seconds<3){this.set('short',{duration:seconds,message:'本次录制不足3秒，请重新录制'});return}
  if(!this.valid(r.videoPath)){this.set('error',{message:'未找到本单录屏，不能打开发布器'});return}
  const path=r.videoPath;
  if(seconds<=25||!this.recorder?.clipVideo){this.set('ready',{videoPath:path,duration:seconds});return}
  this.set('processing',{duration:seconds,message:'正在生成本单高光'});
  const fallback=()=>{if(this.guard(serial,id)&&this.current.state==='processing'){this.clear();this.set('ready',{videoPath:path,duration:seconds,message:'剪辑不可用，可在抖音编辑器内裁剪'})}};
  this.timer=setTimeout(fallback,8000);
  try{this.recorder.clipVideo({path,timeRange:[25,0],success:out=>{if(!this.guard(serial,id)||this.current.state!=='processing')return;if(!this.valid(out.videoPath)){fallback();return}this.clear();this.set('ready',{videoPath:out.videoPath,duration:25})},fail:fallback})}catch{fallback()}
 };
 /** Call synchronously in the user's Cocos TOUCH_END handler. DO NOT await or auto invoke. */
 share(roundId:string,title:string,topics:string[]=['今天我是外卖骑手','骑手奇遇']){if(this.current.roundId!==roundId||this.current.state!=='ready'||!this.api?.shareAppMessage)return false;const previous=this.state(),path=previous.videoPath;
  if(!this.valid(path)){this.set('error',{message:'本单录屏文件已失效；请重新录制'});return false}
  const id=roundId,serial=this.serial;this.set('sharing',{videoPath:path,duration:previous.duration});
  try{this.api.shareAppMessage({title,channel:'video',extra:{videoPath:path,withVideoId:true,hashtag_list:topics},success:r=>{if(this.guard(serial,id))this.set('ready',{videoPath:path,duration:previous.duration,videoId:r.videoId,message:'发布流程已完成'})},fail:()=>{if(this.guard(serial,id))this.set('ready',{videoPath:path,duration:previous.duration,message:'发布未完成，可再次点击'})}});return true}catch{this.set('ready',{videoPath:path,duration:previous.duration,message:'无法打开发布器，可重试'});return false}
 }
 dispose(){this.destroyed=true;this.clear();try{this.recorder?.offStart?.(this.onStart);this.recorder?.offStop?.(this.onStop);this.recorder?.offError?.(this.onError)}catch{}
  if(this.current.state==='starting'||this.current.state==='recording')try{this.recorder?.stop()}catch{}
 }
}
