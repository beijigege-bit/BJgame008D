import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {BLOCK,BLOCKS,LANE,roadSeparated,route,block}=await import('../assets/scripts/Street.ts');

// Validate the absolute-distance contract used by the recycled tiles and any
// gameplay/HUD caller. The tile boundaries are halfway between tile centers.
test('street alternates 24-unit separated and 48-unit open sections without a phase change on wrap',()=>{
 assert.equal(BLOCK,12);
 assert.equal(BLOCKS,6);
 for(let cycle=-8;cycle<=8;cycle++)for(let i=0;i<BLOCKS;i++){
  const center=(cycle*BLOCKS+i)*BLOCK, expected=i<2;
  for(const offset of [-BLOCK/2,-5,-1,0,1,5,BLOCK/2-1e-5])
   assert.equal(roadSeparated(center+offset),expected);
 }
 for(let a=-120;a<120;a+=.375){
  assert.equal(roadSeparated(a),roadSeparated(a+BLOCK*BLOCKS));
 }
 assert.equal(roadSeparated(18-1e-4),true);
 assert.equal(roadSeparated(18),false);
 assert.equal(roadSeparated(66-1e-4),false);
 assert.equal(roadSeparated(66),true);
 assert.ok(LANE*2<5,'all three existing cycling lanes stay on teal pavement');
});

function localVertex(origin,x,y,z){
 const p=route(origin-z);
 return [p.x+x*p.cos,y,z-x*p.sin];
}
function hasVertex(m,x,y,z,tol=1e-6){
 for(let i=0;i<m.positions.length;i+=3)if(Math.abs(m.positions[i]-x)<tol&&Math.abs(m.positions[i+1]-y)<tol&&Math.abs(m.positions[i+2]-z)<tol)return true;
 return false;
}

test('near/far LODs use matching physical bollards or dashed painted boundaries and continuous cycling pavement',()=>{
 const meshes=[];
 for(let i=0;i<BLOCKS;i++){
  const origin=i*BLOCK,expected=roadSeparated(origin);
  let lods=[];
  for(const far of [false,true]){
   const {m}=block(i,far),has=(x,y,z)=>hasVertex(m,...localVertex(origin,x,y,z));
   const n=m.positions.length/3;
   assert.ok(n>0&&n<65536);
   assert.ok(m.indices.every(k=>k>=0&&k<n&&Number.isInteger(k)));
   // Yellow flexible divider post top/base rings. No post geometry in the
   // open strip, even in the far LOD.
   for(let z=-5;z<6;z+=2)assert.equal(has(-2.766+.089,.04,z),expected,'bollard type at block '+i+' LOD '+far);
   // The open strip has dashes rather than a solid barrier marking.
   assert.ok(has(-2.50,.008,-5.75),'painted dash at block '+i);
   assert.equal(has(-2.50,.008,-3.25),expected,'solid left boundary at block '+i);
   // Right edge remains solid; motor and cycling pavement touch while their
   // separate colors and legal lane widths are retained.
   assert.ok(has(2.50,.008,-3.25));
   assert.ok(has(-2.50,0,-3.25));
   assert.ok(has(-2.50,-.001,-3.25));
   // Confirm physical tile joins at both edges of the teal pavement.
   for(const z of [-BLOCK/2,BLOCK/2])for(const x of [-2.5,2.5])assert.ok(has(x,0,z),'seam vertex');
   lods.push(m);
  }
  meshes.push(lods);
 }
 // A forward tile's +6 edge meets its predecessor's -6 edge, including the
 // periodic 5->0 wrap. Near/far variants share these exact seam points.
 for(let i=0;i<BLOCKS;i++){
  const a=i*BLOCK,b=(i+1)*BLOCK,j=(i+1)%BLOCKS;
  for(const x of [-2.5,2.5])for(const k of [0,1]){
   const p=localVertex(a,x,0,-BLOCK/2),q=localVertex(j*BLOCK,x,0,BLOCK/2);
   assert.ok(hasVertex(meshes[i][k],...p)&&hasVertex(meshes[j][1-k],...q));
   assert.ok(Math.abs(p[0]-q[0])<1e-6);
   assert.ok(Math.abs((p[2]-a)-(q[2]-b))<1e-6);
  }
 }
});

test('all four courier chassis and cargo keep clearance to the painted edge throughout steering',async()=>{
 const {CYCLE_HALF_WIDTH,worldRideX,worldLaneX,ridingLean,SIM_LANE}=await import('../assets/scripts/Street.ts');
 const courier=await import('../assets/scripts/Courier.ts');
 assert.equal(worldRideX(-1e9),worldLaneX(0));assert.equal(worldRideX(1e9),worldLaneX(2));
 const deg=Math.PI/180;
 // Conservative swept cross-section: actual mesh vertices, roll and heading
 // deviation, plus 0.055 units of curved road sagitta over the vehicle length.
 for(let gear=0;gear<4;gear++){
  const mesh=courier.chassis(gear,true);
  for(let t=-SIM_LANE;t<=SIM_LANE+1e-6;t+=.15)for(const lane of [0,1,2]){
   const x=worldRideX(t),lean=Math.abs(ridingLean(x,lane,true))*deg;
   const yaw=lean*1.7;
   let extent=0;
   for(let k=0;k<mesh.positions.length;k+=3){
    const [a,b,c]=mesh.positions.slice(k,k+3);
    extent=Math.max(extent,Math.abs(a)+Math.abs(b)*Math.sin(lean)+Math.abs(c)*Math.sin(yaw));
   }
   assert.ok(Math.abs(x)+extent+.055<CYCLE_HALF_WIDTH-.06,JSON.stringify({gear,x,lane,extent}));
  }
 }
});

test('terminal merge meshes really remove physical divider posts at both LODs',()=>{
 for(const i of [0,1])for(const far of [false,true]){
  const {m}=block(i,far,true),origin=i*BLOCK;
  for(let z=-5;z<6;z+=2)assert.equal(hasVertex(m,...localVertex(origin,-2.766+.089,.04,z)),false);
  assert.ok(!hasVertex(m,...localVertex(origin,-2.50,.008,-3.25)));
 }
});
