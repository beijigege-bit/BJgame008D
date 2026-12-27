import C from './RiderCore';
export type Obstacle={at:number;lane:number;type:string;hit:boolean};
export class RideRun {
 impact?:Obstacle;
 distance=0;time:number;quality=100;lane=1;x=0;speed=15;held=false;
 eventDone=false;eventStarted=false;good=false;violations=0;finished=false;obstacles:Obstacle[]=[];
 eventAt:number;stopLane:number;gear:any;order:any;event:any;assignmentId:string;index:number;tag='';message='';
 constructor(p:any,xp:number){
  this.order=p.order;this.event=p.event;this.index=p.index;this.assignmentId=p.assignmentId;
  const d=C.gearFor(xp);this.gear=C.GEAR[d];this.time=Math.ceil(p.order.distance/13)+13;
  this.eventAt=p.order.distance*.57;this.stopLane=(p.index+2)%3;
  const types=['cone','bump','water','goose','box'];const count=8+d*2;
  for(let n=0;n<count;n++){const at=50+n*(p.order.distance-110)/count;
   if(Math.abs(at-this.eventAt)<28)continue;
   this.obstacles.push({at,lane:(p.index+n*2+1)%3,type:types[(p.index+n)%types.length],hit:false});
  }
 }
 shift(dir:number){this.lane=Math.max(0,Math.min(2,this.lane+dir));}
 tick(dt:number):'event'|'complete'|'failed'|'running' {
  this.impact=undefined;
  if(this.finished)return 'failed';
  dt=Math.max(0,Math.min(.1,dt));this.speed+=( (this.held?25:15)-this.speed)*Math.min(1,dt*5);
  this.distance=Math.min(this.order.distance,this.distance+this.speed*dt*.8);this.time-=dt;
  this.x+=((this.lane-1)*2.25-this.x)*Math.min(1,dt*10);
  for(const o of this.obstacles)if(!o.hit&&o.at<=this.distance){o.hit=true;if(o.lane!==this.lane)continue;
   if(o.type==='bump'&&!this.held){this.message='平稳通过减速带';continue;}
   this.impact=o;
   const loss=({water:10,bump:14,goose:7,cone:9,box:9} as Record<string,number>)[o.type]*this.order.fragility*(1-this.gear.steady)*(this.held?1.25:.65);
   this.quality=Math.max(0,this.quality-loss);this.message=o.type==='goose'?'减速礼让，安全通行':'餐品晃动，松开加速';
  }
  if(this.quality<=0||this.time<=0){this.finished=true;return 'failed'}
  if(!this.eventStarted&&this.distance>=this.eventAt){this.eventStarted=true;this.held=false;return 'event'}
  if(this.order.distance-this.distance<65)this.message=this.lane===this.stopLane?'松手减速，规范停靠':(this.lane<this.stopLane?'靠右':'靠左')+' · 绿区停车';
  if(this.distance>=this.order.distance){this.finished=true;if(this.lane===this.stopLane&&!this.held)this.quality=Math.min(100,this.quality+2);else this.quality=Math.max(1,this.quality-8);return 'complete'}
  return 'running';
 }
 resolve(ok:boolean){if(!this.eventStarted||this.eventDone)return false;this.eventDone=true;this.good=ok;
  if(ok){this.quality=Math.min(100,this.quality+3);this.tag=this.event.tag}
  else{this.quality=Math.max(0,this.quality-(this.event.kind==='balance'?12:6));if(this.event.id==='E08'||this.event.id==='E06')this.violations++}
  return true;
 }
 result(complete:boolean){return {id:this.assignmentId,assignmentId:this.assignmentId,orderId:this.order.id,eventId:this.eventDone?this.event.id:'',eventTitle:this.eventDone?this.event.title:'',quality:this.quality,complete,good:this.good,violations:this.violations,distance:this.distance,tag:this.tag}}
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
