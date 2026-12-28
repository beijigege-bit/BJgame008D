import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(spec,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(spec))return n(spec+'.ts',c);return n(spec,c)}});
const {CITY_ACTORS,actorPose}=await import('../assets/scripts/CityMotion.ts');
const street=await import('../assets/scripts/Street.ts'),life=await import('../assets/scripts/CityActors.ts'),courier=await import('../assets/scripts/Courier.ts');
const motor=a=>['compact','taxi','van'].includes(a.kind);
test('moving street has balanced traffic, exclusive vehicle lanes and no in-view teleport at wrap',()=>{
 assert.equal(CITY_ACTORS.filter(a=>motor(a)&&a.enabled!==false).length,4);
 assert.equal(CITY_ACTORS.filter(a=>a.kind==='pedestrian').length,6);
 assert.equal(CITY_ACTORS.filter(a=>a.kind==='dog').length,2);
 assert.equal(CITY_ACTORS.filter(a=>a.kind==='pinwheel').length,3);
 for(const a of CITY_ACTORS){
  if(motor(a))assert.ok(a.lane< -2.5);
  else if(a.kind!=='pinwheel')assert.ok(a.lane>2.6||a.lane< -8.9);
  let prev=actorPose(a,0,0);
  for(let t=.05;t<90;t+=.05){const p=actorPose(a,t,t*3.42);
   assert.ok([p.x,p.z,p.yaw,p.wheel,p.gait].every(Number.isFinite));
   if(prev.active&&p.active)assert.ok(Math.abs(p.z-prev.z)<1.5,'no visible wrap: '+a.id);
   prev=p;
  }
  if(motor(a))assert.notEqual(actorPose(a,0,0).wheel,actorPose(a,1,0).wheel);
 }
});
test('same-direction vehicles keep safe spacing while the curve loops and both lanes move in intended directions',()=>{
 for(const side of [-4.3,-7.1]){
  const cars=CITY_ACTORS.filter(a=>a.lane===side&&a.enabled!==false);
  assert.equal(cars.length,2);assert.ok(cars.every(a=>a.speed>=7));assert.equal(new Set(cars.map(a=>a.speed)).size,1);
  assert.equal(new Set(cars.map(a=>a.direction)).size,1);
  assert.ok(cars.every(a=>a.direction===(side===-4.3?1:-1)));
  for(let t=0;t<60;t+=.4){
   const ps=cars.map(a=>actorPose(a,t,0));for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
    const z=Math.abs(ps[i].z-ps[j].z);assert.ok(Math.min(z,Math.abs(72-z))>27);
   }
  }
 }
});
function mesh(m){let n=m.positions.length/3;assert.ok(n>0&&n<65536);assert.equal(m.normals.length,n*3);assert.equal(m.colors.length,n*4);assert.ok(m.positions.every(Number.isFinite)&&m.normals.every(Number.isFinite)&&m.colors.every(Number.isFinite));assert.ok(m.indices.length>0&&m.indices.every(i=>i>=0&&i<n&&Number.isInteger(i)));}
test('all dynamic models are native 16-bit-index-safe, including separate wheels, limbs, bags and liquid',()=>{
 for(const kind of ['compact','taxi','van'])for(let i=0;i<2;i++){const {m,shade}=street.trafficBody(kind,i);mesh(m);mesh(shade)}
 mesh(street.trafficWheel());for(let i=0;i<6;i++){mesh(life.pedestrian(i));mesh(life.pedestrianArm(i));}
 for(const i of [0,1])mesh(life.dogBody(i));
 for(const f of [life.pedestrianLeg,life.dogLeg,life.dogTail,life.pedestrianShade,life.dogShade,life.pinwheelStand,courier.soup,courier.propellerMount,courier.propeller])mesh(f());
 for(let i=0;i<3;i++)mesh(life.pinwheelBlade(i));
 for(let i=0;i<4;i++){mesh(courier.chassis(i,false));mesh(courier.cargo(i))}
});
