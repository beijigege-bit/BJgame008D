/** Production feel mechanics, with an isolated preview A/B fallback. No economy, route length, speed cap or timer
 * rules live here. Used by the same native run and renderer, not a second sim. */
import {limitRideX,limitTravelX,SIM_LANE} from './Street';
export const FEEL={singleShift:.18,secondShift:.235,boostTau:.105,brakeTau:.075,impactRecover:.37,swipe:25,boostSwipe:29,followRatio:.40,followTau:.14};
export function damp(value:number,target:number,dt:number,tau:number){
 return value+(target-value)*(1-Math.exp(-Math.max(0,dt)/tau));
}
export function isFeelPilot(index:number,mode:string){return Number.isInteger(index)&&index>=0&&['normal','urgent','pair'].includes(mode)}
/** Time-based lane transition: visible response in first frame, fast ease-out,
 * exact target by 180ms (235ms for two lanes), rebase on a rapid reversal. */
export class LaneTransition{
 private from=0;private to=0;private last=0;private time=0;private duration=0;private primed=false;
 step(x:number,target:number,dt:number,motor=false,durationFactor=1){
  const clamp=motor?limitTravelX:limitRideX;target=clamp(target);x=clamp(x);
  if(!this.primed||Math.abs(x-this.last)>1e-6||this.to!==target){
   this.primed=true;this.from=x;this.to=target;this.time=0;
   this.duration=(Math.abs(target-x)>SIM_LANE+1e-6?FEEL.secondShift:FEEL.singleShift)*durationFactor;
  }
  this.time=Math.min(this.duration,this.time+Math.max(0,dt));
  const t=this.duration?Math.min(1,this.time/this.duration):1;
  // Strong first movement followed by soft, exact settling, no overshoot.
  const e=1-Math.pow(1-t,2.5);
  this.last=clamp(this.from+(target-this.from)*e);return this.last;
 }
}
/** Gate hit uses the actual interpolated rider position. Allow a narrow
 * silhouette tolerance next to a safe lane, but never a gap between two
 * adjoining blocked lanes. Players cannot squeeze through a visual blockade. */
export function feelGateHit<T extends {lane:number;type:string}>(members:T[],actualX:number):T|undefined{
 const lateral=limitRideX(actualX)/SIM_LANE+1;
 const sorted=members.slice().sort((a,b)=>Math.abs(a.lane-lateral)-Math.abs(b.lane-lateral));
 const nearest=sorted[0];if(!nearest)return undefined;
 const lo=Math.floor(lateral),hi=Math.ceil(lateral);
 if(lo!==hi&&members.some(o=>o.lane===lo)&&members.some(o=>o.lane===hi))return nearest;
 const radius=nearest.type==='cone'?.40:nearest.type==='box'||nearest.type==='goose'?.43:.47;
 return Math.abs(nearest.lane-lateral)<=radius?nearest:undefined;
}
