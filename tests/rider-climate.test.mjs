import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){return s==='./ClayMesh'&&c.parentURL?.includes('/assets/scripts/')?n(s+'.ts',c):n(s,c)}});
const {climateFor,climatePalette,themeAt}=await import('../assets/scripts/RiderClimate.ts');
const {block,BLOCKS,route,roadSeparated,weatherWetTile,weatherLampTile,weatherLightPools,weatherRainGroup,weatherHeadlamps,weatherBusLights,weatherWindowTile}=await import('../assets/scripts/Street.ts');
const themes=['market','oldtown','newtown','countryside'];
test('weather and town names are deterministic across resume, standard deliveries rotate the four true settings and seeded weather covers all periods',()=>{
 const first=Array.from({length:4},(_,index)=>climateFor({index,assignmentId:'a',plotSeed:'s'}));
 assert.deepEqual(first.map(p=>p.sceneName),['商业街','老城区','新城区','城郊']);
 assert.deepEqual(first.map(p=>p.weatherBonus),[0,0,3,6]);
 const climates=new Set,periods=new Set;
 for(let index=0;index<30;index++)for(let sample=0;sample<24;sample++){
  const p={index,assignmentId:'A'+sample,plotSeed:'weather'+sample,order:{distance:500}};
  const c=climateFor(p);assert.deepEqual(c,climateFor({...p}));assert.equal(c.theme,themes[index%4]);climates.add(c.weather);periods.add(c.period);
  assert.equal(c.weatherBonus,c.weather==='storm'?6:c.weather==='rain'?3:0);
  const pal=climatePalette(c);for(const key of ['tint','sky','haze'])assert.ok(pal[key].every(v=>Number.isFinite(v)&&v>=0&&v<=255));
 }
 assert.equal(climates.size,4);assert.equal(periods.size,4);
});
test('long trial combines two scenes at an absolute tile boundary, never a camera-relative changing color',()=>{
 const p=climateFor({index:1,assignmentId:'trial',plotSeed:'seed',order:{longTrial:true,distance:1060}});
 assert.equal(p.themes.length,2);assert.notEqual(p.themes[0],p.themes[1]);
 assert.equal(themeAt(p,0,1060*.72),p.theme);
 const centers=Array.from({length:65},(_,i)=>i*12),before=centers.map(at=>themeAt(p,at,1060*.72));
 assert.equal(before.filter((theme,i)=>i>0&&theme!==before[i-1]).length,1);
 assert.equal(before[0],p.theme);assert.equal(before.at(-1),p.themes[1]);
 assert.deepEqual(before,centers.map(at=>themeAt(p,at,1060*.72)));
});
function checkMesh(m,key){
 const count=m.positions.length/3;
 assert.ok(Number.isInteger(count)&&count>0&&count<65536,key+': '+count);
 assert.equal(m.normals.length,count*3);assert.equal(m.colors.length,count*4);
 assert.ok(m.positions.every(Number.isFinite));assert.ok(m.normals.every(Number.isFinite));assert.ok(m.colors.every(Number.isFinite));
 assert.ok(m.indices.every(i=>Number.isInteger(i)&&i>=0&&i<count));
 assert.equal(m.indices.length%3,0);
}
test('all authored near/far town geometry, rain and night effects remain safe indexed meshes; driveable road coordinates are exactly reused',()=>{
 for(let i=0;i<BLOCKS;i++){
  const silhouette=new Set;
  for(const theme of themes){
   for(const distant of [false,true]){
    const m=block(i,distant,false,theme).m,market=block(i,distant,false,'market').m;
    checkMesh(m,theme+':'+i+':'+distant);assert.deepEqual(m.positions.slice(0,2400),market.positions.slice(0,2400),'motor/cycle pavement must be fixed');
    if(!distant)silhouette.add([m.positions.length,m.indices.length,Math.round(Math.max(...m.positions.filter((_,n)=>n%3===1))*100)].join(':'));
    checkMesh(block(i,distant,true,theme).m,theme+' merge'+i);
   }
   checkMesh(weatherWindowTile(i,theme),'warm windows '+theme+i);
  }
  assert.equal(silhouette.size,4,'not identical geometry with a different palette');
  for(const m of [weatherWetTile(i),weatherLampTile(i),weatherLightPools(i)])checkMesh(m,'climate '+i);
  for(const d of [0,.3,4.9,11.9]){assert.deepEqual(route(i*12+d),route(i*12+d));assert.equal(roadSeparated(i*12+d),roadSeparated(i*12+d+72))}
 }
 for(const m of [weatherHeadlamps(),weatherBusLights(false),weatherBusLights(true),weatherRainGroup(101),weatherRainGroup(102,true)])checkMesh(m,'rain/vehicle');
});
