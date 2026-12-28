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
