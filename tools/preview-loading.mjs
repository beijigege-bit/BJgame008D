// Offline layout proof of real loading node tree + exact shipped art (not Creator screenshot).
// This is a layout/material proof, NOT a Creator screenshot or device test.
// Run with Node 24 and @napi-rs/canvas installed.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {registerHooks,stripTypeScriptTypes,createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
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
globalThis.wx={shareAppMessage(){},setKeepScreenOn(o){o.success({})},createPageManager(){return {show(){return Promise.resolve()},destroy(){}}},createCanvas(){return createCanvas(740,1334)},showShareImageMenu(o){o.success({})}};
// Register the installed offline proof font; device Canvas2D uses its own fallback stack.
for(const f of ['Regular','Bold'])GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-'+f+'.ttc','Noto Sans CJK SC');
const bg=await loadImage(readFileSync(new URL('assets/resources/branding/loading_bg.jpg',root)));
const logo=await loadImage(readFileSync(new URL('assets/resources/branding/loading_logo.png',root)));
const splash=await loadImage(readFileSync(new URL('settings/rider_splash_bg.jpg',root)));
const r=new RiderEntry();r.loadingBackground={width:bg.width,height:bg.height};r.loadingLogo={width:logo.width,height:logo.height};
const textures=new Map([[r.loadingBackground,bg],[r.loadingLogo,logo]]);
r.onLoad();await new Promise(resolve=>setImmediate(resolve));r.service.state=C.empty();
const W=740,H=1334;
function drawSprite(ctx,sp,w,h){
 const f=sp.spriteFrame;if(!f?.rect||!w||!h)return;
 const {x,y,width:sw,height:sh}=f.rect;
 let tex=textures.get(f.texture)||atlas,ox=x,oy=y;
 if(sp.color?.hex){
  const cn=createCanvas(sw,sh),g=cn.getContext('2d');
  g.drawImage(tex,x,y,sw,sh,0,0,sw,sh);g.globalCompositeOperation='source-in';g.fillStyle=sp.color.hex;g.fillRect(0,0,sw,sh);tex=cn;ox=oy=0;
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
const out=fileURLToPath(new URL('doc/previews/branding/',root));mkdirSync(out,{recursive:true});
r.loading();r.setLoadingProgress(70,'正在整理奇遇素材…');
const cn=createCanvas(W,H),ctx=cn.getContext('2d');ctx.fillStyle='#f7d794';ctx.fillRect(0,0,W,H);ctx.translate(W/2,H/2);draw(ctx,r.content);
writeFileSync(out+'loading.jpg',cn.toBuffer('image/jpeg',92));
const sc=createCanvas(W,H),g=sc.getContext('2d');g.drawImage(splash,0,0,W,H);const lw=W*.8,lh=lw*logo.height/logo.width;g.drawImage(logo,(W-lw)/2,(H-lh)/2,lw,lh);
writeFileSync(out+'splash.jpg',sc.toBuffer('image/jpeg',92));r.onDestroy();
