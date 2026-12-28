/** Solid moving street traffic in the same route coordinates used for rendering.
 * No physics engine/frame-rate tunnelling: motion is constrained at small
 * fixed-sized substeps by a swept rectangular footprint, including both sides.
 * Contacts are latched until physical separation (not a periodic damage timer). */
import {CITY_ACTORS,motorActor,actorPose,actorPoseAt,actorTravel} from './CityMotion';
import type {StreetActor} from './CityMotion';
const SPAN=72,EPS=.0001;
type Body={a:StreetActor;i:number;at:number;travel:number;length:number;width:number};
export type TrafficContact={actor:StreetActor;type:'front'|'rear'|'side'|'headon';overspeed:boolean};
const extent=(i:number)=>i===1?{length:4.45,width:1.84}:i===4?{length:3.75,width:1.84}:{length:3.0,width:1.72};
const wrapped=(p:number,reference:number)=>reference-18+((p-reference+18)%SPAN+SPAN)%SPAN;
export class TrafficPhysics{
 private bodies:Body[]=[];private contacts=new Set<string>();private previousAt=NaN;
 blocked=false;rearWarning=false;
 /** Conservative footprint includes the rider, vehicle mesh and a small
  * curved-road margin. Query this in tests/debug and render the very same at. */
 get vehicles(){return this.bodies.map(v=>({...v}))}
 private sync(at:number,clock:number){
  if(this.bodies.length&&Math.abs(at-this.previousAt)<5)return;
  this.contacts.clear();this.bodies=CITY_ACTORS.flatMap((a,i)=>{
   if(!motorActor(a)||a.enabled===false)return [];
   const p=actorPose(a,clock,at);return [{a,i,at:p.at,travel:p.travel,...extent(i)}];
  });
 }
 pose(a:StreetActor,clock:number,playerAt:number){
  const v=this.bodies.find(v=>v.a===a);
  return !v||Math.abs(playerAt-this.previousAt)>5?actorPose(a,clock,playerAt):actorPoseAt(a,clock,playerAt,v.at,v.travel);
 }
 step(from:number,to:number,x0:number,x1:number,dt:number,clock:number,
      exists:(v:StreetActor,at:number)=>boolean,allowAdvance:(x:number,at:number)=>boolean){
  this.sync(from,clock);this.blocked=false;this.rearWarning=false;
  let p=from,x=x0;const impacts:TrafficContact[]=[];let frontBlock:StreetActor|undefined;
  // Even at 10 FPS the maximum travel per substep is under 0.2 world units,
  // far smaller than the footprint; fast side swaps are also subdivided.
  const count=x0>=-1.5&&x1>=-1.5?1:Math.max(1,Math.ceil(dt*120),Math.ceil(Math.abs(x1-x0)*10));
  const ds=dt/count,advance=(to-from)/count,dx=(x1-x0)/count;
  const touch=(v:Body,type:TrafficContact['type'],speed:number)=>{
   if(!this.contacts.has(v.a.id)){
    this.contacts.add(v.a.id);
    impacts.push({actor:v.a,type,overspeed:!!v.a.burst&&speed>15.5&&(type!=='rear'||Math.abs(x0-v.a.lane)<v.width-.25)});
   }
  };
  for(let k=0;k<count;k++){
   const startClock=clock+k*ds,endClock=startClock+ds;
   const targets=new Map<Body,number>(),rates=new Map<Body,number>();
   for(const v of this.bodies){
    v.at=wrapped(v.at,p);
    const move=Math.max(0,actorTravel(v.a,endClock)-actorTravel(v.a,startClock));
    targets.set(v,v.at+v.a.direction*move);rates.set(v,move/Math.max(ds,EPS));
   }
   // Restrict follower cars behind a stopped leading vehicle (all solid
   // models retain their same-direction order, even at the loop seam).
   for(const v of this.bodies)for(const a of this.bodies){
    if(v===a||v.a.lane!==a.a.lane||v.a.direction!==a.a.direction)continue;
    const d=v.a.direction,gap=((d*(a.at-v.at))%SPAN+SPAN)%SPAN;
    if(gap<1e-6||gap>SPAN/2+1e-6)continue;
    const safe=(v.length+a.length)-2.0;
    const leader=a.at+d*(gap-d*(a.at-v.at))+(targets.get(a)!-a.at);
    const max=leader-d*safe;
    if(d*(targets.get(v)!-max)>0)targets.set(v,d>0?Math.max(v.at,max):Math.min(v.at,max));
   }
   let nx=x+dx;
   // Lateral input cannot cut through a car abreast. Use the swept
   // longitudinal interval (old and next positions), not just the new frame.
   for(const v of this.bodies){
    const q=targets.get(v)!;
    if(!exists(v.a,v.at)&&!exists(v.a,q))continue;
    if(Math.max(v.at,q)<p-v.length||Math.min(v.at,q)>p+Math.max(0,advance)+v.length)continue;
    const left=v.a.lane-v.width-EPS,right=v.a.lane+v.width+EPS;
    if(x<=left&&nx>left){nx=Math.min(nx,left);touch(v,'side',rates.get(v)!)}
    else if(x>=right&&nx<right){nx=Math.max(nx,right);touch(v,'side',rates.get(v)!)}
   }
   if(!allowAdvance(nx,p))nx=x;
   let np=p+advance;
   // A straddling rider must finish or reverse the lane transition before
   // crossing the protected-road seam. Do not force a lateral teleport.
   if(!allowAdvance(nx,np))np=p;
   for(const v of this.bodies){
    let q=targets.get(v)!;
    if(!exists(v.a,v.at)&&!exists(v.a,q))continue;
    if(Math.abs(nx-v.a.lane)>=v.width-EPS)continue;
    const rel=v.at-p,min=v.length+EPS,vel=rates.get(v)!;
    if(rel>=0){
     // An oncoming/front actor cannot advance through the rider. If already
     // following a slower car, clamp rider progress to its moving rear edge.
     if(q<p+min){if(rel<min+Math.max(0,Math.abs(q-v.at))+EPS)touch(v,v.a.direction<0?'headon':'front',vel);q=p+min}
     const limit=q-min;
     if(np>limit+EPS){np=Math.max(p,limit);touch(v,v.a.direction<0?'headon':'front',vel);this.blocked=true;if(v.a.direction>0)frontBlock=v.a}
    }else {
     // Rear fast-car contact does not push/teleport the player forward.
     if(q>p-min){q=p-min;touch(v,'rear',vel)}
     if(p-v.at<min+10&&v.a.burst&&vel>15.5)this.rearWarning=true;
    }
    targets.set(v,q);
   }
   // A leading car may just have stopped for the rider. Re-apply follower
   // spacing, never moving a car backwards to solve contact.
   for(const v of this.bodies)for(const a of this.bodies){
    if(v===a||v.a.lane!==a.a.lane||v.a.direction!==a.a.direction)continue;
    const d=v.a.direction,gap=((d*(a.at-v.at))%SPAN+SPAN)%SPAN;if(gap<1e-6||gap>SPAN/2+1e-6)continue;
    const safe=v.length+a.length-2,leader=v.at+d*gap+targets.get(a)!-a.at,max=leader-d*safe;
    if(d*(targets.get(v)!-max)>0)targets.set(v,d>0?Math.max(v.at,max):Math.min(v.at,max));
   }
   // Closing in on a car at the side can stop progress as well as x.
   if(np+EPS<p+advance)this.blocked=true;
   for(const v of this.bodies){
    const q=targets.get(v)!;v.travel+=Math.max(0,v.a.direction*(q-v.at));v.at=q;
   }
   x=nx;p=np;
   for(const v of this.bodies){
    if(Math.abs(x-v.a.lane)>v.width+.35||Math.abs(p-v.at)>v.length+.5||!exists(v.a,v.at))this.contacts.delete(v.a.id);
   }
  }
  this.previousAt=p;return {at:p,x,impacts,blocked:this.blocked,frontBlock,contacts:[...this.contacts]};
 }
}
