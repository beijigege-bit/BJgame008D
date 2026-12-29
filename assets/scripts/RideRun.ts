import C from './RiderCore';
import {climateFor} from './RiderClimate';
import {equipmentProfile,shockRelief} from './RiderEquipmentTraits';
import type {EquipmentProfile} from './RiderEquipmentTraits';
import type {ThemeId} from './RiderThemes';
import {RESCUE_SECONDS,RESCUE_QUALITY} from './RiderOrderAds';
import type {RescueKind} from './RiderOrderAds';
import {SIM_LANE,MOTOR_LANE,MOTOR_WORLD_X,WRONG_LANE,WRONG_WORLD_X,limitLane,limitRideX,limitTravelX,simLaneX,travelSimX,travelWorldX,travelSimFromWorld,roadSeparated} from './Street';
import {actorPose} from './CityMotion';
import type {StreetActor} from './CityMotion';
import {TrafficPhysics} from './TrafficPhysics';
import {RoadTrip} from './RoadTrip';
import {FEEL,LaneTransition,damp,isFeelPilot,feelGateHit} from './RideFeel';
import type {RoadOutcome} from './RoadTrip';
import {policeRoadResult} from './RoadIncidents';
export type Obstacle={at:number;lane:number;type:string;hit:boolean;gateId?:string};
export type ExperiencePickup={id:string;at:number;lane:number;passed:boolean;collected:boolean};
export type PilotGate={id:string;at:number;lane:number;kind:'single'|'double'|'slow';type:string;passed:boolean};
type PilotPlan={stage:number;name:string;fast:number;coast:number;deadline:number;eventAt:number;parkingAt:number;worldScale:number;gates:PilotGate[]};

export type GateFeedback={kind:'safe'|'slow'|'impact';combo:number;loss:number;milestone:boolean;precision?:boolean;seconds?:number};
export class RideRun {
 impact?:Obstacle;
 pickups:ExperiencePickup[]=[];
 pickedThisFrame:ExperiencePickup[]=[];
 pickupChainThisFrame=0;
 pickupChainFor(pickup:ExperiencePickup){
  const group=/^xp-(\d+)-(\d+)$/.exec(pickup.id);let chain=1;
  if(group){
   // Inserted stars retain the old IDs/coordinates. Sound order follows
   // real road order, so missing any intervening pickup restarts at pitch 1.
   const prior=this.pickups.filter(v=>v.id.startsWith('xp-'+group[1]+'-')&&v.at<pickup.at).sort((a,b)=>b.at-a.at);
   for(const v of prior){if(!v.collected)break;chain++}
  }
  return Math.min(5,chain);
 }
 private laneTransition=new LaneTransition();
 legacyFeel=false;get feelTrial(){return !this.legacyFeel&&isFeelPilot(this.index,this.mode)}
 get experience(){return this.pickups.filter(p=>p.collected).length}
 distance=0;time:number;quality=100;speed=15;held=false;
 // The one-use protection affects real food quality only; never legal/safety outcomes.
 spillFilm=false;spillFilmUsed=false;lastFoodLoss=0;filmAbsorbed=0;
 adRescue:RescueKind|''='';rescueApplied=false;rescueExtra=0;rescueKind:RescueKind|''='';
 get rescueAvailable():RescueKind|''{
  if(this.rescueApplied)return '';
  const needed=this.quality<=0&&this.expired?'both':this.quality<=0?'quality':this.expired?'time':'';
  return !this.adRescue||this.adRescue==='both'||needed===this.adRescue?needed:'';
 }
 applyAdRescue(kind:RescueKind){
  const needed=this.rescueAvailable;
  if(!needed||this.rescueApplied||this.adRescue&&this.adRescue!==kind||kind!=='both'&&kind!==needed)return false;
  this.adRescue=kind;this.rescueApplied=true;this.rescueKind=needed;
  if(needed==='time'||needed==='both'){this.rescueExtra=RESCUE_SECONDS;this.time+=RESCUE_SECONDS}
  if(needed==='quality'||needed==='both')this.quality=RESCUE_QUALITY;
  this.finished=false;this.held=false;this.speed=0;return !this.expired&&this.quality>0;
 }
 get filmAvailable(){return this.spillFilm&&!this.spillFilmUsed}
 private absorbFoodDamage(loss:number,min=0){
  const before=this.quality;this.filmAbsorbed=0;
  if(loss>0&&before>min&&this.filmAvailable){this.spillFilmUsed=true;this.filmAbsorbed=Math.min(before-min,loss)-Math.min(before-min,loss*.5);loss*=.5;}
  this.quality=Math.max(min,before-Math.max(0,loss));this.lastFoodLoss=before-this.quality;
  return this.lastFoodLoss;
 }
 private _lane=1;private _x=0;
 get lane(){return this._lane}set lane(v:number){
  if(v===WRONG_LANE){if(this._lane===MOTOR_LANE||this._lane===WRONG_LANE)this._lane=WRONG_LANE;return}
  if(v===MOTOR_LANE){if(this._lane<=MOTOR_LANE||this.motorEntryAllowed)this._lane=MOTOR_LANE;return}
  if(this._lane===WRONG_LANE){this._lane=MOTOR_LANE;return}
  if(this._lane===MOTOR_LANE&&!this.motorCrossingOpen)return;
  this._lane=limitLane(v);
 }
 get x(){return this._x}set x(v:number){this._x=this.trip&&!this.trip.section(this.distance*this.worldScale)?limitTravelX(v):limitRideX(v)}
 private motorViolation=false;
 private wrongViolation=false;
 rideViolations={motorLane:0,motorCollision:0,wrongWay:0};
 private trafficClock=0;
 private trafficPhysics=new TrafficPhysics();
 private chargedFront=new Set<string>();
 motorPose(actor:StreetActor,time:number,at:number){return this.trip?this.trafficPhysics.pose(actor,time,at):actorPose(actor,time,at)}
 get trafficVehicles(){return this.trafficPhysics.vehicles}
 private motorImpactFor=0;
 // Popup pacing uses actual unpaused run time, separate from delivery
 // seconds which also include simulated penalties/choice costs.
 liveSeconds=0;lastUnexpectedAt=-Infinity;
 private motorExposure=0;
 private policePending=false;
 private policeShown=false;
 private policeAnchor?:number;
 get canShowUnexpected(){return this.liveSeconds>=10-1e-7&&this.liveSeconds-this.lastUnexpectedAt>5+1e-7}
 markUnexpected(){if(!this.canShowUnexpected)return false;this.lastUnexpectedAt=this.liveSeconds;return true}
 get fastestRate(){return this.cruiseRate*(1+this.boostGain)}
 // Retain the main authored story's moment; optional choices shouldn't
 // reserve the popup window when the next compulsory story is imminent.
 get canShowRoadPopup(){
  if(!this.canShowUnexpected||this.policePending)return false;
  if(!this.eventStarted&&this.eventAt>=this.distance&&this.eventAt-this.distance<=this.fastestRate*5.25)return false;
  if(!this.eventStarted&&this.distance>=this.eventAt)return false;
  return true;
 }
 get policeAheadAt(){
  if(this.policeAnchor===undefined||(!this.policePending&&this.motorExposure<3-1e-7))return undefined;
  return Math.max(this.distance*this.worldScale+8,this.policeAnchor);
 }

