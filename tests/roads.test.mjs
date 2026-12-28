import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {RoadTrip,destination}=await import('../assets/scripts/RoadTrip.ts');
const {makeModel}=await import('../assets/scripts/RoadModels.ts');
const {districtTile}=await import('../assets/scripts/RoadDistrict.ts');

test('destination transitions, handoff recovery and one-time entrance costs across all order modes',()=>{
const kinds=new Set();let routes=0,gates=0,safe=0,auto=0,pairs=0;
for(let index=0;index<30;index++)for(let level of [0,65,175,360])for(let mode of ['normal','pair','urgent'])for(let id=0;id<5;id++){
 const base=C.orders[index],second=C.orders[(index+id+1)%30];
 const firstStop=base.distance+60;
 const order=mode==='pair'?{...base,mode,distance:firstStop+160+index%3*20,place:second.place}:{...base,mode};
 const p={index,base,secondary:second,order,event:C.events[(index+id)%15],mode,firstStop,assignmentId:'test'+id};
 const r=new RideRun(p,level),tr=new RoadTrip(r),s=r.worldScale;routes++;
 const targets=mode==='pair'?[base.place,order.place]:[order.place];
 assert.deepEqual(tr.legs.map(l=>l.area),targets.map(destination).filter(Boolean));
 if(mode==='pair'){
  pairs++;const resumed=new RoadTrip({...r,distance:firstStop});
  for(const l of resumed.legs)if(l.entry<firstStop*s)assert(l.done);
  if(tr.legs.length===2){assert(tr.legs[0].exit+12<=tr.legs[1].entry);assert(!tr.section(tr.legs[0].exit+1))}
 }
 for(const l of tr.legs){
  assert(!tr.section(l.entry-.1));assert(tr.section(l.entry+.1)===l);
  assert.equal(l.entry%12,6);
  if(l.area==='country')continue;
  gates++;
  if(l.incident){
   kinds.add(l.incident.kind);safe++;
   assert(Math.abs(l.entry-r.eventAt*s)>16);
   assert(r.obstacles.every(o=>Math.abs(o.at*s-l.entry)>8));
   assert(r.pickups.every(o=>Math.abs(o.at*s-l.entry)>4));
   const old=r.time;
   r.liveSeconds=12;r.eventAt=Infinity;tr.advance(l.entry-5.5,l.entry-5.6,r);assert.equal(tr.pending?.leg,l);
   const choice=tr.choose(r,id%2);assert.equal(old-r.time,choice.seconds);assert.equal(tr.choose(r,1),undefined);
   tr.advance(l.entry-4);assert(!tr.pending);
  }else{auto++;tr.advance(l.entry-7);assert.equal(l.opening,l.storyGate?0:1)}
 }
}
assert.equal(kinds.size,6);
assert.equal(routes,1800);assert.equal(pairs,600);assert.equal(gates,safe+auto);assert.ok(safe&&auto);
});

test('all seven actors and both LODs of each destination use valid indexed meshes',()=>{


function mesh(m){
 const n=m.positions.length/3;
 assert(n>0&&n<65535);assert.equal(m.normals.length,n*3);assert.equal(m.colors.length,n*4);
 assert(m.positions.every(Number.isFinite)&&m.normals.every(Number.isFinite));
 assert(m.indices.every(i=>i>=0&&i<n));assert.equal(m.indices.length%3,0);
}
for(const k of ['officer','child','grandma','tipsy','bus','school','football'])makeModel(k).forEach(p=>mesh(p.m));
for(const k of ['estate','campus','country'])for(let i=0;i<6;i++)for(const far of [false,true]){const {m,shade}=districtTile(k,i,far);mesh(m);mesh(shade)}
});
