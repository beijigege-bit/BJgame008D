// Offline raster proof from the real RiderEntry node tree + shipped atlas.
// This is a layout/material proof, NOT a Creator screenshot or device test.
// Run with Node 24 and @napi-rs/canvas installed.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {registerHooks,stripTypeScriptTypes,createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=new URL('../',import.meta.url);
const test=readFileSync(new URL('tests/native-entry.test.mjs',root),'utf8');
let fake=test.split('const fake=`')[1].split('`;')[0];
fake=fake.replace('export class Color{constructor(){}fromHEX(){return this}}','export class Color{constructor(){}fromHEX(hex){this.hex=hex;return this}}')
 .replace('roundRect(){}rect(){}circle(){}clear(){}','roundRect(x,y,w,h,r){this.shape={x,y,w,h,r}}rect(x,y,w,h){this.shape={x,y,w,h,r:0}}circle(){}clear(){}');
registerHooks({resolve(spec,ctx,next){if(spec==='cc')return {url:'mock:cc',shortCircuit:true};if(spec==='cc/env')return {url:'mock:env',shortCircuit:true};if(ctx.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(spec))return next(spec+'.ts',ctx);return next(spec,ctx)},load(url,ctx,next){if(url==='mock:cc')return {format:'module',source:fake,shortCircuit:true};if(url==='mock:env')return {format:'module',source:'export const WECHAT=true,BYTEDANCE=false,HTML5=false,PREVIEW=false,DEBUG=false;',shortCircuit:true};if(url.includes('/assets/scripts/')&&url.endsWith('.ts'))return {format:'module',source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8').replace(/^ *@(?:ccclass|_decorator.property).*$/gm,''),{mode:'strip'}),shortCircuit:true};return next(url,ctx)}});
const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {Label,UITransform,Sprite,Graphics,Mask}=await import('cc');
const atlas=await loadImage(readFileSync(new URL('assets/resources/ui/Clay.png',root)));
globalThis.wx={shareAppMessage(){}};
const r=new RiderEntry();r.onLoad();await new Promise(resolve=>setImmediate(resolve));r.service.state=C.empty();
const today=C.dayKey(r.service.now()), dayStart=Date.parse(today+'T05:00:00+08:00');
const now=dayStart+23*3600000;r.service.now=()=>now;
for(let i=0;i<6;i++){
 const t=dayStart+[2,7,8,13,14,20][i]*3600000,p=C.pick(r.s,t);C.accept(r.s,p.assignmentId,t);
 C.settle(r.s,{id:'preview-'+i,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,quality:i===1?80:100,complete:true,good:true,violations:0,distance:p.order.distance},t);
}
const W=740,H=1334;
function drawSprite(ctx,sp,w,h){
 const f=sp.spriteFrame;if(!f?.rect||!w||!h)return;
 const {x,y,width:sw,height:sh}=f.rect;
 let tex=atlas,ox=x,oy=y;
 if(sp.color?.hex){
  const cn=createCanvas(sw,sh),g=cn.getContext('2d');
  g.drawImage(atlas,x,y,sw,sh,0,0,sw,sh);g.globalCompositeOperation='source-in';g.fillStyle=sp.color.hex;g.fillRect(0,0,sw,sh);tex=cn;ox=oy=0;
 }
 if(sp.type!==Sprite.Type.SLICED){ctx.drawImage(tex,ox,oy,sw,sh,-w/2,-h/2,w,h);return}
 const l=f.insetLeft||0,t=f.insetTop||0,rr=f.insetRight||0,b=f.insetBottom||0;
 const xx=[0,l,sw-rr,sw],yy=[0,t,sh-b,sh];
 const cw=Math.max(1,Math.round(w)),ch=Math.max(1,Math.round(h)),canvas=createCanvas(cw,ch),g=canvas.getContext('2d');
 const a=Math.min(1,cw/Math.max(1,l+rr)),d=Math.min(1,ch/Math.max(1,t+b));
 const X=[0,Math.round(l*a),cw-Math.round(rr*a),cw],Y=[0,Math.round(t*d),ch-Math.round(b*d),ch];
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){const sx=xx[i+1]-xx[i],sy=yy[j+1]-yy[j],dw=X[i+1]-X[i],dh=Y[j+1]-Y[j];if(sx>0&&sy>0&&dw>0&&dh>0)g.drawImage(tex,ox+xx[i],oy+yy[j],sx,sy,X[i],Y[j],dw,dh)}
 ctx.drawImage(canvas,-w/2,-h/2,w,h);
}
function draw(ctx,n){
 if(!n?.active||!n.isValid)return;
 ctx.save();ctx.translate(n.position.x,-n.position.y);ctx.rotate(-(n.eulerAngles?.z||0)*Math.PI/180);ctx.scale(n.scale.x,n.scale.y);
 const tr=n.getComponent(UITransform),w=tr?.width||0,h=tr?.height||0;
 if(n.getComponent(Mask)){ctx.beginPath();ctx.rect(-w/2,0,w,h);ctx.clip()}
 for(const c of n.components){
  if(c instanceof Sprite)drawSprite(ctx,c,w,h);
  if(c instanceof Graphics&&c.shape){const {x,y,w,h,r}=c.shape;ctx.beginPath();ctx.roundRect(x,-y-h,w,h,r||0);ctx.fillStyle=c.fillColor?.hex||'#f5f1e6';ctx.fill()}
  if(c instanceof Label){
   const bold=c.isBold?'bold':'normal',str=c.string||'',align=c.horizontalAlign===0?'left':c.horizontalAlign===2?'right':'center';
   let size=c.fontSize||26;ctx.font=bold+' '+size+'px "Noto Sans CJK SC", sans-serif';
   const width=ctx.measureText(str).width;
   if(width>w&&width>0)size=Math.min(size,size*w/width);
   ctx.font=bold+' '+size+'px "Noto Sans CJK SC", sans-serif';
   ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=c.color?.hex||'#332a23';
   if(c.enableShadow){ctx.shadowColor=c.shadowColor?.hex||'#765f3660';ctx.shadowBlur=c.shadowBlur||2;ctx.shadowOffsetY=2}
   ctx.fillText(str,align==='left'?-w/2:align==='right'?w/2:0,0,w);
  }
 }
 n.children.forEach(c=>draw(ctx,c));ctx.restore();
}
const out=fileURLToPath(new URL('doc/previews/business/',root));mkdirSync(out,{recursive:true});
const pages=[['dispatch',()=>r.dispatch()],['statistics',()=>r.history()],['career',()=>r.career()]];
const overview=createCanvas(W*3,H),g=overview.getContext('2d');
for(const [i,[name,open]] of pages.entries()){
 open();const cn=createCanvas(W,H),ctx=cn.getContext('2d');ctx.fillStyle='#f5f1e6';ctx.fillRect(0,0,W,H);ctx.translate(W/2,H/2);draw(ctx,r.content);
 writeFileSync(out+name+'.png',cn.toBuffer('image/png'));g.drawImage(cn,i*W,0);
}
writeFileSync(out+'overview.jpg',overview.toBuffer('image/jpeg',92));
const modes=createCanvas(W*3,H),mg=modes.getContext('2d');
for(const [i,name] of ['dispatch','urgent','pair'].entries()){
 r.dispatch(i);const cn=createCanvas(W,H),ctx=cn.getContext('2d');ctx.fillStyle='#f5f1e6';ctx.fillRect(0,0,W,H);ctx.translate(W/2,H/2);draw(ctx,r.content);
 writeFileSync(out+name+'.png',cn.toBuffer('image/png'));mg.drawImage(cn,i*W,0);
}
writeFileSync(out+'dispatch-modes.jpg',modes.toBuffer('image/jpeg',92));
// Actual popup nodes on a neutral backing; 3D renderer is deliberately not simulated.
const pair=C.modeOffer(r.s,'pair',now);C.accept(r.s,pair.assignmentId,now,'pair');
const {RideRun}=await import('../assets/scripts/RideRun.ts');r.run=new RideRun(C.pick(r.s,now),r.s.xp);
for(const [name,open] of [['pair-pickup',()=>{r.run.distance=60;r.pairPickup()}],['pair-handoff',()=>{r.run.secondPicked=true;r.run.distance=r.run.firstStop;r.pairHandoff()}]]){
 open();const cn=createCanvas(W,H),ctx=cn.getContext('2d');ctx.fillStyle='#bcd3ca';ctx.fillRect(0,0,W,H);ctx.translate(W/2,H/2);draw(ctx,r.modal);
 writeFileSync(out+name+'.png',cn.toBuffer('image/png'));
}
r.onDestroy();
console.log(out);