 private get motorExposed(){return this.x< -SIM_LANE-1e-6}
 /** Actual district or parking termination, not the reusable scenery seam. */
 get motorMergeAt(){
  const at=this.distance*this.worldScale;
  if(!this.trip||this.trip.section(at))return Infinity;
  const district=this.trip.legs.find(l=>l.entry>at)?.entry;
  return Math.min(this.targetStop*this.worldScale-6,district===undefined?Infinity:district-8);
 }
 get motorRemaining(){return this.motorMergeAt-this.distance*this.worldScale}
 get motorCrossingOpen(){
  if(!this.trip)return false;
  const at=this.distance*this.worldScale;
  if(this.trip.section(at))return false;
  // Physical longitudinal clearance before and after a 180ms lane change.
  const advance=this.motorWaiting?0:this.cruiseRate*(1+this.boostGain)*this.worldScale*.24;
  for(let d=-2;d<=advance+2;d+=1)if(this.trip.separated(at+d)||this.trip.section(at+d))return false;
  return !this.trip.separated(at+advance+2)&&!this.trip.section(at+advance+2);
 }
 get motorEntryAllowed(){return this.motorRemaining>14&&this.motorCrossingOpen&&this.motorImpactFor<=0}
 get motorWaiting(){return (this.lane<=MOTOR_LANE||this.motorExposed)&&this.motorRemaining<=1e-6&&Number.isFinite(this.motorRemaining)}
 get motorHint(){
  if(this.policePending)return '交警已拦停 · 等待临检处理';
  if(this.policeAheadAt!==undefined)return '前方交警 · '+Math.max(0,5-this.motorExposure).toFixed(1)+'秒内安全回道';
  if(this.motorWaiting)return '合流处停车 · 请向右切道';
  if(this.motorImpactFor>0)return '车辆碰撞 · 松手减速，安全回道';
  if(this.trafficPhysics.blocked)return '前车阻挡 · 松手跟车，安全切道';
  if(this.trafficPhysics.rearWarning)return '后方快车 · 保持距离，安全回道';
  if(this.lane===WRONG_LANE||travelWorldX(this.x)<-5.74)return this.motorRemaining<=14?'逆行违规 · 请连续向右回道':'逆行危险 · 对向来车，请右切回道';
  if(this.lane<=MOTOR_LANE||this.motorExposed){
   return this.motorRemaining<=14?'前方合流 · 向右回非机动车道':this.motorCrossingOpen?'机动车道违规 · 请向右回道':'违规占道 · 隔离段内禁止横切';
  }
  if(this.boundaryFor>0&&this.boundarySide<0&&!this.motorEntryAllowed)return '前方隔离栏/合流 · 保持非机动车道';
  return '';
 }
 /** Time on the actual motor carriageway, not requested lane, speed or
  * distance. Police warning at 3s, enforcement at 5s. Returning physically
  * to the bike lane clears uninterrupted exposure, including wrong-way. */
 private exposePolice(dt:number,priorX:number){
  if(this.roadEvents.some(v=>v.kind==='police')||this.policePending)return;
  const a=travelWorldX(priorX),b=travelWorldX(this.x),threshold=-2.5;
  if(b>=threshold){this.motorExposure=0;this.policeAnchor=undefined;return}
  const fraction=a<threshold?1:Math.max(0,Math.min(1,(threshold-b)/(a-b)));
  this.motorExposure+=Math.max(0,dt)*fraction;
  if(this.motorExposure>=3-1e-7&&this.policeAnchor===undefined)this.policeAnchor=this.distance*this.worldScale+28;
  if(this.motorExposure>=5-1e-7)this.interceptPolice();
 }
 interceptPolice(){
  if(this.roadEvents.some(v=>v.kind==='police')||this.policePending||travelWorldX(this.x)>=-2.5||this.motorExposure<5-1e-7)return false;
  this.applyRoadOutcome(policeRoadResult());this.policePending=true;this.policeShown=false;this.held=false;this.speed=0;return true;
 }
 private presentPolice(){
  if(!this.policePending)return false;
  if(this.policeShown)return true;
  if(!this.markUnexpected())return false;
  this.policeShown=true;this.held=false;this.speed=0;return true;
 }
 acknowledgePolice(){
  if(!this.policePending||!this.policeShown)return false;
  this.policePending=false;this.policeShown=false;this.policeAnchor=undefined;this.motorExposure=0;return true;
 }
 private presentMain(){
  if(this.eventStarted||!this.markUnexpected())return false;
  this.eventStarted=true;this.held=false;return true;
 }
 private updateMotor(priorX:number){
  const x0=travelWorldX(priorX),x1=travelWorldX(this.x);
  if(Math.min(x0,x1)< -2.50&&!this.motorViolation){this.motorViolation=true;this.violations++;this.rideViolations.motorLane++;this.combo=0}
  if(Math.min(x0,x1)<-5.74&&!this.wrongViolation){this.wrongViolation=true;this.violations++;this.rideViolations.wrongWay++;this.combo=0}
  if(x1>=-5.74&&this.lane!==WRONG_LANE)this.wrongViolation=false;
  if(this.motorExposed||priorX< -SIM_LANE-1e-6)this.combo=0;
  if(this.x>=-SIM_LANE-1e-5&&this.lane>MOTOR_LANE)this.motorViolation=false;
 }
 private trafficVisible(a:StreetActor,at:number){
  const margin=a.id==='delivery-van'||a.id==='van-teal'?5:4;
  return !this.trip?.trafficBlocksTraffic(at)&&!this.trip?.legs.some(l=>at>=l.entry-margin&&at<l.exit+margin);
 }
 private dividerClear(x:number,at:number){
  // At a physical barrier the rider must already be entirely on either
  // side; a delayed lane change is held before the posts, not auto-teleported.
  if(x>=-1.55||x<=-3.78)return true;
  return !this.trip?.section(at+2)&&!this.trip?.separated(at+2)&&!this.trip?.separated(at-2);
 }
 private boundaryFor=0;private boundarySide=0;
 get boundaryHint(){return this.boundaryFor>0?(this.boundarySide<0?(this.motorEntryAllowed?'机动车道边缘 · 注意来车':'骑行道边界 · 禁止驶入机动车道'):'骑行道边界 · 请在车道内行驶'):''}

