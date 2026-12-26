import {sys} from 'cc';
import C from './RiderCore';
/** Set only to your own HTTPS API. Empty = offline development, never silently fall back from server mode. */
export const API_BASE='';
const KEY='rider-native-v1';
export class RiderService{
 state:any=C.restore(sys.localStorage.getItem(KEY)||'');
 private token=sys.localStorage.getItem(KEY+'-token')||'';
 private offset=0;now(){return Date.now()+this.offset}
 private save(){sys.localStorage.setItem(KEY,JSON.stringify(this.state))}
 private request(path:string,body?:any,token=this.token):Promise<any>{
  return new Promise((resolve,reject)=>{const x=new XMLHttpRequest();x.open(body===undefined?'GET':'POST',API_BASE+path);x.timeout=8000;
   if(token)x.setRequestHeader('Authorization','Bearer '+token);if(body!==undefined)x.setRequestHeader('Content-Type','application/json');
   x.onload=()=>{try{const v=JSON.parse(x.responseText);if(x.status<200||x.status>=300)reject(Error(v.error||'请求失败'));else resolve(v)}catch(e){reject(e)}};x.onerror=x.ontimeout=()=>reject(Error('连接失败，请重试'));x.send(body===undefined?null:JSON.stringify(body));
  })
 }
 private apply(snap:any){if(snap?.state){const recording=this.state.recording;this.state=snap.state;this.state.recording=recording;if(snap.now)this.offset=snap.now-Date.now();this.save()}}
 async init(){if(API_BASE){if(!this.token){const r=await this.request('/api/session',{},'');this.token=r.token;sys.localStorage.setItem(KEY+'-token',r.token)}this.apply(await this.request('/api/ledger'))}else {C.pick(this.state,this.now());this.save()}}
 pick(){const p=C.pick(this.state,this.now());this.save();return p}
 async command(action:string,payload:any){if(API_BASE){const r=await this.request('/api/dispatch',{opId:'op-'+Date.now()+'-'+Math.random().toString(36).slice(2),action,...payload});this.apply(r.snapshot);return r.result}
  const s=this.state,t=this.now(),r=action==='accept'?C.accept(s,payload.assignmentId,t):action==='reject'?C.refuse(s,payload.assignmentId,t):C.setPreferences(s,payload.preferences);
  this.save();return r;
 }
 async settle(input:any){if(API_BASE){const r=await this.request('/api/settle',input);this.apply(r.snapshot);return r.result}
  const r=C.settle(this.state,input,this.now());this.save();return r
 }
 recording(enabled:boolean){this.state.recording=enabled;this.save()}
}
