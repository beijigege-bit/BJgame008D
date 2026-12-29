import type {RideRun,Obstacle} from './RideRun';
import {BLOCK,roadSeparated,simLaneX,worldLaneX} from './Street';
import {gateIncidents,elderIncident,boxIncident,duckIncident,plotIncidentResult,dynamicRoadResult,trafficIncidents,trafficRoadResult,driverCutoffIncident,driverCutoffResult} from './RoadIncidents';
import type {Incident,TrafficKind} from './RoadIncidents';

export type District='estate'|'campus'|'country';
export const districtName={estate:'小区内路',campus:'园区内路',country:'郊区窄道'};
export function destination(place:string):District|undefined {
 if(/小区|公寓|社区|花园|住宅/.test(place))return 'estate';
 if(/园区|写字楼|大厦|中心|书房|科技园/.test(place))return 'campus';
 if(/郊|村|巷|乡/.test(place))return 'country';
 return undefined;
}
export const incidents=gateIncidents; // compatibility with map/editor checks
function seed(s:string){let h=17;for(const c of s)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return h}
export type Leg={area:District,entry:number,exit:number,place:string,incident?:Incident,done:boolean,opening:number,id:string,storyGate?:boolean};
export type HazardKind='elder'|'football'|'tipsy';
export type Hazard={id:string,kind:HazardKind,at:number,lane:number,side:number,done:boolean};
export type RoadOutcome={id:string,kind:'gate'|HazardKind|'box'|'duck'|'police'|TrafficKind|'driver',text:string,seconds:number,loss:number,violation:boolean,plotTitle?:string,visual?:string,cash?:number,safeChoice?:boolean};
export type Encounter={type:'gate'|'elder'|'box'|'duck'|TrafficKind|'driver',incident:Incident,at:number,place:string,id:string,leg?:Leg,hazard?:Hazard,traffic?:TrafficScene};
export type TrafficScene={kind:TrafficKind|'checkpoint';at:number;done:boolean;id:string};
export class RoadTrip {
 legs:Leg[]=[];
 hazards:Hazard[]=[];
 trafficScenes:TrafficScene[]=[];
 pending?:Encounter;
 // A real collision is never discarded simply because another story just
 // played. Its choice is queued separately from physical crossings.
 private deferred:Encounter[]=[];
 get hasDeferred(){return this.deferred.length>0}
 private seen(run:RideRun,id:string){return this.pending?.id===id||this.deferred.some(e=>e.id===id)||run.roadEvents.some(v=>v.id.startsWith(id+':'))}
 private request(run:RideRun,e:Encounter,physical=false){
  if(this.pending||this.seen(run,e.id))return false;
  if(run.canShowRoadPopup&&run.markUnexpected()){
   this.pending=e;return true;
  }
  if(!physical){this.deferred.push(e);return false}
  // Real junction/gate/pedestrian safety cannot be suspended retroactively.
  // In a forbidden popup window, execute the safe canonical choice, retain
  // the fixture and road record, and give non-modal HUD feedback.
  this.pending=e;
  const outcome=this.choose(run,0);
  if(outcome&&e.leg)e.leg.opening=1;
  return false;
 }
 presentDeferred(run:RideRun,parked=false){
  if(this.pending||!this.deferred.length||!(parked?run.canShowUnexpected:run.canShowRoadPopup)||!run.markUnexpected())return false;
  this.pending=this.deferred.shift()!;run.held=false;run.speed=0;return true;
 }
 flushDeferred(run:RideRun){
  // Only an expired/failed run can no longer display its queued story.
  // Preserve the actual incident with its deterministic safe outcome.
  while(!this.pending&&this.deferred.length){this.pending=this.deferred.shift();if(!this.choose(run,0)){this.pending=undefined;break}}
 }
 private key:string;
 private stopMergePoints:number[]=[];
 constructor(run:RideRun){
  const scale=run.worldScale;this.key=run.assignmentId+'|'+run.order.id+'|'+run.index;
  const stops=run.mode==='pair'?[{place:run.pairBase.place,end:run.firstStop},{place:run.order.place,end:run.order.distance}]:[{place:run.order.place,end:run.order.distance}];
  this.stopMergePoints=[...(run.mode==='pair'?[60,run.firstStop]:[]),run.order.distance].map(at=>at*scale-6);
  let last=0;
  for(const [i,stop] of stops.entries()){
   const begin=last,end=stop.end*scale,area=destination(stop.place);last=end;if(!area)continue;
   const ideal=begin+(end-begin)*(i?.54:.64);let entry=0,best=-Infinity;
   for(let at=BLOCK/2;at<end-32;at+=BLOCK){
    if(at<Math.max((this.legs[this.legs.length-1]?.exit||0)+BLOCK,begin+Math.max(i?27:80,(end-begin)*(i?.31:.48)))||at>begin+(end-begin)*.80)continue;
    const hazards=Math.min(...run.obstacles.map(o=>Math.abs(o.at*scale-at)));
    const stars=Math.min(...run.pickups.map(p=>Math.abs(p.at*scale-at)));
    const event=Math.abs(run.eventAt*scale-at);
    const score=(hazards>8&&stars>4&&event>16?32:0)+Math.min(hazards,15)*2+Math.min(stars,7)+Math.min(event,29)-.29*Math.abs(at-ideal);
    if(score>best){best=score;entry=at}
   }
   if(!entry)continue;
   const exit=i===stops.length-1?Infinity:BLOCK*(Math.ceil(end/BLOCK+.25)+.5);
   const first=run.index===0&&i===0;
   const clear=run.obstacles.every(o=>Math.abs(o.at*scale-entry)>8)&&run.pickups.every(p=>Math.abs(p.at*scale-entry)>4)&&Math.abs(run.eventAt*scale-entry)>16;
   // Gate-only scenarios. No pedestrians/football are randomly teleported to a checkpoint.
   // E05 is already a scripted gate-like encounter; avoid doubling gate dialogue for it.
   // Alternate three and four dispatches between gate opportunities.
   // A pair may use the second entrance only when the first was clear.
   const beat=run.index%7,slot=run.index>=5&&(beat===5||beat===2);
   // Offset the rotation after the E05 slot so its skipped story can still play.
   const variant=(Math.floor(run.index/7)*2+(beat===5?1:0)-Math.floor((run.index+1)/21))%gateIncidents.length;
   const incident=area!=='country'&&clear&&run.event.id!=='E05'&&(first||slot)&&!this.legs.some(l=>l.incident)
     ?gateIncidents[first?0:variant]:undefined;
   const done=run.distance*scale>=entry;
   this.legs.push({area,entry,exit,place:stop.place,incident,done,opening:done?1:0,id:'gate-'+i,storyGate:run.event.id==='E05'&&i===0&&area!=='country'});
  }
  this.planHazards(run);
  this.planTraffic(run);
 }
 private planHazards(run:RideRun){
  const pos=run.distance*run.worldScale,end=run.order.distance*run.worldScale;
  // First run focuses on the existing delivery/gate tutorial. Introduce independent hazards in turn.
  const n=run.index,h=seed(this.key+'|street'),kinds:HazardKind[]=['elder','football','tipsy'];
  // Rotate the three street actors between groups. Keep one quiet slot and
  // avoid stacking a second choice screen on a gate stop.
  const slot=n%4,group=Math.floor(n/4);
  const kind=slot===0?undefined:kinds[(slot-1+group)%3];
  if(kind==='elder'&&this.legs.some(l=>l.incident||l.storyGate))return;
  if(!kind)return;
  const reserved=[...run.obstacles.map(o=>o.at*run.worldScale),...run.pickups.map(o=>o.at*run.worldScale),run.eventAt*run.worldScale,...this.legs.map(l=>l.entry),...(run.mode==='pair'?[60*run.worldScale,run.firstStop*run.worldScale]:[])];
  // An encounter's visible approach needs room. Don't overlap an XP line,
  // authored obstacle, parking point, gate or existing story popup.
  const ideal=end*(.25+(h%29)/100),candidates:number[]=[];
  for(let a=42;a<end-48;a+=2){
   if(run.mode==='pair'&&Math.abs(a-run.firstStop*run.worldScale)<40)continue;
   if(reserved.some((v,i)=>Math.abs(a-v)<(i<run.obstacles.length?12:i<run.obstacles.length+run.pickups.length?8:23)))continue;
   if(kind!=='elder'&&!this.section(a)&&roadSeparated(a))continue;
   candidates.push(a);
  }
  if(!candidates.length)return;
  const beforeStory=run.index<4?candidates.filter(a=>a<run.eventAt*run.worldScale-23):[];
  let available=beforeStory.length?beforeStory:candidates;
  if(kind==='elder'){
   const pace=run.order.distance/run.timing.baseCoast*(1+run.timing.gain)*run.worldScale*1.10;
   const window=available.filter(a=>a-4>=pace*10.15&&Math.abs(a-4-run.eventAt*run.worldScale)>pace*5.25);
   if(window.length)available=window;
  }
  available.sort((a,b)=>Math.abs(a-ideal)-Math.abs(b-ideal));
  const movement=run.plotSeed?seed(run.plotKey+'|movement'):h;
  const at=available[0],lane=(movement>>>11)%3,side=(movement>>>15)%2?1:-1;
  this.hazards.push({id:'street-'+kind+'-0',kind,at,lane,side,done:pos>=at});
 }
 private planTraffic(run:RideRun){
  const scale=run.worldScale,at0=run.distance*scale,end=run.parkingAt*scale;
  const kinds:TrafficKind[]=['signal','zebra','turn','door'],kind=kinds[run.index%4];
  const points=[...run.obstacles.map(o=>o.at*scale),...run.pickups.map(o=>o.at*scale)];
  const events=[run.eventAt*scale,...this.legs.map(l=>l.entry),...this.hazards.map(h=>h.at),...(run.mode==='pair'?[60*scale,run.firstStop*scale]:[])];
  const candidates:number[]=[];
  for(let a=32;a<end-12;a+=1.5){
   if(this.section(a)||this.separated(a)||this.separated(a-3)||this.separated(a+3)||events.some(v=>Math.abs(a-v)<22))continue;
   if(points.some(v=>Math.abs(a-v)<7))continue;
   candidates.push(a);
  }
  // Urgent routes have shorter uninterrupted windows. Keep true junction
  // clearance and a minimum 4-unit gap, without rearranging their authored gates.
  if(!candidates.length)for(let a=24;a<end-10;a+=1){
   if(this.section(a)||this.separated(a)||this.separated(a-3)||this.separated(a+3)||events.some(v=>Math.abs(a-v)<16))continue;
   if(points.some(v=>Math.abs(a-v)<4))continue;
   candidates.push(a);
  }
  if(!candidates.length)return;
  const ideal=end*.40,pace=run.order.distance/run.timing.baseCoast*(1+run.timing.gain)*scale*1.10;
  const main=this.legs.find(l=>l.storyGate)?.entry;
  const popupAnchors=[main!==undefined?main-5.6:run.eventAt*scale,...this.legs.filter(l=>l.incident).map(l=>l.entry-5.6),...this.hazards.filter(h=>h.kind==='elder').map(h=>h.at-4)];
  const gap=a=>Math.min(...popupAnchors.map(v=>Math.abs(a-5-v)));
  // Prefer a real window even at the fastest electric pace; keep the
  // visible fixture on short tutorial routes if all authored beats are tight.
  const cost=a=>Math.abs(a-ideal)+4*Math.max(0,pace*10.15-(a-5))+3*Math.max(0,pace*5.25-gap(a));
  candidates.sort((a,b)=>cost(a)-cost(b));
  const at=candidates[0],id='traffic-'+kind+'-0';
  this.trafficScenes.push({kind,at,id,done:at0>=at||run.roadEvents.some(v=>v.id.startsWith(id+':'))});
  // A real roadside officer is visible on another clear street segment. A
  // legal rider passes without interruption; only actual motor exposure stops.
  const other=candidates.filter(v=>Math.abs(v-at)>30);
  if(!other.length)for(let x=30;x<end-12;x+=3){
   // Officer stands off the road, so this can use the protected section too.
   if(!this.section(x)&&Math.abs(x-at)>22&&events.every(v=>Math.abs(x-v)>13))other.push(x);
  }
  const checkpoint=other.sort((a,b)=>Math.abs(a-end*.67)-Math.abs(b-end*.67))[0];
  if(checkpoint!==undefined)this.trafficScenes.push({kind:'checkpoint',at:checkpoint,id:'traffic-checkpoint-0',done:at0>=checkpoint});
 }
 approachingTraffic(at:number){return this.trafficScenes.filter(h=>!h.done&&h.at>=at&&h.at-at<25).sort((a,b)=>a.at-b.at)[0]}
 trafficHint(at:number){const h=this.approachingTraffic(at);if(!h)return '';return {signal:'前方红灯 · 停车等候',zebra:'斑马线 · 减速礼让',turn:'汽车突然右转 · 保持距离',door:'前方车辆开门 · 保持距离',checkpoint:'前方交警 · 依法通行'}[h.kind]}
 trafficBlocksTraffic(at:number){return this.trafficScenes.some(h=>!h.done&&h.kind!=='checkpoint'&&Math.abs(h.at-at)<8)}
 /** Open a marked merging tile ahead of a real road terminus. The same
  * test drives street meshes and crossing rules; no invisible divider gap. */
 mergeTile(at:number){
  const center=Math.floor((at+BLOCK/2)/BLOCK)*BLOCK;
  return [...this.stopMergePoints,...this.legs.map(l=>l.entry-8)].some(point=>Math.abs(center-point)<=BLOCK/2+5);
 }
 separated(at:number){return roadSeparated(at)&&!this.mergeTile(at)}
 section(at:number){return this.legs.find(l=>at>=l.entry&&at<l.exit)}
 approach(at:number){return this.legs.find(l=>!l.done&&l.area!=='country'&&l.entry>at&&l.entry-at<32)}
 approachingHazard(at:number,range=24){return this.hazards.find(h=>!h.done&&h.at>=at&&h.at-at<range)}
 hazardHint(at:number,range=24){
  const h=this.approachingHazard(at,range);if(!h)return '';
  const prefix=h.at-at>=24?'星夜预警 · ':'';
  if(h.kind==='elder')return prefix+'奶奶过街 · 松手礼让';
  if(h.kind==='football')return prefix+'足球飞出！松手减速';
  return prefix+'醉汉摇晃 · 避开'+['左侧','中间','右侧'][h.lane];
 }
 /** Only choices stop the clock while reading. Road actors are checked by RideRun,
  * not by the renderer, and cannot charge the same point twice. */
 advance(at:number,previous=at,run?:RideRun){
  if(this.pending)return;
  for(const leg of this.legs){
   if(leg.done||leg.area==='country')continue;
   if(!leg.incident&&!leg.storyGate)leg.opening=Math.max(0,Math.min(1,(leg.entry-at-22)/-14));
   else if(leg.incident&&at>=leg.entry-5.6&&at<leg.entry&&previous<=leg.entry-5.6+.1){
    if(run)this.request(run,{type:'gate',incident:leg.incident,at:leg.entry,place:leg.place,id:leg.id,leg},true);return;
   }
   if(at>=leg.entry){leg.done=true;leg.opening=1}
  }
  for(const t of this.trafficScenes){
   if(t.done||at<t.at-5||at>t.at+.5||previous>t.at-5+.1)continue;
   if(t.kind==='checkpoint'){t.done=true;continue}
   if(run)this.request(run,{type:t.kind,incident:trafficIncidents[t.kind],at:t.at,place:'交通安全',id:t.id,traffic:t},true);return;
  }
  const h=this.hazards.find(h=>h.kind==='elder'&&!h.done&&at>=h.at-4&&at<h.at+.5&&previous<=h.at-4+.1);
  if(h&&run)this.request(run,{type:'elder',incident:elderIncident,at:h.at,place:'道路礼让',id:h.id,hazard:h},true);
  for(const other of this.hazards)if(other.kind==='elder'&&!other.done&&at>=other.at+.5)other.done=true;
 }
 /** Open a collision story only after RideRun has registered an actual impact.
  * Slot IDs survive pair checkpoints and prevent repeated modal interruptions. */
 collision(run:RideRun,o:Obstacle){
  const type=o.type==='box'?'box':o.type==='goose'?'duck':undefined;
  if(!type)return false;
  const id='collision-'+type+'-0';
  if(this.seen(run,id))return false;
  const e:Encounter={type,incident:type==='box'?boxIncident:duckIncident,at:o.at*run.worldScale,place:'碰撞奇遇',id};
  if(this.pending){this.deferred.push(e);return false}
  return this.request(run,e);

 }
 driverCollision(run:RideRun){
  const id='driver-cutoff-0';
  if(this.seen(run,id))return false;
  const e:Encounter={type:'driver',incident:driverCutoffIncident,at:run.distance*run.worldScale,place:'后车险情',id};
  run.held=false;
  if(this.pending){this.deferred.push(e);return false}
  if(this.request(run,e)){run.speed=0;return true}
  return false;
 }
 confirmStoryGate(){const l=this.legs.find(l=>l.storyGate&&!l.done);if(l)l.done=true}
 choose(run:RideRun,index:number){
  const p=this.pending;if(!p||p.leg?.done||p.hazard?.done||p.traffic?.done)return;
  const v=p.type==='driver'?driverCutoffResult(index,run.gearLevel,run.plotKey+'|'+p.id):p.traffic?trafficRoadResult(p.type as TrafficKind,index,run.gearLevel,run.plotKey+'|'+p.id):plotIncidentResult(p.incident,index,run.gearLevel,run.plotKey+'|'+p.id);if(!v)return;
  if(p.leg)p.leg.done=true;
  if(p.hazard)p.hazard.done=true;
  if(p.traffic)p.traffic.done=true;
  this.pending=undefined;
  const outcome:RoadOutcome={...v,id:p.traffic||p.type==='driver'?v.id:p.id+':'+v.id,kind:p.type,text:v.text};
  run.applyRoadOutcome(outcome);run.held=false;run.speed=0;
  return outcome;
 }
 /** At the crossing point use the actual interpolated lateral position and speed.
  * The chasing child crosses the bike path. A high-speed pass forces a stop.
  * Tipsy pedestrian occupies a deterministic lane, not an invisible random hitbox. */
 dynamic(run:RideRun,previous:number,at:number,priorX:number,priorSpeed:number){
  for(const h of this.hazards){
   if(h.done||h.kind==='elder'||h.at>at||h.at<previous)continue;
   h.done=true;const k=at>previous?(h.at-previous)/(at-previous):1;
   const x=priorX+(run.x-priorX)*k,speed=priorSpeed+(run.speed-priorSpeed)*k;
   const bad=h.kind==='football'?(run.held||speed>17.5):Math.abs(x-simLaneX(h.lane))<1.45;
   run.applyRoadOutcome(dynamicRoadResult(h.kind,bad));
   return;
  }
 }
 /** Actor progress is tied to the same crossing coordinate as collision. */
 hazardPose(h:Hazard,actor:'grandma'|'child'|'football'|'tipsy',pos:number){
  const approach=h.at-pos,phase=Math.max(0,Math.min(1,(24-approach)/24));
  let lat=h.side*3.6;
  if(actor==='football')lat=h.side*(3.5-7.1*Math.min(1,phase*1.35));
  else if(actor==='child')lat=h.side*(3.7-3.7*Math.max(0,(phase-.27)/.73));
  else if(actor==='tipsy')lat=h.side*3.6+( worldLaneX(h.lane)-h.side*3.6)*phase;
  else lat=h.side*(3.6-3.2*phase);
  return {at:h.at+(actor==='football'?-1:0),lat,visible:!h.done&&approach<48&&approach>-5,phase};
 }
}
