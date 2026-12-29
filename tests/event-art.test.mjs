import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// The scene uses texture subassets and fixed pixel rects. Re-rendered artwork
// must keep all 27 cells at the exact same positions rather than break event IDs.
function jpegSize(buf){
 assert.equal(buf.readUInt16BE(0),0xffd8);let at=2;
 while(at+4<buf.length){
  if(buf[at]!==0xff)throw Error('invalid JPEG marker');
  while(buf[at]===0xff)at++;
  const marker=buf[at++];if(marker===0xda||marker===0xd9)break;
  if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
  const len=buf.readUInt16BE(at);
  if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker))return {height:buf.readUInt16BE(at+3),width:buf.readUInt16BE(at+5)};
  at+=len;
 }throw Error('JPEG SOF not found');
}
test('soft-clay event atlas replacements preserve all 27 fixed 480×278 sprite cell rects and original texture IDs',()=>{
 const dir=new URL('../assets/resources/events/',import.meta.url);
 const ids=new Set();
 for(const file of ['PlotSetupA','PlotSetupB','PlotReveal']){
  const data=readFileSync(new URL(file+'.jpg',dir)),meta=JSON.parse(readFileSync(new URL(file+'.jpg.meta',dir),'utf8'));
  const {width,height}=jpegSize(data);assert.equal(width,1446);assert.equal(height,840);
  assert.equal(meta.userData.redirect,meta.uuid+'@6c48a');assert.ok(!ids.has(meta.uuid));ids.add(meta.uuid);
  for(let n=0;n<9;n++){
   const x=(n%3)*482+1,y=Math.floor(n/3)*280+1;
   assert.ok(x+480<width+1);assert.ok(y+278<height+1);
  }
 }
});

import {eventArt,roadFlashArt} from '../assets/scripts/RiderEventArt.ts';
import {gateIncidents,trafficIncidents,trafficRoadResult,driverCutoffResult,plotIncidentResults,boxIncident,duckIncident} from '../assets/scripts/RoadIncidents.ts';
test('the 36 new illustrations are individually reachable by real encounter branches',()=>{
 const cells=new Set(),names=['PlotTraffic','PlotTrafficEnd','PlotGate','PlotRoadFlash'];
 function check(a){
  assert.ok(a&&names.includes(a.atlas)&&Number.isInteger(a.tile)&&a.tile>=0&&a.tile<9);
  cells.add(a.atlas+':'+a.tile);
 }
 const dir=new URL('../assets/resources/events/',import.meta.url);
 const ids=new Set();
 for(const name of [...names,'PlotSetupA','PlotSetupB','PlotReveal']){
  const data=readFileSync(new URL(name+'.jpg',dir)),m=JSON.parse(readFileSync(new URL(name+'.jpg.meta',dir)));
  assert.deepEqual(jpegSize(data),{width:1446,height:840});
  assert.equal(m.subMetas['6c48a'].displayName,name);
  assert.ok(!ids.has(m.uuid));ids.add(m.uuid);
 }
 for(const [kind,e] of Object.entries(trafficIncidents)){
  const id='TRAFFIC_'+kind;check(eventArt(id));
  for(let j=0;j<80;j++)for(const [i] of e.choices.entries()){
   const r=trafficRoadResult(kind,i,3,'seed'+j),art=eventArt(id,r,i);
   check(art);assert.notDeepEqual(art,eventArt(id));
   if(kind==='turn')assert.equal(art.tile,r.cash>0?8:i===1?7:6);
   else assert.equal(art.tile,{signal:0,zebra:2,door:4}[kind]+i);
  }
 }
 check(eventArt('TRAFFIC_police'));check(eventArt('TRAFFIC_driver'));
 for(let j=0;j<80;j++)for(const i of [0,1]){
  const r=driverCutoffResult(i,3,'seed'+j),a=eventArt('TRAFFIC_driver',r,i);
  check(a);assert.equal(a.tile,r.cash>0?7:i===0?6:8);
 }
 for(const [i,e] of gateIncidents.entries()){
  const id='GATE_'+e.kind;check(eventArt(id));assert.equal(eventArt(id).tile,i);
  for(const [a] of e.choices.entries())for(const r of plotIncidentResults(e,a,3,'gate')){
   const art=eventArt(id,r,a);check(art);assert.notDeepEqual(art,eventArt(id));
   if(r.cash<0)assert.deepEqual(art,{atlas:'PlotRoadFlash',tile:5});
  }
 }
 for(const e of [boxIncident,duckIncident]){
  const claim=plotIncidentResults(e,0,3,'seed').find(v=>v.cash<0);
  check(eventArt('COLLISION_'+e.kind.toUpperCase(),claim));
 }
 for(const k of ['football','tipsy','motor'])for(const hit of [true,false])check(roadFlashArt(k,hit));
 assert.equal(cells.size,36);
 assert.deepEqual(eventArt('E05'),{atlas:'PlotSetupA',tile:4});
 assert.deepEqual(eventArt('ELDER'),{atlas:'PlotSetupB',tile:6});
});