 eventDone=false;eventStarted=false;good=false;violations=0;finished=false;obstacles:Obstacle[]=[];
 eventAt:number;eventDelay=0;eventResult?:{id:string;action:number;text:string;good:boolean;violation:boolean;quality:number;tag:string;seconds?:number;cash?:number;plotTitle?:string;visual?:string;safeChoice?:boolean};parkedAt?:'first'|'final';stopLane:number;gear:any;order:any;event:any;assignmentId:string;index:number;tag='';message='';
 pilot?:PilotPlan;worldScale=.72;combo=0;bestCombo=0;safeGates=0;rideSeconds=0;eventSeconds=0;stumble=0;
 feedback?:GateFeedback;private messageFor=0;
 mode:'normal'|'urgent'|'pair'='normal'; firstStop=0; firstDelivered=false; firstQuality=0; pairBase:any;pairSecond:any; bonus=0; private handoffWaiting=false; secondPicked=false; private pickupWaiting=false;
 private readonly cruiseRate:number;
 private readonly boostGain:number;
 timing:{version:number;coast:number;fast:number;gain:number;deadline:number;grace:number;baseCoast:number;speedFactor:number};
 gearLevel:number;vehicleLevel:number;equipmentTheme:ThemeId;profile:EquipmentProfile;plotSeed:string;get plotKey(){return this.assignmentId+'|'+this.order.id+'|'+this.index+(this.plotSeed?'|'+this.plotSeed:'')}trip?:RoadTrip;roadEvents:RoadOutcome[]=[];roadThisFrame?:RoadOutcome;
 constructor(p:any,xp:number){
  this.order=p.order;this.event=p.event;this.index=p.index;this.assignmentId=p.assignmentId;this.plotSeed=p.plotSeed||'';this.mode=p.mode||'normal';this.firstStop=p.firstStop||0;this.pairBase=p.base;this.pairSecond=p.secondary;this.bonus=p.bonus||0;
  const d=C.gearFor(xp),vehicle=C.rideGear(p,xp);this.gearLevel=d;this.vehicleLevel=vehicle;this.equipmentTheme=C.rideTheme(p,xp);
  this.eventAt=p.order.distance*.57;this.stopLane=(p.index+2)%3;
  const plan=C.routePlan(p.order,p.index,vehicle);this.timing=plan.timing;this.profile=equipmentProfile(vehicle,this.equipmentTheme,p,climateFor(p),this.timing.deadline);this.gear={...C.GEAR[d],steady:this.profile.steady};this.time=this.timing.deadline;this.cruiseRate=p.order.distance/this.timing.coast;this.boostGain=this.timing.gain;
  this.obstacles=plan.obstacles;
  this.pickups=plan.pickups.map((v:any)=>({...v,passed:false,collected:false}));
  if('pilot' in plan&&plan.pilot){
   this.pilot={...plan.pilot,gates:plan.pilot.gates.map((g:any)=>({...g,passed:false}))};
   this.time=this.timing.deadline;this.eventAt=this.pilot.eventAt;this.worldScale=this.pilot.worldScale;
  }
  if(C.eventPhase(this.event)==='parked')this.eventAt=this.mode==='pair'?this.firstStop:this.order.distance;
  this.spillFilm=p.spillFilm===true;this.adRescue=['time','quality','both'].includes(p.adRescue)?p.adRescue:'';
  if(this.mode==='pair'&&p.checkpoint){
   const c=p.checkpoint;this.spillFilmUsed=c.spillFilmUsed===true;this.rescueApplied=!!this.adRescue&&c.rescueApplied===true;this.rescueKind=this.rescueApplied?(c.rescueKind||this.adRescue):'';this.rescueExtra=this.rescueApplied&&['time','both'].includes(this.rescueKind)?RESCUE_SECONDS:0;this.distance=c.distance;this.rideSeconds=c.rideSeconds;this.time=this.timing.deadline-this.rideSeconds+this.rescueExtra;this.quality=c.quality;this.liveSeconds=Number.isFinite(c.liveSeconds)?c.liveSeconds:c.rideSeconds;this.lastUnexpectedAt=Number.isFinite(c.lastUnexpectedAt)?c.lastUnexpectedAt:this.liveSeconds;this.roadEvents=Array.isArray(c.roadEvents)?c.roadEvents.slice():[];
   this.secondPicked=true;this.firstDelivered=true;this.firstQuality=c.quality;this.combo=c.combo||0;this.bestCombo=c.bestCombo||0;this.safeGates=c.safeGates||0;this.eventStarted=this.eventDone=true;this.good=c.good;this.violations=c.violations;this.rideViolations=C.rideViolationCounts(c.rideViolations);this.eventResult=C.eventOutcomeById(this.event,c.eventResultId,d,this.plotKey)||undefined;this.tag=this.eventResult?.tag||'';
   this.lane=1;this.x=0;this.obstacles.forEach(o=>{if(o.at<=this.distance)o.hit=true});
   this.pilot?.gates.forEach(g=>{if(g.at<=this.distance)g.passed=true});
   const ids=new Set(c.experienceIds);this.pickups.forEach(p=>{if(p.at<=this.distance){p.passed=true;p.collected=ids.has(p.id)}});
  }
 }
 /** The playable Cocos entry enables one deterministic trip, also used by tests.
  * No extra world-only state can change timer or outcome. */
 enableRoadTrip(){
  if(this.trip)return this.trip;
  this.trip=new RoadTrip(this);
  const gate=this.trip.legs.find(l=>l.storyGate&&!l.done);
  if(gate)this.eventAt=(gate.entry-5.6)/this.worldScale;
  return this.trip;
 }
 get roadFeedback(){return this.messageFor>0&&this.message.includes('耗时')?this.message:''}
 // Remaining time after cruising to delivery, excluding future surprises.
 get projection(){return this.time-(this.order.distance-this.distance)/this.cruiseRate}
 get boostNeeded(){
  if(this.projection>=-1e-6)return 0;
  return -this.projection/this.boostGain+.2*Math.max(0,(25-this.speed)/10);
 }
 get paceHint(){
  if(this.overtime)return '已超时 '+this.overtime+' 秒';
  if(this.projection>=-1e-6)return '余量 '+Math.max(0,this.projection).toFixed(1)+' 秒';
  const pos=this.distance*this.worldScale;
  const clear=!this.trip?.approachingHazard(pos)&&!this.trip?.approach(pos)&&!this.nearingFirstStop&&
    !this.stumble&&!this.obstacles.some(o=>!o.hit&&(o.type==='bump'||o.lane===this.lane)&&o.at*this.worldScale-pos<24);
  const room=(this.parkingAt-this.distance)/(this.cruiseRate*(1+this.boostGain));
  return clear&&room>=this.boostNeeded?'需加速约 '+(Math.ceil(this.boostNeeded*10)/10).toFixed(1)+' 秒':
      '预计晚 '+(Math.ceil(-this.projection*10)/10).toFixed(1)+' 秒';
 }
 get overtime(){return Math.max(0,Math.ceil(-this.time+this.rescueExtra-1e-6))}
 get expired(){return this.time<=-this.timing.grace}
 /** Current known deductions, not a guarantee of final settlement. No
  * incomplete charge while the ride can still be delivered successfully. */
 get deductionPreview(){return C.deductionBreakdown({quality:this.quality,violations:this.violations,complete:true,lateSeconds:this.overtime,risk:this.gear.risk,eventTitle:this.event.title,outcome:this.eventResult,roadEvents:this.roadEvents,rideViolations:this.rideViolations}) as {id:string,label:string,detail:string,amount:number}[]}
 applyRoadOutcome(v:RoadOutcome){
  if(this.roadEvents.some(x=>x.id===v.id))return false;
  this.roadEvents.push(v);this.roadThisFrame=v;this.time-=v.seconds;this.rideSeconds+=v.seconds;
  const before=this.quality;this.absorbFoodDamage(v.loss);
  if(v.violation)this.violations++;this.held=false;this.speed=Math.min(this.speed,15);
  this.message=(v.plotTitle||v.text)+' · 耗时 '+v.seconds+'s'+(v.cash?' · 模拟'+(v.cash>0?'奖励 +':'赔付 ')+v.cash:'');this.messageFor=3;
  if(v.loss){this.combo=0;this.stumble=.6;this.feedback={kind:'impact',combo:0,loss:Math.ceil(before-this.quality),milestone:false};this.impact={at:this.distance,lane:this.lane,type:'road',hit:true}}
  return true;
 }
 get parkingAt(){return this.pilot?.parkingAt??this.order.distance-65}
 get nearingFirstStop(){return this.mode==='pair'&&!this.firstDelivered&&this.distance>=this.firstStop-38}
 get targetStop(){return this.mode==='pair'&&!this.secondPicked?60:this.mode==='pair'&&!this.firstDelivered?this.firstStop:this.order.distance}
 get targetLane(){return this.mode==='pair'&&!this.firstDelivered?1:this.stopLane}
 get nextGate(){return this.pilot?.gates.find(g=>!g.passed&&g.at>=this.distance)}
 get phase(){
  if(!this.pilot)return '';
  if(this.mode==='pair'&&!this.secondPicked)return '顺路取第二单';
  if(this.nearingFirstStop)return '第一站停靠';
  if(this.distance>=this.parkingAt)return '安全停靠';
  if(this.mode==='pair')return this.firstDelivered?'第二单配送':'两单顺路配送';
  if(this.mode==='urgent')return '高价急单';
  if(this.eventDone)return this.pilot.stage===3?'雨后挑战':'连续避障';
  if(this.distance>=this.order.distance*.13)return this.pilot.stage>3?this.pilot.name:(this.pilot.stage===2?'施工绕行':'交错切道');
  return '热身出发';
 }
 get warningRange(){return this.profile.earlyWarning?64:42}
 get hazardRange(){return this.profile.earlyWarning?44:24}
 get pilotHint(){
  if(this.parkedAt)return this.trip?.hasDeferred?'已停稳 · 等待处理先前奇遇':'已停稳 · 准备交付';
  if(!this.pilot)return '';
  if(this.mode==='pair'&&!this.secondPicked&&this.distance>=24)return '前方第二家店 · 安全取餐';
  if(this.nearingFirstStop)return this.lane===1?'第一站 · 松手停靠':'第一站 · 切至中间绿区';
  if(this.distance>=this.parkingAt)return this.lane===this.stopLane?'松手减速 · 绿区停靠':(this.lane<this.stopLane?'向右':'向左')+'切道 · 绿区停车';
  const g=this.nextGate;
  if(g&&(g.at-this.distance)*this.worldScale<this.warningRange){
   const prefix=this.profile.earlyWarning&&(g.at-this.distance)*this.worldScale>=42?'星夜预警 · ':'';
   if(g.kind==='slow')return prefix+'减速带 · 松手慢行';
   const dir=this.lane===g.lane?'保持车道':this.lane<g.lane?'向右切道':'向左切道';
   return prefix+(g.type==='barrier'||g.type==='cart'?'施工绕行':g.type==='water'?'避开积水':'前方障碍')+' · '+dir;
  }
  if(this.messageFor>0)return this.message;
  return this.distance<this.order.distance*.13?'跟随经验星 · 滑动切道':'跟随绿色指引，保持餐品平稳';
 }
 shift(dir:number){
  if(!Number.isFinite(dir)||dir===0)return false;
  const before=this.lane;this.lane=before+Math.sign(dir);
  if(before===WRONG_LANE&&dir<0)this._lane=WRONG_LANE;
  if(this.lane===before){this.boundarySide=Math.sign(dir);this.boundaryFor=1.4;return false}
  this.boundaryFor=0;return true;
 }
 private safe(kind:'safe'|'slow',gate=false,precision=false){
  if(!this.pilot||this.motorExposed||this.lane<=MOTOR_LANE)return;
  this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);if(gate)this.safeGates++;
  this.feedback={kind,combo:this.combo,loss:0,milestone:[3,5,10,15].includes(this.combo),precision:gate&&precision};
  this.message=kind==='slow'?'平稳通过 · 安全连击':'安全通过 · 连击 +1';this.messageFor=1;
 }
 private hit(o:Obstacle){
  this.impact=o;
  let loss=({water:10,bump:14,goose:7,cone:9,box:9,barrier:11,cart:12,motor:18}[o.type]||9)*this.order.fragility*(1-this.gear.steady)*(this.held?1.25:.65);
  // Harder pilot stages keep serious mistakes meaningful even after a sturdier bag unlocks.
  if(this.pilot){const floor=this.pilot.stage<=3?[5,7,9][this.pilot.stage-1]:Math.min(9,6+Math.floor((this.pilot.stage-4)/7));loss=Math.max(loss,floor*(this.held?1.4:1));}
  const relief=shockRelief(this.profile,o.type,this.held,this.distance/this.order.distance);loss*=relief.factor;
  const previous=this.quality;this.absorbFoodDamage(loss);
  this.time-=2;this.rideSeconds+=2;
  this.message=o.type==='goose'?'紧急刹停，确认鸭子安全':'餐品晃动，松开加速';
  if(this.trip?.collision(this,o)){this.held=false;this.speed=0;}
  this.combo=0;this.stumble=this.feelTrial?FEEL.impactRecover:.5;this.speed=Math.min(15,this.speed);this.messageFor=1.2;
  this.message+=' · 耗时 2s';if(relief.label)this.message=relief.label+' · 餐损减免 '+Math.round((1-relief.factor)*100)+'% · 耗时 2s';
  if(this.pilot||o.type==='motor'){
   this.feedback={kind:'impact',combo:0,loss:Math.max(1,Math.round(previous-this.quality)),milestone:false,seconds:2};
  }
 }
 tick(dt:number,trafficTime=this.trafficClock):'police'|'event'|'road'|'pickup'|'handoff'|'complete'|'failed'|'running' {
  this.impact=undefined;this.pickedThisFrame=[];this.pickupChainThisFrame=0;this.feedback=undefined;this.roadThisFrame=undefined;
  if(this.finished)return 'failed';
  if(this.pickupWaiting)return 'pickup';
  if(this.handoffWaiting)return 'handoff';
  if(this.eventStarted&&!this.eventDone)return 'event';
  if(this.trip?.pending)return 'road';
  if(this.policePending){
   if(this.presentPolice())return 'police';
   // Enforcement occurred at 5s already. Hold safely while the popup
   // cadence finishes; the canonical police delay has already been billed.
   this.liveSeconds+=Math.max(0,Math.min(.1,dt));this.held=false;this.speed=0;
   return this.presentPolice()?'police':'running';
  }
  if(this.parkedAt){
   if(this.quality<=0||this.expired){this.trip?.flushDeferred(this);this.finished=true;return 'failed'}
   if(!this.eventStarted){
    this.liveSeconds+=Math.max(0,Math.min(.1,dt));
    return this.presentMain()?'event':'running';
   }
   if(this.trip?.hasDeferred){
    this.liveSeconds+=Math.max(0,Math.min(.1,dt));
    if(this.trip.presentDeferred(this,true))return 'road';
    return 'running';
   }
   if(this.parkedAt==='first'){this.handoffWaiting=true;return 'handoff'}
   this.finished=true;return 'complete';
  }
  // A stopped road choice already included the restart in its quoted time.
  // Stay at rest throughout the modal, then resume at cruise on the first live frame.
  if(this.speed===0&&!this.stumble)this.speed=15;
  const priorDistance=this.distance,priorX=this.x,priorSpeed=this.speed;
  dt=Math.max(0,Math.min(.1,dt));
  this.liveSeconds+=dt;
  this.messageFor=Math.max(0,this.messageFor-dt);this.boundaryFor=Math.max(0,this.boundaryFor-dt);this.motorImpactFor=Math.max(0,this.motorImpactFor-dt);this.trafficClock=trafficTime+dt;
  if(!this.messageFor&&!this.pilot)this.message='';
  const target=this.stumble>0?12:this.held?25:15;
  this.stumble=Math.max(0,this.stumble-dt);
  if(this.feelTrial)this.speed=damp(this.speed,target,dt,target>this.speed?FEEL.boostTau*this.profile.boost:FEEL.brakeTau*this.profile.brake);
  else this.speed+=(target-this.speed)*Math.min(1,dt*5);
  // The 15–25 gauge interpolates between the route's cruising and boosted paces.
  const rate=this.cruiseRate*(1+this.boostGain*(this.speed-15)/10);
  // Spend only the fraction of a frame up to the stop. This keeps the
  // delivery clock independent of frame rate, including both pair stops.
  const mustMerge=this.lane<=MOTOR_LANE||this.motorExposed;
  const mergeStop=mustMerge?this.motorMergeAt/this.worldScale:Infinity;
  const stop=Math.min(this.targetStop,mergeStop);
  const moving=Math.min(dt,Math.max(0,stop-this.distance)/rate);
  const desiredDistance=Math.min(stop,this.distance+rate*moving);
  const motorTransition=this.motorExposed||this.lane<=MOTOR_LANE||priorX< -SIM_LANE-1e-6;
  const targetX=this.feelTrial||motorTransition?this.laneTransition.step(this.x,travelSimX(this.lane),dt,motorTransition,motorTransition?1:this.profile.shift):this.x+(simLaneX(this.lane)-this.x)*Math.min(1,dt*10);
  let blocked=false;
  if(this.trip){
   const step=this.trafficPhysics.step(priorDistance*this.worldScale,desiredDistance*this.worldScale,travelWorldX(priorX),travelWorldX(targetX),dt,trafficTime,(a,at)=>this.trafficVisible(a,at),(x,at)=>this.dividerClear(x,at));
   this.distance=Math.abs(step.at-desiredDistance*this.worldScale)<1e-7?desiredDistance:step.at/this.worldScale;this.x=Math.abs(step.x-travelWorldX(targetX))<1e-7?targetX:travelSimFromWorld(step.x);blocked=step.blocked;
   for(const id of this.chargedFront)if(!step.contacts.includes(id))this.chargedFront.delete(id);
   // Coasting naturally matches the front vehicle's pace; it is not a
   // crash or fine. Boosting into the same solid vehicle once does count.
   const rearFault=step.impacts.find(v=>v.type==='rear'&&v.overspeed);
   const impact=rearFault||step.impacts.find(v=>v.type!=='front'||this.held&&!this.chargedFront.has(v.actor.id))||
    (this.held&&step.frontBlock&&!this.chargedFront.has(step.frontBlock.id)?{type:'front' as const,actor:step.frontBlock,overspeed:false}:undefined);
   if(impact&&this.motorImpactFor<=0){
    if(impact.type==='front')this.chargedFront.add(impact.actor.id);
    // Rear-end contact from an actual overspeeding NPC is driver-caused;
    // normal rear braking never adds an arbitrary rider fault. Front/side
    // contact and wrong-way head-on remain existing rider collision rules.
    if(impact.type!=='rear'){this.violations++;this.rideViolations.motorCollision++}
    this.hit({at:this.distance,lane:this.lane,type:'motor',hit:true});this.held=false;this.motorImpactFor=2.2;
   }
   if(rearFault)this.trip.driverCollision(this);
  }else{this.distance=desiredDistance;this.x=targetX}
  if(stop-this.distance<1e-7)this.distance=stop;
  const waiting=mustMerge&&Number.isFinite(mergeStop)&&this.distance>=mergeStop-1e-7;
  // A physical traffic block or signed merge waiting still consumes real
  // delivery time; only a genuinely reached terminal uses the partial frame.
  const used=waiting||blocked?dt:moving;this.time-=used;this.rideSeconds+=used;
  if(waiting){this.held=false;this.speed=0}
  else if(blocked&&dt>0)this.speed=Math.min(this.speed,Math.max(0,15*(this.distance-priorDistance)/(dt*this.cruiseRate)));
  if(motorTransition||this.motorExposed)this.updateMotor(priorX);
  this.exposePolice(used,priorX);
  const cross=(at:number)=>this.distance>priorDistance?Math.max(0,Math.min(1,(at-priorDistance)/(this.distance-priorDistance))):1;
  if(this.pilot){
   for(const g of this.pilot.gates){
    if(g.passed||g.at>this.distance)continue;
    g.passed=true;
    const members=this.obstacles.filter(o=>o.gateId===g.id);members.forEach(o=>o.hit=true);
    // Only a real crossing counts. Do not replay earlier gates after a resumed/debug position jump.
    if(!members.length||g.at<priorDistance)continue;
    const k=cross(g.at),actualX=priorX+(this.x-priorX)*k,actualSpeed=priorSpeed+(this.speed-priorSpeed)*k;
    if(actualX< -SIM_LANE-.65)continue;
    const lane=limitLane(Math.round(actualX/SIM_LANE)+1);
    const collided=this.feelTrial?feelGateHit(members,actualX):members.find(o=>o.lane===lane);
    if(g.kind==='slow'){
     if(!this.held&&actualSpeed<=17.5)this.safe('slow',true,this.feelTrial&&actualSpeed<=16);else this.hit(collided||members[0]);
    }else if(collided)this.hit(collided);else this.safe('safe',true,this.feelTrial&&Math.abs(actualX-simLaneX(g.lane))<=.30);
   }
  }
  // Standalone props (debug or old checkpoints) also use the real swept lane.
  for(const o of this.obstacles)if(!o.hit&&!o.gateId&&o.at<=this.distance){o.hit=true;if(o.at<priorDistance)continue;
   if(priorX+(this.x-priorX)*cross(o.at)< -SIM_LANE-.65)continue;
   const actualLane=(this.feelTrial||o.type==='box'||o.type==='goose')?limitLane(Math.round((priorX+(this.x-priorX)*cross(o.at))/SIM_LANE)+1):this.lane;
   if(o.lane!==actualLane)continue;
   if(o.type==='bump'&&!this.held&&priorSpeed+(this.speed-priorSpeed)*cross(o.at)<=17.5){this.message='平稳通过减速带';this.messageFor=1;continue;}
   this.hit(o);
  }
  if(!this.trip?.pending&&!this.policePending&&(this.quality<=0||this.expired)){this.trip?.flushDeferred(this);this.finished=true;return 'failed'}
  for(const pickup of this.pickups){
   if(pickup.passed||pickup.at>this.distance)continue;
   pickup.passed=true;
   if(pickup.at<priorDistance||this.distance<=priorDistance)continue;
   const k=cross(pickup.at),x=priorX+(this.x-priorX)*k;
   if(x>=-SIM_LANE-1e-6&&Math.abs(x-simLaneX(pickup.lane))<=.9){pickup.collected=true;this.pickedThisFrame.push(pickup);
    this.pickupChainThisFrame=Math.max(this.pickupChainThisFrame,this.pickupChainFor(pickup));
   }
  }
  if(this.trip?.pending)return 'road';
  if(this.policePending)return this.presentPolice()?'police':'running';
  if(waiting&&this.motorWaiting)return 'running';
  if(this.trip){
   const prev=priorDistance*this.worldScale,at=this.distance*this.worldScale;
   this.trip.advance(at,prev,this);
   if(this.trip.pending){this.held=false;this.speed=0;return 'road'}
   if(this.policePending)return this.presentPolice()?'police':'running';
   this.trip.dynamic(this,prev,at,priorX,priorSpeed);
   if(this.quality<=0||this.expired){this.trip.flushDeferred(this);this.finished=true;return 'failed'}
  }
  if(this.mode==='pair'&&!this.secondPicked&&this.distance>=60){this.held=false;this.speed=15;this.pickupWaiting=true;return 'pickup'}
  if(C.eventPhase(this.event)==='route'&&!this.eventStarted&&this.distance>=this.eventAt&&this.presentMain())return 'event';
  if(this.trip?.presentDeferred(this))return 'road';
  if(this.mode==='pair'&&!this.firstDelivered&&this.distance>=this.firstStop){
   if(this.lane!==1||Math.abs(this.x)>.9||this.held||this.speed>17.5){this.absorbFoodDamage(8,1);this.combo=0}
   else{this.quality=Math.min(100,this.quality+2);this.safe('slow')}
   this.held=false;this.speed=0;this.parkedAt='first';
   if(!this.eventStarted)return this.presentMain()?'event':'running';
   if(this.trip?.hasDeferred)return this.trip.presentDeferred(this,true)?'road':'running';
   this.handoffWaiting=true;return 'handoff';
  }
  if(this.distance>=this.parkingAt)this.message=this.lane===this.stopLane?'松手减速，规范停靠':(this.lane<this.stopLane?'靠右':'靠左')+' · 绿区停车';
  if(this.distance>=this.order.distance){
   const parked=this.lane===this.stopLane&&!this.held&&Math.abs(this.x-simLaneX(this.stopLane))<=.9&&this.speed<=17.5;
   if(parked){this.quality=Math.min(100,this.quality+2);this.safe('slow')}
   else{this.absorbFoodDamage(8,1);if(this.pilot)this.combo=0}
   this.held=false;this.speed=0;this.parkedAt='final';
   if(!this.eventStarted)return this.presentMain()?'event':'running';
   if(this.trip?.hasDeferred)return this.trip.presentDeferred(this,true)?'road':'running';
   this.finished=true;return 'complete';
  }
  return 'running';
 }
 resolve(decision:boolean|number){
  if(!this.eventStarted||this.eventDone)return false;
  // Choice events preserve the exact option, not just correct/incorrect.
  const action=typeof decision==='number'?decision:this.event.kind==='choice'?(decision?this.event.correct:this.event.options.findIndex((_:string,i:number)=>i!==this.event.correct)):decision?0:1;
  const outcome=C.plotOutcome(this.event,action,this.gearLevel,this.plotKey);
  if(!outcome)return false;
  this.eventDone=true;this.eventResult=outcome;this.good=outcome.good;if(this.event.id==='E05')this.trip?.confirmStoryGate();
  if(outcome.quality<0)this.absorbFoodDamage(-outcome.quality);else{this.filmAbsorbed=this.lastFoodLoss=0;this.quality=Math.min(100,this.quality+outcome.quality);}
  this.eventDelay=outcome.seconds;this.time-=this.eventDelay;this.rideSeconds+=this.eventDelay;
  if(outcome.good)this.tag=outcome.tag;
  if(outcome.safeChoice&&outcome.quality>=0)this.safe('safe');
  else{if(this.pilot)this.combo=0;if(outcome.violation)this.violations++}
  return true;
 }
 confirmPickup(){if(this.mode!=='pair'||!this.pickupWaiting)return false;this.secondPicked=true;this.pickupWaiting=false;return true}
 confirmHandoff(checkpoint:any){if(this.mode!=='pair'||!this.handoffWaiting||!checkpoint)return false;this.firstDelivered=true;this.firstQuality=checkpoint.quality;this.motorExposure=0;this.policeAnchor=undefined;this.time=checkpoint.remaining;this.handoffWaiting=false;this.parkedAt=undefined;this.speed=15;return true}
 result(complete:boolean){return {id:this.assignmentId,assignmentId:this.assignmentId,orderId:this.order.id,eventId:this.eventDone?this.event.id:'',eventTitle:this.eventDone?this.event.title:'',eventResultId:this.eventResult?.id||'',quality:this.quality,spillFilmUsed:this.spillFilmUsed,rescueApplied:this.rescueApplied,rescueKind:this.rescueKind,complete,good:this.good,violations:this.violations,rideViolations:{...this.rideViolations},distance:this.distance,tag:this.tag,firstDelivered:this.firstDelivered,firstQuality:this.firstQuality,experienceIds:this.pickups.filter(p=>p.collected).map(p=>p.id),timingVersion:5,rideSeconds:this.rideSeconds,liveSeconds:this.liveSeconds,lastUnexpectedAt:Number.isFinite(this.lastUnexpectedAt)?this.lastUnexpectedAt:0,roadEvents:this.roadEvents.slice(),...(this.pilot?{pilotStage:this.pilot.stage,combo:this.combo,bestCombo:this.bestCombo,safeGates:this.safeGates,eventSeconds:this.eventSeconds}:{})}}
}
export class EventMini{
 value=.48;elapsed=0;stable=0;held=false;kind:string;constructor(kind:string){this.kind=kind}
 step(dt:number){this.elapsed+=dt;if(this.kind==='timing'){this.value=.5+.48*Math.sin(this.elapsed*2.5);return null}
  this.value=Math.max(0,Math.min(1,this.value+(this.held?-.27:.22)*dt+Math.sin(this.elapsed*3.1)*.10*dt));
  if(this.value>=.29&&this.value<=.71)this.stable+=dt;else this.stable=Math.max(0,this.stable-dt*.5);
  if(this.stable>=3)return true;if(this.elapsed>=10)return false;return null;
 }
 timingOK(){return this.value>=.38&&this.value<=.62}
}
