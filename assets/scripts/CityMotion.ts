/** Deterministic street traffic. The event/receipt pages never advance player distance. */
import {BLOCK,BLOCKS,route} from './Street';
export type StreetActorKind='compact'|'van'|'taxi'|'pedestrian'|'dog'|'pinwheel';
export type StreetActor={id:string;kind:StreetActorKind;lane:number;start:number;speed:number;variant:number;direction:1|-1;phase:number;enabled?:boolean;burst?:boolean};
const SPAN=BLOCK*BLOCKS;
const mk=(id:string,kind:StreetActorKind,lane:number,start:number,speed:number,variant:number,direction:1|-1,phase=0):StreetActor=>({id,kind,lane,start,speed,variant,direction,phase});
export const CITY_ACTORS:StreetActor[]=[
 // Keep both directions on their dedicated motor lanes. Equal speeds within a lane
 // preserve safe separation through the loop. The player's bicycle lanes stay clear.
 {...mk('compact-mint','compact',-4.30,4,10.5,0,1),burst:true},mk('delivery-van','van',-4.30,40,10.5,0,1),{...mk('taxi-cream','taxi',-4.30,52,10.5,0,1),enabled:false},
 mk('compact-peach','compact',-7.10,14,7,1,-1),mk('van-teal','van',-7.10,50,7,1,-1),{...mk('taxi-yellow','taxi',-7.10,62,7,1,-1),enabled:false},
 mk('walker-apricot','pedestrian',4.40,3,1.03,0,1,.3),mk('walker-mint','pedestrian',4.45,26,1.03,1,1,1.9),mk('walker-blue','pedestrian',4.37,50,1.03,2,1,4.1),
 mk('walker-plum','pedestrian',-10.45,10,.91,3,1,2.4),mk('walker-cream','pedestrian',-10.45,34,.91,4,1,4.6),mk('walker-sage','pedestrian',-10.45,58,.91,5,1,.7),
 mk('corgi','dog',4.04,16,1.03,0,1,1.2),mk('cream-dog','dog',4.05,52,1.03,1,1,3.5),
 mk('shop-wheel-0','pinwheel',5.05,1.8,0,0,1,.2),mk('shop-wheel-1','pinwheel',5.05,25.8,0,1,1,2.4),mk('shop-wheel-2','pinwheel',5.05,49.8,0,2,1,4.1)
];
function wrap(x:number,span=SPAN){return ((x%span)+span)%span}
/** Wrap beyond the visible band, not in view. Route repeats continuously at 72 units. */
export function motorActor(a:StreetActor){return ['compact','taxi','van'].includes(a.kind)}
export function actorTravel(a:StreetActor,elapsed:number){
 // Short overspeeding pulses peak at 19.6 units/sec while average traffic
 // remains equal to the paired vehicle. No extra vehicle density.
 return a.speed*elapsed+(a.burst?6.5*Math.sin(1.4*elapsed):0);
}
export function actorPose(a:StreetActor,elapsed:number,playerAt:number){
 const distance=actorTravel(a,elapsed),unwrapped=a.start+a.direction*distance;
 const z=wrap(playerAt-unwrapped+54)-54;
 return actorPoseAt(a,elapsed,playerAt,playerAt-z,distance);
}
export function actorPoseAt(a:StreetActor,elapsed:number,playerAt:number,at:number,distance=actorTravel(a,elapsed)){
 const z=playerAt-at,path=route(at),lane=a.lane;
 const heading=path.yaw*180/Math.PI;
 // Compact/van models face +z; walkers/dogs face local -z.
 const traffic=a.kind==='compact'||a.kind==='van'||a.kind==='taxi';
 return {at,x:path.x+lane*path.cos,z:z-lane*path.sin,y:0,yaw:heading+(traffic?(a.direction===1?180:0):(a.direction===1?0:180)),active:a.enabled!==false&&z>-47&&z<15,
  wheel:distance/.31*180/Math.PI, travel:distance, gait:elapsed*(a.kind==='dog'?6.1:4.6)+a.phase};
}
