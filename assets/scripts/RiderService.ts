import {DEBUG,PREVIEW} from 'cc/env';
import {createPlatform,RiderPlatform} from './RiderPlatform';
import C from './RiderCore';
/** API endpoints are selected in RiderPlatform.CHANNEL_CONFIG. Empty = offline mode. */
const KEY='rider-native-v1';
export class RiderService{
 state:any;private token:string;private platform:RiderPlatform;private previewStage:number;
 constructor(platform:RiderPlatform=createPlatform(),previewStage=0){
  this.platform=platform;this.previewStage=previewStage>=1&&previewStage<=3?previewStage:0;
  this.state=this.previewStage?this.freshState():C.restore(platform.get(KEY));
  this.token=this.previewStage?'':platform.get(KEY+'-token');
 }
 private freshState(){
  const state=C.empty();
  if(this.previewStage){
   state.nextOrder=state.dispatch.cursor=this.previewStage-1;
   if(this.previewStage===3)state.xp=65;
  }
  return state;
 }
 private get apiBase(){return this.previewStage?'':this.platform.config.apiBase?.replace(/\/$/,'')||''}
 private offset=0;now(){return Date.now()+this.offset}
 private save(state=this.state){if(!this.previewStage)this.platform.set(KEY,JSON.stringify(state))}
 get canClearProgress(){return (PREVIEW||DEBUG)&&!this.apiBase}
 clearProgress(){
  if(!this.canClearProgress)throw Error('当前模式不支持清除存档');
  const fresh=this.freshState();
  fresh.recording=this.state.recording;
  const order=C.pick(fresh,this.now());
  // Commit one complete save before replacing the live state. Trial stages stay in memory.
  try{this.save(fresh)}catch{throw Error('清除失败，无法写入本机存档')}
  this.state=fresh;
  return order;
 }
 private request(path:string,body?:any,token=this.token):Promise<any>{
  return this.platform.requestJson(this.apiBase+path,body,token);
 }
 private apply(snap:any){if(snap?.state){const recording=this.state.recording;this.state=snap.state;this.state.recording=recording;if(snap.now)this.offset=snap.now-Date.now();this.save()}}
 async init(){if(this.apiBase){if(!this.token){const r=await this.request('/api/session',{},'');this.token=r.token;this.platform.set(KEY+'-token',r.token)}this.apply(await this.request('/api/ledger'))}else {C.pick(this.state,this.now());this.save()}}
 pick(){const p=C.pick(this.state,this.now());this.save();return p}
 async command(action:string,payload:any){if(this.apiBase){const r=await this.request('/api/dispatch',{opId:'op-'+Date.now()+'-'+Math.random().toString(36).slice(2),action,...payload});this.apply(r.snapshot);return r.result}
  const s=this.state,t=this.now(),r=action==='accept'?C.accept(s,payload.assignmentId,t,payload.mode||'normal'):action==='reject'?C.refuse(s,payload.assignmentId,t):action==='handoff'?C.confirmHandoff(s,payload.assignmentId,payload,t):C.setPreferences(s,payload.preferences);
  this.save();return r;
 }
 async settle(input:any){if(this.apiBase){const r=await this.request('/api/settle',input);this.apply(r.snapshot);return r.result}
  const r=C.settle(this.state,input,this.now());this.save();return r
 }
 recording(enabled:boolean){this.state.recording=enabled;this.save()}
}
