import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks,stripTypeScriptTypes} from 'node:module';import {readFileSync} from 'node:fs';
// Component smoke test with a tiny Cocos API test double. Not a renderer or actual Creator build.
const fake=`
export const _decorator={ccclass:()=>v=>v};
export const isValid=(obj,strict=false)=>!!obj&&obj.isValid!==false&&!(strict&&obj.pendingDestroy);
export class Node{static EventType={TOUCH_START:'down',TOUCH_END:'up',TOUCH_MOVE:'move',TOUCH_CANCEL:'cancel'};constructor(name){this.name=name;this.children=[];this.isValid=true;this.active=true;this.listeners={};this.components=[];this.position={x:0,y:0,z:0};this.scale={x:1,y:1,z:1};this.eulerAngles={x:0,y:0,z:0}}addChild(n){this.children.push(n);n.parent=this}addComponent(C){const a=new C();a.node=this;a.isValid=true;this.components.push(a);return a}getComponent(C){return this.components.find(x=>x instanceof C)}destroyAllChildren(){for(const n of this.children)n.destroy();this.children=[]}destroy(){this.isValid=false;for(const c of this.components){c.isValid=false;c.node=null}for(const n of this.children)n.destroy()}setPosition(x,y,z){this.position=typeof x==='object'?x:{x,y,z}}setScale(x,y,z){this.scale=typeof x==='object'?x:{x,y,z}}setRotationFromEuler(x,y,z){this.eulerAngles=typeof x==='object'?x:{x,y,z}}lookAt(){}on(e,f,c){(this.listeners[e]||=[]).push([f,c])}}
export class Component{node=new Node('entry');scheduleOnce(f){f()}}
export class Color{constructor(){}fromHEX(){return this}}
export class Vec3{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}set(x,y,z){Object.assign(this,{x,y,z})}}
export class Vec2{constructor(x,y){this.x=x;this.y=y}}
export class Rect{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
export class Size{constructor(width,height){Object.assign(this,{width,height})}}
export class Camera{static ClearFlag={SOLID_COLOR:7,DEPTH_ONLY:2};static ProjectionType={ORTHO:0};convertToUINode(v){return new Vec3(v.x*45,v.y*40-90,0)}}
export class EffectAsset{};export class Canvas{};export class DirectionalLight{};export class Material{initialize(){}setProperty(){}destroy(){}};export class Mesh{destroy(){}};export class MeshRenderer{setMaterial(){}}
export const primitives={sphere:()=>({}),cylinder:()=>({}),cone:()=>({}),box:()=>({})};export const utils={createMesh:()=>new Mesh()};
export const Layers={Enum:{UI_2D:1,DEFAULT:2}};
export class Graphics{moveTo(){}lineTo(){}close(){}fill(){}stroke(){}roundRect(){}rect(){}circle(){}clear(){}}
export class Label{static HorizontalAlign={LEFT:0,CENTER:1,RIGHT:2};static VerticalAlign={CENTER:1};static Overflow={SHRINK:2}}
export class UITransform{setContentSize(width,height){this.width=width;this.height=height}setAnchorPoint(x,y){this.anchorPoint={x,y}}}
export class Mask{}
export class ScrollView{
 getMaxScrollOffset(){return new Vec2(0,Math.max(0,this.content.getComponent(UITransform).height-this.node.getComponent(UITransform).height))}
 scrollToOffset(v){this.content.setPosition(0,v.y,0)}
}
export class Sprite{static SizeMode={CUSTOM:0};static Type={SIMPLE:0,SLICED:1}};export class SpriteFrame{destroy(){}};export class Texture2D{reset(){} uploadData(){} destroy(){}};export class RenderTexture{reset(){}destroy(){}};
export class AudioClip{}
export class AudioSource{
 playing=false;starts=0;
 play(){this.playing=true;this.starts++}
 stop(){this.playing=false}
}
export const resources={load:(path,type,cb)=>cb(null,new type())};
export class EventTouch{};export class EventKeyboard{};export class Game{static EVENT_HIDE='hide';static EVENT_SHOW='show'};
export const game={on(){},off(){}};export const input={on(){},off(){}};export const Input={EventType:{}};export const KeyCode={};
export const screen={windowSize:{width:740,height:1334}};export const view={setDesignResolutionSize(){},on(){},off(){}};export const ResolutionPolicy={SHOW_ALL:0};
const storage=new Map();export const sys={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
`;
registerHooks({resolve(spec,ctx,next){if(spec==='cc')return {url:'mock:cc',shortCircuit:true};if(spec==='cc/env')return {url:'mock:env',shortCircuit:true};if(ctx.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(spec))return next(spec+'.ts',ctx);return next(spec,ctx)},load(url,ctx,next){if(url==='mock:cc')return {format:'module',source:fake,shortCircuit:true};if(url==='mock:env')return {format:'module',source:'export let WECHAT=false,BYTEDANCE=false,HTML5=true,PREVIEW=false,DEBUG=false;export function select(w,d,h,p=false,debug=false){WECHAT=w;BYTEDANCE=d;HTML5=h;PREVIEW=p;DEBUG=debug;}',shortCircuit:true};if(url.includes('/assets/scripts/')&&url.endsWith('.ts'))return {format:'module',source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8').replace(/^ *@(?:ccclass|_decorator.property).*$/gm,''),{mode:'strip'}),shortCircuit:true};return next(url,ctx)}})
test('native component enters lobby, accepts one system order, displays event, settles and returns without reroll',async()=>{const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');const r=new RiderEntry();r.onLoad();await new Promise(resolve=>setImmediate(resolve));assert.equal(r.page,'lobby');const first=r.service.pick();assert.equal(first.order.id,'O01');r.dispatch();await r.acceptOrder();assert.equal(r.page,'run');assert.equal(r.service.pick().accepted,true);assert.equal(r.run.assignmentId,first.assignmentId);r.pause();assert.equal(r.page,'pause');r.showRun();
 const popupTimes=[];let count=0;
 while(count++<2400&&r.page!=='settle'){
  if(r.page==='run'){
   // Follow the actual authored gates and safe parking markers.
   const run=r.run,next=run.nextGate;
   if(run.distance>=run.parkingAt){run.lane=run.stopLane;run.held=false}
   else if(next){run.lane=next.lane;run.held=next.kind!=='slow'||(next.at-run.distance)*run.worldScale>18}
   r.update(.05);
   if(r.page==='gate'||r.page==='event'){const at=run.liveSeconds;assert.ok(at>=10-1e-7);assert.ok(!popupTimes.length||at-popupTimes.at(-1)>5);popupTimes.push(at)}
  }else if(r.page==='gate'){
   const enc=r.run.trip.pending;assert.ok(enc);const {time,distance}=r.run;
   r.update(.1);assert.equal(r.run.time,time);assert.equal(r.run.distance,distance);
   action(r.modal,enc.incident.choices[0].label);assert.equal(r.run.time,time-r.run.roadEvents.at(-1).seconds);
   action(r.modal,'继续送餐');
  }else if(r.page==='event'){r.resolve(true);assert.equal(r.page,'reveal');r.showRun()}
  else assert.fail('unexpected page '+r.page);
 }
 await new Promise(resolve=>setImmediate(resolve));assert.equal(r.page,'settle');assert.equal(r.s.ledger.length,1);
 const rec=r.s.ledger[0];assert.equal(rec.eventId,'E01');assert.ok(rec.complete);assert.ok(rec.roadEvents.some(v=>v.kind==='gate'));assert.ok(rec.roadEvents.some(v=>v.kind==='signal'));assert.ok(popupTimes.length);
 r.lobby();assert.notEqual(r.service.pick().assignmentId,first.assignmentId);r.onDestroy()})

const all=(p)=>p?[p,...p.children.flatMap(all)]:[];
const labels=n=>n.components.filter(c=>typeof c.string==='string');
const labelText=p=>all(p).flatMap(labels).map(c=>c.string);
const button=(p,t)=>all(p).find(n=>n.name==='ClayAction'&&n.children.some(c=>labels(c).some(l=>l.string===t)));
function fire(b,kind='up'){assert.ok(b,'target button exists');for(const [fn,ctx] of b.listeners[kind]||[])fn.call(ctx,{propagationStopped:false,getID:()=>0,getUILocation:()=>({x:0,y:0})});}
function action(p,t){const b=button(p,t);assert.ok(b?.listeners.up?.length,'active button '+t);fire(b);}
const flush=()=>new Promise(r=>setImmediate(r));
test('a toast timeout cannot dereference a destroyed Label or remove a newer page',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 let expire;
 r.scheduleOnce=fn=>{expire=fn};
 r.notice('已关闭录屏设置');
 const label=all(r.modal).flatMap(labels).find(l=>l.string==='已关闭录屏设置');
 assert.ok(label);
 r.career();
 label.node=null; // Creator releases Component.node after a deferred destroy.
 assert.doesNotThrow(expire);
 assert.ok(labelText(r.content).some(s=>s.includes('生涯永久总战绩')));
 r.onDestroy();
});
test('accelerator captures one finger, steers during drag and resets on release, cancellation or hide',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
 const b=r.accelerator,home={...b.position};
 const send=(type,x,y,id=1)=>{
  for(const [fn,ctx] of b.listeners[type])fn.call(ctx,{getID:()=>id,getUILocation:()=>({x,y})});
 };
 assert.ok(labelText(b).includes('按住加速'));
 assert.equal(all(r.content).filter(n=>n.name==='LaneHint').length,2);
 send('down',350,150);send('move',285,230);
 assert.equal(r.run.lane,0);assert.equal(b.position.x,home.x-65);assert.equal(b.position.y,home.y+80);
 send('move',285,230);assert.equal(r.run.lane,0);
 r.touchEnd({getID:()=>2});assert.ok(r.run.held);
 send('move',353,181);assert.equal(r.run.lane,1);
 send('up',353,181);assert.equal(r.run.held,false);
 r.update(.08);r.update(.08);assert.deepEqual(b.position,home);
 send('down',350,150);send('move',530,350);send('cancel',530,350);
 assert.equal(r.run.held,false);r.update(.08);r.update(.08);assert.deepEqual(b.position,home);
 send('down',350,150);send('move',270,250);r.onHide();
 assert.equal(r.run.held,false);assert.deepEqual(b.position,home);
 r.onShow();r.onDestroy();
});
test('runner pace increases visible travel, while speed display and obstacle positions stay tied to the run',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
 const run=r.run,world=r.world,normal=world.camera.fov;
 run.held=true;
 for(let i=0;i<60;i++){r.update(1/60);assert.ok(run.speed<=25)}
 assert.equal(r.speed.string,'25 km/h');
 assert.ok(world.camera.fov>normal);
 assert.ok(Math.abs(world.playerAt-run.distance*run.worldScale)<1e-6);
 const hazard=run.obstacles[0],obstacle=world.obstacles.get(hazard);
 assert.ok(obstacle.active);
 assert.ok(Math.abs(obstacle.position.z+(hazard.at-run.distance)*run.worldScale)<1e-6);
 const before=world.playerAt,start=run.distance;
 for(let i=0;i<60;i++)r.update(1/60);
 assert.ok(Math.abs(world.playerAt-before-(run.order.distance/run.timing.coast)*run.worldScale*(1+run.timing.gain))<.03);
 assert.ok(Math.abs(run.distance-start-run.order.distance/run.timing.coast*(1+run.timing.gain))<.05);
 run.distance=run.parkingAt;world.update(run);assert.ok(world.stopPad.active);
 r.onDestroy();
});
test('clay atlas is scene-bound, filtered and has padding between every sprite',async()=>{
 const read=path=>readFileSync(new URL('../assets/'+path,import.meta.url));
 const image=read('resources/ui/Clay.png'),width=image.readUInt32BE(16),height=image.readUInt32BE(20);
 const scene=JSON.parse(read('scenes/Rider.scene')),meta=JSON.parse(read('resources/ui/Clay.png.meta'));
 const texture=Object.values(meta.subMetas).find(t=>t.importer==='texture');
 assert.equal(scene[3].uiTexture.__uuid__,texture.uuid);
 for(const key of ['minfilter','magfilter','mipfilter'])assert.equal(texture.userData[key],'linear');
 const {frames}=await import('../assets/scripts/ClayFrames.ts');
 const entries=Object.entries(frames);
 for(const [i,[name,[x,y,w,h,pad,sx,sy]]] of entries.entries()){
  assert.ok(x>=6&&y>=6&&x+w<=width-6&&y+h<=height-6,name+' inside atlas');
  assert.ok(2*sx<w&&2*sy<h&&pad<=sx&&(!sy||pad<=sy),name+' valid insets');
  for(const [other,[l,t,a,b]] of entries.slice(0,i)){
   assert.ok(x+w+12<=l||l+a+12<=x||y+h+12<=t||t+b+12<=y,name+' overlaps '+other);
  }
 }
});
test('aspect changes move the HUD and controls together with their touch bounds, progress stays anchored',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{screen}=await import('cc');
 const {default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
 const original=screen.windowSize;
 try{
  assert.equal(r.top.position.y,0);
  screen.windowSize={width:393,height:852};r.reframe();
  assert.ok(r.top.position.y>0&&r.bottom.position.y===-r.top.position.y);
  const frame=r.ui.frame('cream');
  r.dispatch();await r.acceptOrder();
  assert.equal(r.ui.frame('cream'),frame);
  assert.equal(r.bar.node.active,false);
  for(const fraction of [.001,.35,.7,1]){
   r.run.distance=r.run.order.distance*fraction;r.refreshHUD();
   const bar=r.bar,width=bar.width*bar.node.scale.x;
   assert.equal(bar.node.active,true);
   assert.ok(Math.abs(width-308*fraction)<.001);
   assert.ok(Math.abs(bar.node.position.x-width/2)<.001);
  }
  screen.windowSize=original;r.reframe();
  assert.equal(r.top.position.y,0);
 }finally{screen.windowSize=original;r.onDestroy()}
});
function boundsFor(p){
 // Check actual node positions/sizes for modal touch targets; exclude the
 // intentionally oversized dimmer and visual-only background decoration.
 return all(p).filter(n=>n.name==='ClayAction').map(n=>{
  const t=n.components.find(c=>typeof c.width==='number'),x=n.position.x+370,y=667-n.position.y;
  assert.ok(t,'button bounds must have UITransform');
  return {n,x0:x-t.width/2,x1:x+t.width/2,y0:y-t.height/2,y1:y+t.height/2,t};
 })
}
function checkButtons(p){
 const b=boundsFor(p);for(const q of b){
  assert.ok(q.x0>=26&&q.x1<=714&&q.y0>=125&&q.y1<=1240,'button in modal safe area');
  assert.ok(q.t.width>=48&&q.t.height>=48,'thumb-sized button');
 }
 for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){
  const a=b[i],c=b[j];assert.ok(a.x1<=c.x0+.25||c.x1<=a.x0+.25||a.y1<=c.y0+.25||c.y1<=a.y0+.25,'modal buttons must not overlap');
 }
}
test('clay panels expose locked dispatch, safe thumb zones, history and vehicle studio',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),r=new RiderEntry();r.onLoad();await flush();
 // Storage is shared by the module test double; reset the second test to new player.
 const {default:C}=await import('../assets/scripts/RiderCore.ts');
 r.service.state=C.empty();r.lobby();
 r.dispatch();assert.ok(button(r.content,'接单出发'));assert.ok(!button(r.content,'拒接 0'));
 const first=r.service.pick().assignmentId;fire(all(r.content).find(n=>n.name==='DispatchSettings'));assert.equal(r.page,'settings');action(r.modal,'完成设置');assert.equal(r.service.pick().assignmentId,first);
 r.settings();checkButtons(r.modal);assert.ok(button(r.modal,'短途'));assert.equal(button(r.modal,'短途').listeners.up,undefined);action(r.modal,'完成设置');
 r.s.xp=400;r.settings();checkButtons(r.modal);action(r.modal,'短途');await flush();
 assert.equal(C.dispatchState(r.s).settings.distance,'near');assert.equal(r.page,'settings');action(r.modal,'完成设置');
 r.dispatch();assert.ok(button(r.content,'拒接 3'));
 r.gear();checkButtons(r.modal);assert.ok(all(r.modal).some(n=>n.name==='Studio'));action(r.modal,'×');
 r.history();assert.ok(labelText(r.content).includes('暂无记录'));assert.equal(button(r.content,'上一页').listeners.up,undefined);action(r.content,'生涯');assert.ok(labelText(r.content).includes('全部日期'));fire(all(r.content).find(n=>n.name==='BusinessNav0'));assert.equal(r.page,'dispatch');
 r.career();assert.ok(labelText(r.content).includes('我的最佳单次记录'));fire(all(r.content).find(n=>n.name==='BusinessNav0'));assert.equal(r.page,'dispatch');r.onDestroy();
});
test('preview teardown releases resources once when Cocos has already destroyed the child nodes',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.gear(2);
 const w=r.world;
 w.inspectEvent('E01',false);
 const assets=[w.preview,...w.materials,...w.meshes.values()],released=new Set();
 for(const asset of assets)asset.destroy=()=>{assert.ok(!released.has(asset));released.add(asset)};
 // Cocos destroys child nodes before calling onDestroy on the parent component.
 w.root.destroy();w.studioCamera.node=null;
 for(const node of [w.root,w.showcase]){
  node.destroy=()=>assert.fail('destroyed node visited twice');
  Object.defineProperty(node,'active',{set:()=>assert.fail('destroyed node toggled')});
 }
 r.onDestroy();w.destroy();
 assert.equal(released.size,assets.length);
 assert.equal(w.preview,undefined);assert.equal(w.studioCamera,undefined);assert.equal(w.showcase,undefined);
});

test('one offscreen camera isolates equipment and events use independent 2D images',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();r.gear(2);
 const w=r.world,cam=w.studioCamera,texture=w.preview,frame=r.studioFrame;
 const target=texture.window={width:832,height:480};
 const redirected={width:393,height:852};
 const output=cam.camera={window:redirected,changeTargetWindow(v){this.window=v},setFixedSize(width,height){this.width=width;this.height=height}};
 function checkStudio(){
  assert.equal(w.studioCamera,cam);assert.equal(cam.node.active,true);assert.equal(cam.targetTexture,texture);
  assert.equal(r.studioFrame,frame);assert.equal(frame.texture,texture);
  assert.ok(cam.priority<w.camera.priority);assert.equal(cam.visibility&w.camera.visibility,0);
  assert.ok(all(w.showcase).every(n=>n.layer===cam.visibility));
  assert.equal(output.window,target);assert.equal(output.width,832);assert.equal(output.height,480);
 }
 r.update(.03);checkStudio();
 for(const level of [1,0,1,2,3]){
  const previous=w.showcase;r.gear(level);checkStudio();assert.equal(previous.active,false);
  assert.ok(all(w.showcase).some(n=>n.name==='Vehicle'+level));
 }
 output.width=740;output.height=1334;r.update(.03);checkStudio();
 action(r.modal,'×');assert.equal(cam.node.active,false);assert.equal(w.showcase,undefined);
 r.dispatch();await r.acceptOrder();r.run.eventStarted=true;r.event();assert.equal(cam.node.active,false);assert.ok(all(r.modal).some(n=>n.name==='EventIllustration'));
 r.update(.03);r.resolve(true);assert.equal(cam.node.active,false);assert.ok(all(r.modal).some(n=>n.name==='EventIllustration'));r.showRun();assert.equal(cam.node.active,false);assert.equal(w.showcase,undefined);
 r.onDestroy();
});

test('all event pages use distinct 2D comic setup and reveal; choice, timing, hold and receipt buttons remain operable',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
 r.pause(true);checkButtons(r.modal);action(r.modal,'继续配送');assert.equal(r.page,'run');
 for(const event of C.events){
  r.run.event=event;r.run.eventStarted=true;r.run.eventDone=false;
  r.event();checkButtons(r.modal);assert.ok(all(r.modal).some(n=>n.name==='EventIllustration'));assert.ok(!all(r.modal).some(n=>n.name==='EventStudio'));
  if(event.kind==='choice')action(r.modal,event.options[event.correct]);
  else if(event.kind==='timing'){r.mini.value=.5;action(r.modal,'安全确认')}
  else{
   const hold=button(r.modal,'长按校正 · 松手回弹');fire(hold,'down');assert.equal(r.mini.held,true);fire(hold,'cancel');assert.equal(r.mini.held,false);r.resolve(true);
  }
  assert.equal(r.page,'reveal');checkButtons(r.modal);assert.ok(all(r.modal).some(n=>n.name==='EventIllustration'));action(r.modal,'继续配送');assert.equal(r.page,'run');
 }
 const out={food:'小笼包',place:'阳光小区',income:14,gross:18,penalty:4,xp:24,quality:91,complete:true,tag:'安全配送',eventTitle:'手搓导航'};
 r.receipt(out,false);checkButtons(r.modal);assert.equal(r.shareButton,undefined);assert.equal(r.recordLabel,undefined);assert.ok(!button(r.modal,'分享给好友'));assert.ok(button(r.modal,'再跑一单'));
 action(r.modal,'再跑一单');assert.equal(r.page,'lobby');r.onDestroy();
});
test('lobby street is animated rather than baked; event previews release mesh resources; paused distance remains stable',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
 const world=r.world,cars=world.city.filter(x=>x.spec.kind==='compact'),car=cars.find(x=>x.node.active);assert.ok(car);
 const pos={...car.node.position},wheel={...car.wheels[0].eulerAngles};r.update(.08);assert.notDeepEqual(car.node.position,pos);assert.notDeepEqual(car.wheels[0].eulerAngles,wheel);
 assert.equal(world.rider.eulerAngles.y,34);assert.equal(world.head.eulerAngles.z,0);
 r.dispatch();await r.acceptOrder();r.pause(true);const distance=r.run.distance,ambient=world.elapsed;r.update(.1);assert.ok(world.elapsed>ambient);assert.equal(r.run.distance,distance);r.showRun();
 r.run.event=C.events[0];r.run.eventStarted=true;r.event();assert.equal(world.eventMotion.length,0);
 const first=all(r.modal).find(n=>n.name==='EventIllustration');assert.ok(first.plotArtKey.startsWith('PlotSetup'));
 r.resolve(true);const revealed=all(r.modal).find(n=>n.name==='EventIllustration');assert.ok(revealed.plotArtKey.startsWith('PlotReveal'));const scale={...revealed.scale};r.update(.1);assert.notDeepEqual(revealed.scale,scale);r.showRun();assert.equal(world.eventMotion.length,0);r.onDestroy();
});

test('ride sounds follow controls, impacts and page transitions, with persistent mute',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');
 const {default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
 const source=key=>r.sounds.sources.get(key);
 const toggle=()=>fire(all(r.content).find(n=>n.name==='SoundToggle'));
 const stopped=()=>[...r.sounds.sources.values()].every(s=>!s.playing);
 assert.ok(stopped());
 for(const key of r.sounds.sources.keys()){
  const path=new URL('../assets/resources/sfx/'+key+'.mp3',import.meta.url);
  assert.ok(readFileSync(path).length>0);
  assert.equal(JSON.parse(readFileSync(new URL(path.href+'.meta'),'utf8')).importer,'audio-clip');
 }
 toggle();assert.equal(r.sounds.enabled,false);
 r.dispatch();await r.acceptOrder();assert.ok(stopped());
 toggle();assert.equal(r.sounds.enabled,true);
 const wind=source('wind'),rolling=source('rolling');
 assert.ok(wind.playing&&rolling.playing&&wind.loop&&rolling.loop);
 const quiet=wind.volume;
 r.run.held=true;r.run.shift(1);r.update(.05);
 r.run.shift(1);r.update(.08);r.update(.08);
 assert.equal(source('turn').starts,1);assert.equal(source('boost').starts,1);
 assert.ok(wind.volume>quiet);assert.equal(wind.starts,1);
 r.run.held=false;r.run.liveSeconds=12;
 const cross=(type,lane)=>{
  r.run.obstacles=[{type,lane,at:r.run.distance+.01,hit:false}];r.update(.02);r.update(.02);
 };
 cross('cone',0);
 for(let i=0;i<5;i++)r.update(.06); // Brake before the bump.
 assert.ok(r.run.speed<=17.5);cross('bump',2);
 assert.equal(source('bump').starts,0);
 cross('water',2);cross('box',2);
 assert.equal(source('water').starts,1);assert.equal(source('box_hit').starts,1);assert.equal(source('bump').starts,0);
 assert.equal(r.page,'gate');action(r.modal,'靠边停好，帮忙收拾');action(r.modal,'继续送餐');const priorEvents=source('event').starts;
 r.onHide();assert.ok(stopped());r.onShow();assert.ok(wind.playing&&rolling.playing);
 r.pause();assert.ok(!wind.playing&&!rolling.playing);
 r.onHide();r.onShow();assert.ok(stopped());
 r.showRun();r.run.liveSeconds+=5.1;r.run.distance=r.run.eventAt-.01;r.update(.02);
 assert.equal(source('event').starts,priorEvents+1);assert.ok(!wind.playing&&!rolling.playing);
 const priorClear=source('clear').starts,priorMiss=source('miss').starts;r.resolve(true);assert.equal(source('clear').starts+source('miss').starts,priorClear+priorMiss+1);
 r.showRun();toggle();assert.ok(stopped());r.onDestroy();
 const next=new RiderEntry();next.onLoad();await flush();
 assert.equal(next.sounds.enabled,false);next.sounds.toggle();next.onDestroy();
});
test('experience trail disappears at pickup, bursts and flies to EXP HUD, sounds once and resets on pause',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
 assert.equal(r.xpHud.string,'EXP 0');const first=r.run.pickups[0],world=r.world,sound=r.sounds.sources.get('xp');
 const v=world.experienceNodes.get(first);r.run.distance=first.at-.22;r.run.x=0;r.run.lane=1;r.world.update(r.run);assert.equal(v.node.active,true);
 r.update(.03);assert.equal(r.xpHud.string,'EXP 1');assert.equal(v.node.active,false);assert.equal(world.experienceBursts.length,1);assert.equal(r.xpFlights.length,1);assert.equal(sound.starts,1);
 for(let i=0;i<7;i++)r.update(.09);assert.ok(!world.experienceBursts.some(b=>b.pickup===first));assert.ok(r.xpFlights.length<=1);assert.ok(sound.starts>=1);
 // Pause destroys transient UI without losing the already collected, pending XP.
 const xp=r.run.experience;r.pause();assert.equal(r.xpFlights.length,0);r.showRun();assert.equal(r.xpHud.string,'EXP '+xp);assert.equal(r.s.xp,0);
 r.run.distance=r.run.order.distance-.01;r.run.eventStarted=true;r.run.eventDone=true;r.run.quality=100;r.run.lane=r.run.stopLane;
 r.update(.03);await flush();assert.equal(r.page,'settle');assert.equal(r.lastResult.xpPickup,xp);assert.equal(r.lastResult.xp,r.lastResult.xpBase+xp);assert.ok(labelText(r.modal).some(t=>t.includes('拾取 +'+xp)));r.onDestroy();
});

test('WeChat build uses wx only even when tt alias exists; actual lobby and receipt expose card share, no recording',async()=>{
 const {select}=await import('cc/env'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const calls=[],callbacks={},oldWx=globalThis.wx,oldTt=globalThis.tt;
 globalThis.wx={
  onShareAppMessage(cb){callbacks.share=cb;calls.push('register')},offShareAppMessage(cb){assert.equal(cb,callbacks.share);calls.push('unregister')},
  showShareMenu(o){assert.deepEqual(o.menus,['shareAppMessage']);calls.push('menu')},
  shareAppMessage(o){calls.push(o)},
  getWindowInfo(){return {windowWidth:393,windowHeight:852,statusBarHeight:59,safeArea:{left:0,right:393,top:59,bottom:818}}},
  getMenuButtonBoundingClientRect(){return {left:290,right:380,top:65,bottom:95}}
 };
 globalThis.tt=new Proxy({}, {get(){throw Error('WeChat must not access tt')}});
 select(true,false,false);
 let r;
 try{
  r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
  assert.equal(r.platform.channel,'wechat');assert.equal(r.recorder.state().state,'unsupported');assert.deepEqual(calls,['register','menu']);
  assert.equal(callbacks.share().title,'《外卖骑手模拟器》前面是减速带，后座是麻辣烫！');assert.equal(callbacks.share().query,'from=share');
  assert.ok(!all(r.content).some(n=>n.name==='RecordToggle'));const share=all(r.content).find(n=>n.name==='CardShare');assert.ok(share);
  fire(share);assert.equal(calls.length,3);assert.equal(calls[2].channel,undefined);assert.equal(calls[2].title,callbacks.share().title);
  const orig=r.s.recording;r.dispatch();await r.acceptOrder();assert.equal(r.recordLabel,undefined);assert.equal(r.s.recording,orig);
  assert.equal(r.recorder.state().state,'unsupported');assert.ok(!labelText(r.content).some(s=>s.includes('录屏')));
  const out={food:'小笼包',place:'阳光小区',income:14,gross:18,penalty:4,xp:24,quality:91,complete:true,tag:'安全配送'};
  r.receipt(out,false);checkButtons(r.modal);assert.ok(button(r.modal,'分享给好友'));assert.ok(button(r.modal,'再跑一单'));
  assert.ok(!labelText(r.modal).some(s=>/录屏|发布本单视频|抖音|¥/.test(s)));
  const xp=r.s.xp,ledger=r.s.ledger.length;
  action(r.modal,'分享给好友');assert.equal(calls.length,4);assert.equal(r.s.xp,xp);assert.equal(r.s.ledger.length,ledger);
  assert.match(calls[3].title,/^《外卖骑手模拟器》.*91%/);
  assert.equal(calls[3].channel,undefined);assert.equal(calls[3].query,'from=share');action(r.modal,'再跑一单');
  assert.equal(r.page,'lobby');r.onDestroy();r=undefined;assert.equal(calls.at(-1),'unregister');
 }finally{r?.onDestroy();select(false,false,true);globalThis.wx=oldWx;globalThis.tt=oldTt}
});

test('Douyin build preserves real native video pipeline and never calls wx, including receipt user gesture',async()=>{
 const {select}=await import('cc/env'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const oldWx=globalThis.wx,oldTt=globalThis.tt,cb={},calls=[];
 globalThis.wx=new Proxy({}, {get(){throw Error('Douyin must not access wx')}});
 globalThis.tt={
  getGameRecorderManager(){return {start(o){calls.push(['start',o]);cb.start()},stop(){calls.push(['stop']);cb.stop({videoPath:'valid.mp4'})},onStart(f){cb.start=f},onStop(f){cb.stop=f},onError(f){cb.error=f},offStart(){},offStop(){},offError(){}}},
  getFileSystemManager(){return {accessSync(path){assert.equal(path,'valid.mp4')}}},
  shareAppMessage(o){calls.push(['share',o])},
 };
 select(false,true,false);let r;
 try{
  r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
  assert.equal(r.platform.channel,'douyin');assert.ok(all(r.content).find(n=>n.name==='RecordToggle'));assert.ok(!all(r.content).find(n=>n.name==='CardShare'));
  r.dispatch();await r.acceptOrder();assert.equal(calls[0][0],'start');assert.equal(r.recorder.state().state,'recording');
  r.recorder.startAt=Date.now()-6000;
  const out={food:'小笼包',place:'阳光小区',income:14,gross:18,penalty:4,xp:24,quality:91,complete:true};
  r.receipt(out,false);r.recorder.finish(r.attempt);checkButtons(r.modal);
  assert.ok(!button(r.modal,'分享给好友'));assert.equal(r.shareLabel.string,'发布本单视频');assert.equal(calls.length,2);
  action(r.modal,'发布本单视频');assert.equal(calls[2][1].channel,'video');assert.equal(calls[2][1].extra.videoPath,'valid.mp4');
  assert.match(calls[2][1].title,/^外卖骑手模拟器/);assert.ok(calls[2][1].extra.hashtag_list.includes('外卖骑手模拟器'));
  calls[2][1].fail({});assert.equal(r.shareLabel.string,'发布本单视频');
  action(r.modal,'再跑一单');assert.equal(r.page,'lobby');
 }finally{r?.onDestroy();select(false,false,true);globalThis.wx=oldWx;globalThis.tt=oldTt}
});

test('Browser and unknown builds do not inspect injected host aliases or render unavailable actions',async()=>{
 const {select}=await import('cc/env'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const oldWx=globalThis.wx,oldTt=globalThis.tt,host=new Proxy({}, {get(){throw Error('no SDK access')}});
 globalThis.wx=globalThis.tt=host;
 let r;
 try{
  for(const mode of [[false,false,true,'web'],[true,true,false,'other'],[false,false,false,'other']]){
   select(...mode.slice(0,3));r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
   assert.equal(r.platform.channel,mode[3]);assert.equal(r.platform.canShareCard,false);
   assert.ok(!all(r.content).some(n=>['RecordToggle','CardShare'].includes(n.name)));
   r.receipt({food:'食物',place:'地址',income:9,gross:9,penalty:0,xp:10,quality:100,complete:true},false);
   checkButtons(r.modal);assert.ok(!button(r.modal,'分享给好友'));assert.ok(!button(r.modal,'发布本单视频'));assert.ok(button(r.modal,'再跑一单'));
   r.onDestroy();r=undefined;
  }
 }finally{r?.onDestroy();select(false,false,true);globalThis.wx=oldWx;globalThis.tt=oldTt}
});

test('platform request and login use only selected native transport, offline save keys remain compatible',async()=>{
 const {RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{RiderService}=await import('../assets/scripts/RiderService.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},calls=[];
 const host={login(o){calls.push('login');o.success({code:'one-time-code'})},request(o){calls.push(o);o.success({statusCode:201,data:{ok:true}})}};
 const old=C.empty();old.xp=174;old.recording=false;store.set('rider-native-v1',JSON.stringify(old));
 const wx=new RiderPlatform('wechat',host,storage,{}),service=new RiderService(wx);
 await service.init();assert.equal(service.state.xp,174);assert.equal(service.state.recording,false);assert.equal(calls.length,0);
 assert.equal(JSON.parse(store.get('rider-native-v1')).xp,174);
 assert.equal(await wx.loginCode(),'one-time-code');
 assert.deepEqual(await wx.requestJson('https://example.com/api',{x:1},'token'),{ok:true});
 assert.equal(calls[1].method,'POST');assert.deepEqual(calls[1].header,{Authorization:'Bearer token','Content-Type':'application/json'});
 await wx.requestJson('https://example.com/api');assert.equal(calls[2].method,'GET');assert.equal(calls[2].data,undefined);
 await assert.rejects(wx.requestJson('http://example.com'),/HTTPS/);assert.equal(calls.length,3);
 const noSdk=new RiderPlatform('wechat',undefined,storage,{});await assert.rejects(noSdk.requestJson('https://example.com'),/不支持/);await assert.rejects(noSdk.loginCode(),/不支持/);
});

test('credential-free ad IDs stay disabled; configured native ads distinguish ended, abandoned, errors and disposal',async()=>{
 const {RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),storage={getItem:()=>null,setItem(){}};
 const calls=[],callbacks={};let attempts=0,failFirst=false;
 const ad=()=>({show(){calls.push('show');attempts++;return failFirst&&attempts===1?Promise.reject(Error('load first')):Promise.resolve()},load(){calls.push('load');return Promise.resolve()},onClose(f){callbacks.close=f},onError(f){callbacks.error=f},offClose(f){assert.equal(f,callbacks.close);calls.push('offClose')},offError(f){assert.equal(f,callbacks.error);calls.push('offError')},destroy(){calls.push('destroy')}});
 const host={createRewardedVideoAd(o){calls.push(o.adUnitId);return ad()},createInterstitialAd(o){calls.push(o.adUnitId);return ad()}};
 const off=new RiderPlatform('wechat',host,storage,{});
 assert.equal(await off.showAd('rewarded'),'unavailable');assert.equal(calls.length,0);
 const wx=new RiderPlatform('wechat',host,storage,{rewardedAdUnitId:'wx-r',interstitialAdUnitId:'wx-i'});
 let pending=wx.showAd('rewarded');assert.equal(await wx.showAd('rewarded'),'busy');callbacks.close({isEnded:false});assert.equal(await pending,'closed');
 pending=wx.showAd('rewarded');const previous=callbacks.close;previous({isEnded:true});previous({isEnded:true});assert.equal(await pending,'completed');
 pending=wx.showAd('rewarded');callbacks.close();assert.equal(await pending,'closed');
 pending=wx.showAd('interstitial');callbacks.error({});assert.equal(await pending,'error');
 attempts=0;failFirst=true;pending=wx.showAd('rewarded');await flush();assert.equal(attempts,2);assert.ok(calls.includes('load'));callbacks.close({isEnded:true});assert.equal(await pending,'completed');
 const tt=new RiderPlatform('douyin',host,storage,{rewardedAdUnitId:'tt-r'});pending=tt.showAd('rewarded');assert.ok(calls.includes('tt-r'));tt.dispose();assert.equal(await pending,'unavailable');assert.equal(await tt.showAd('rewarded'),'unavailable');
 assert.equal(calls.filter(c=>c==='destroy').length,6);
});

test('native safe area adapts tall and standard portrait while keeping browser layout unchanged',async()=>{
 const {controlAnchors,RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts');
 const storage={getItem:()=>null,setItem(){}};
 for(const [w,h,top,bottom,capLeft,capBottom] of [[375,667,44,633,285,72],[393,852,59,818,290,95],[320,568,24,544,216,52],[768,1024,25,1004,630,55]]){
  const sdk={getWindowInfo:()=>({windowWidth:w,windowHeight:h,safeArea:{left:0,right:w,top,bottom},statusBarHeight:top}),getMenuButtonBoundingClientRect:()=>({left:capLeft,right:w-8,top,bottom:capBottom})};
  const wx=new RiderPlatform('wechat',sdk,storage,{}),insets=wx.insets(),a=controlAnchors(w,h,740,1334,insets);
  const scale=Math.min(w/740,h/1334),vh=h/scale,vw=w/scale,y0=(1334-vh)/2,x0=(740-vw)/2;
  assert.ok(63-a.top>=y0+top/scale+9.99);
  if(x0+capLeft/scale<520)assert.ok(63-a.top>=y0+capBottom/scale+11.99);
  assert.ok(1312-a.bottom<=y0+bottom/scale-9.99);
 }
 const original=controlAnchors(393,852,740,1334,null);assert.equal(original.top,-original.bottom);
 const fallback=new RiderPlatform('wechat',{getSystemInfoSync:()=>({windowWidth:375,windowHeight:667,statusBarHeight:44}),getMenuButtonBoundingClientRect(){throw Error('unsupported')}},storage,{});
 assert.equal(fallback.insets().top,44/667);
});

test('GM requires confirmation, resets an accepted order and persists fresh progress without changing recording',async()=>{
 const {select}=await import('cc/env'),{sys}=await import('cc'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts');
 const {RiderService}=await import('../assets/scripts/RiderService.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const key='rider-native-v1',oldSaved=sys.localStorage.getItem(key),s=C.empty(),p=C.pick(s);
 C.accept(s,p.assignmentId);
 C.settle(s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,quality:100,complete:true});
 s.xp=400;s.recording=false;
 assert.ok(C.setPreferences(s,{distance:'near'}).ok);
 assert.ok(C.refuse(s,C.pick(s).assignmentId).ok);
 assert.ok(C.accept(s,C.pick(s).assignmentId).ok);
 select(false,false,true,true);let r;
 try{
  sys.localStorage.setItem(key,JSON.stringify(s));
  r=new RiderEntry();r.onLoad();await flush();
  const before=sys.localStorage.getItem(key);
  assert.ok(labelText(r.content).includes('继续本单'));
  for(const close of ['取消','×']){
   action(r.content,'GM');assert.equal(r.page,'gm');checkButtons(r.modal);
   assert.ok(labelText(r.modal).some(t=>t.includes('清除后无法恢复')));
   action(r.modal,close);assert.equal(r.page,'lobby');assert.ok(r.content.active);
   assert.equal(sys.localStorage.getItem(key),before);
  }
  action(r.content,'GM');action(r.modal,'确认清除');await flush();
  assert.equal(r.page,'lobby');assert.ok(labelText(r.content).includes('开始跑单'));
  fire(all(r.content).find(n=>n.name==='OpenDispatch'));action(r.content,'GM');action(r.modal,'取消');
  assert.equal(r.page,'dispatch');assert.ok(button(r.content,'接单出发')?.listeners.up?.length);
  assert.equal(r.s.xp,0);assert.equal(r.s.nextOrder,0);assert.equal(r.s.recording,false);
  assert.deepEqual(r.s.ledger,[]);assert.equal(r.s.bestStreak,0);assert.equal(r.s.streak,0);
  assert.deepEqual(r.s.dispatch.settings,C.empty().dispatch.settings);assert.deepEqual(r.s.dispatch.refusals,[]);
  const reload=new RiderService(r.platform);
  assert.deepEqual(reload.state,r.s);
  const first=reload.pick();assert.equal(first.order.id,'O01');assert.equal(first.event.id,'E01');assert.equal(first.accepted,false);
 }finally{r?.onDestroy();select(false,false,true);sys.localStorage.setItem(key,oldSaved)}
});

test('GM is restricted to local debug saves and keeps the current game if saving fails',async()=>{
 const {select}=await import('cc/env'),{RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{RiderService}=await import('../assets/scripts/RiderService.ts');
 const key='rider-native-v1',store=new Map([[key+'-token','token'],['rider-sfx-muted','1']]);
 let fail=false;
 const storage={getItem:k=>store.get(k),setItem(k,v){if(fail)throw Error('quota');store.set(k,v)}};
 const local=new RiderService(new RiderPlatform('wechat',undefined,storage,{}));
 try{
  select(true,false,false);
  assert.equal(local.canClearProgress,false);assert.throws(()=>local.clearProgress(),/不支持/);
  select(true,false,false,false,true);
  const online=new RiderService(new RiderPlatform('wechat',undefined,storage,{apiBase:'https://example.com'}));
  assert.equal(online.canClearProgress,false);assert.throws(()=>online.clearProgress(),/不支持/);
  local.state.xp=200;local.pick();const before=store.get(key);
  fail=true;assert.throws(()=>local.clearProgress(),/写入/);
  assert.equal(local.state.xp,200);assert.equal(store.get(key),before);
  fail=false;local.clearProgress();assert.equal(local.state.xp,0);
  assert.equal(store.get(key+'-token'),'token');assert.equal(store.get('rider-sfx-muted'),'1');
 }finally{select(false,false,true)}
});

test('pilot run displays timer, safe marker and combo feedback; third-order trial can be opened without touching actual player saves',async()=>{
 const {select}=await import('cc/env'),{sys}=await import('cc'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const before=JSON.stringify(C.empty()),oldLoc=globalThis.location,oldSaved=sys.localStorage.getItem('rider-native-v1');
 sys.localStorage.setItem('rider-native-v1',before);
 globalThis.location={search:'?pilot=3'};select(false,false,true,true);
 let r;
 try{
  r=new RiderEntry();r.onLoad();await flush();assert.equal(r.pilotPreview,3);
  assert.equal(r.service.pick().index,2);assert.ok(labelText(r.content).some(t=>t.includes('跑酷试验')));
  r.dispatch();await r.acceptOrder();const run=r.run;assert.equal(run.pilot.stage,3);assert.equal(r.clock.string,'00:44');
  assert.ok(labelText(r.content).includes('稳行连击'));assert.ok(r.world.pilotMarkers.length>0);
  const gate=run.pilot.gates[0];run.distance=gate.at-.05;run.lane=gate.lane;run.x=(gate.lane-1)*2.25;run.combo=2;r.update(.03);
  assert.equal(run.combo,3);assert.equal(r.comboLabel.string,'×3');assert.ok(all(r.content).some(n=>n.name==='PilotFlash'));
  const elapsed=run.rideSeconds;r.onHide();r.update(.1);assert.equal(run.rideSeconds,elapsed);r.onShow();
  r.pause();assert.equal(r.pilotBanner,undefined);r.showRun();
  // Preview settlement never commits to the real game storage.
  run.distance=run.order.distance-.1;run.eventStarted=true;run.eventDone=true;run.lane=run.stopLane;run.x=(run.stopLane-1)*2.25;run.held=false;run.speed=15;
  r.update(.05);await flush();assert.equal(r.page,'settle');assert.ok(labelText(r.modal).some(t=>t.includes('最佳连击')));assert.equal(sys.localStorage.getItem('rider-native-v1'),before);
  action(r.modal,'再跑一单');action(r.content,'GM');action(r.modal,'确认清除');await flush();
  assert.equal(r.service.pick().index,2);assert.equal(r.s.xp,65);assert.deepEqual(r.s.ledger,[]);
  assert.equal(sys.localStorage.getItem('rider-native-v1'),before);
  r.onDestroy();r=undefined;
  select(false,false,true,false);r=new RiderEntry();r.onLoad();await flush();assert.equal(r.pilotPreview,0);assert.equal(r.service.pick().index,0);
  assert.ok(!button(r.content,'GM'));
 }finally{r?.onDestroy();select(false,false,true);globalThis.location=oldLoc;sys.localStorage.setItem('rider-native-v1',oldSaved)}
});


test('redesigned business pages have one real order, live personal statistics, safe navigation and functional pagination',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),{screen}=await import('cc');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
 r.dispatch();const first=r.service.pick(),now=r.service.now(),day=C.dayKey(now);
 assert.equal(labelText(r.content).filter(t=>t===first.order.food).length,1);
 assert.ok(!labelText(r.content).some(t=>/抢单|¥/.test(t)));
 assert.ok(button(r.content,'接单出发')?.listeners.up?.length);
 assert.ok(!button(r.content,'拒接 0'));
 for(let i=0;i<23;i++){
  const p=C.pick(r.s,now);C.accept(r.s,p.assignmentId,now);
  C.settle(r.s,{id:'ui-'+i,orderId:p.order.id,assignmentId:p.assignmentId,eventId:p.event.id,quality:i===1?80:100,complete:true,good:true,violations:0,distance:p.order.distance},now+i);
 }
 const total=C.stats(r.s,day);r.history(day);
 assert.ok(labelText(r.content).includes(String(total.income)));
 assert.ok(labelText(r.content).some(t=>t.includes('完单 23 单')));
 const {ScrollView,Mask}=await import('cc');
 const assertHistory=(index,top=false)=>{
  const viewport=r.historyViewport.node,scroll=viewport.getComponent(ScrollView);
  assert.ok(viewport.getComponent(Mask));assert.ok(scroll.vertical&&!scroll.horizontal);
  const text=labelText(scroll.content);
  assert.ok(text.includes('跑单明细')&&text.includes('当日模拟战绩')&&text.includes('当日跑单数据'));
  assert.ok(!text.includes('我的统计')&&!text.includes('总战绩'));
  assert.ok(text.includes((index+1)+' / 3'));
  assert.equal(text.filter(t=>t.endsWith(' 已送达')).length,[10,10,3][index]);
  assert.equal(scroll.content.position.y,top?0:scroll.getMaxScrollOffset().y);
  assert.equal(!!button(viewport,'上一页').listeners.up,index>0);
  assert.equal(!!button(viewport,'下一页').listeners.up,index<2);
 };
 assertHistory(0,true);action(r.content,'下一页');assertHistory(1);action(r.content,'下一页');assertHistory(2);
 action(r.content,'上一页');assertHistory(1);
 action(r.content,'生涯');assert.ok(labelText(r.content).includes('1 / 3'));assert.ok(labelText(r.content).includes('全部日期'));
 action(r.content,'今日');assertHistory(0,true);
 fire(all(r.content).find(n=>n.name==='BusinessNav2'));assert.ok(labelText(r.content).includes('生涯永久总战绩'));assert.ok(labelText(r.content).includes('23 单'));
 assert.equal(all(r.content).filter(n=>['first','second','third'].includes(n.name)).length,3);
 action(r.content,'送餐最稳');assert.ok(labelText(r.content).includes('100%'));
 action(r.content,'最远配送');assert.ok(labelText(r.content).some(t=>/^\d+m$/.test(t)));
 for(const dims of [[740,1334],[393,852],[320,568],[768,1024]]){
  screen.windowSize={width:dims[0],height:dims[1]};r.reframe();
  for(const root of [r.businessBody,r.businessFooter]){
   assert.ok(root.scale.x===root.scale.y&&root.scale.x>0&&root.scale.x<=1,'never deform UI');
  }
 }
 screen.windowSize={width:740,height:1334};fire(all(r.content).find(n=>n.name==='BusinessNav0'));
 const a=r.service.pick().assignmentId;assert.ok(button(r.content,'拒接 1')||button(r.content,'拒接 2')||button(r.content,'拒接 3'));
 const refusal=all(r.content).find(n=>n.name==='ClayAction'&&n.children.some(c=>labels(c).some(l=>/^拒接 /.test(l.string))));
 fire(refusal);await flush();assert.notEqual(r.service.pick().assignmentId,a);assert.equal(C.refusalInfo(r.s).used,1);
 r.onDestroy();
});

test('business pages reserve the native capsule and avoid overlapping touch targets on compact and tall phones',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),{select}=await import('cc/env'),{screen,UITransform}=await import('cc');
 const oldWx=globalThis.wx,old=screen.windowSize;let info,cap,r;
 globalThis.wx={shareAppMessage(){},getWindowInfo:()=>info,getMenuButtonBoundingClientRect:()=>cap};select(true,false,false);
 function rect(node,root){
  let x=node.position.x,y=node.position.y,w=node.getComponent(UITransform).width,h=node.getComponent(UITransform).height,p=node.parent;
  while(p&&p!==root){x=x*p.scale.x+p.position.x;y=y*p.scale.y+p.position.y;w*=p.scale.x;h*=p.scale.y;p=p.parent}
  return [370+x-w/2,667-y-h/2,370+x+w/2,667-y+h/2];
 }
 try{
  info={windowWidth:375,windowHeight:667,statusBarHeight:44,safeArea:{left:0,right:375,top:44,bottom:633}};cap={left:285,right:365,top:45,bottom:72};
  r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.s.xp=400;r.s.nextOrder=4;
  for(const [w,h,status,bottom,left,cb] of [[375,667,44,633,285,72],[393,852,59,818,290,95],[320,568,24,544,216,52],[768,1024,25,1004,630,55]]){
   screen.windowSize={width:w,height:h};info={windowWidth:w,windowHeight:h,statusBarHeight:status,safeArea:{left:0,right:w,top:status,bottom}};cap={left,right:w-8,top:status,bottom:cb};
   const s=Math.min(w/740,h/1334),y=(1334-h/s)/2,low=y+cb/s,high=y+bottom/s;
   for(const page of [()=>r.dispatch(0),()=>r.dispatch(1),()=>r.dispatch(2),()=>r.history(),()=>r.career()]){
    page();const targets=all(r.content).filter(n=>n.listeners.up?.length&&n.getComponent(UITransform)).map(n=>rect(n,r.content));
    assert.ok(targets.length>=4);
    if(r.page==='dispatch'){
     const nodes=all(r.content),row=rect(nodes.find(n=>n.name==='DispatchSettings'),r.content);
     const tab=rect(nodes.find(n=>n.name==='OrderTab0'),r.content);
     assert.ok(tab[1]-row[3]>=32*r.businessBody.scale.y,'keep a visible gap between toolbar and order tabs');
    }
    for(const [x1,y1,x2,y2] of targets){
     assert.ok(x1>=-1&&x2<=741&&y1>=low-1&&y2<=high+1,'interactive target in safe area');
    }
    for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){
     const a=targets[i],b=targets[j];assert.ok(a[2]<=b[0]+.5||b[2]<=a[0]+.5||a[3]<=b[1]+.5||b[3]<=a[1]+.5,'no overlapping touch areas');
    }
   }
  }
 }finally{r?.onDestroy();screen.windowSize=old;select(false,false,true);globalThis.wx=oldWx}
});


test('default 3D lobby is distinct from the order page; back and resume do not accept or reroll an order',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
 const original=r.service.pick();
 assert.equal(r.page,'lobby');assert.ok(labelText(r.content).includes('开始跑单'));assert.ok(!r.businessBody&&!r.businessFooter);assert.ok(!button(r.content,'接单出发'));
 await r.acceptOrder();assert.equal(r.page,'lobby');assert.equal(r.service.pick().accepted,false);
 fire(all(r.content).find(n=>n.name==='OpenDispatch'));assert.equal(r.page,'dispatch');assert.ok(button(r.content,'接单出发'));assert.equal(r.service.pick().assignmentId,original.assignmentId);assert.equal(r.service.pick().accepted,false);assert.equal(r.run,undefined);
 fire(all(r.content).find(n=>n.name==='DispatchSettings'));assert.equal(r.page,'settings');action(r.modal,'完成设置');assert.equal(r.page,'dispatch');
 fire(all(r.content).find(n=>n.name==='DispatchGear'));assert.equal(r.page,'game-settings');action(r.modal,'×');assert.equal(r.page,'dispatch');
 action(r.content,'‹');assert.equal(r.page,'lobby');assert.equal(r.service.pick().assignmentId,original.assignmentId);
 fire(all(r.content).find(n=>n.name==='OpenDispatch'));action(r.content,'接单出发');await flush();assert.equal(r.page,'run');assert.equal(r.service.pick().accepted,true);
 r.pause(true);action(r.modal,'返回大厅');assert.equal(r.page,'lobby');assert.ok(labelText(r.content).includes('继续本单'));assert.equal(r.service.pick().assignmentId,original.assignmentId);
 fire(all(r.content).find(n=>n.name==='OpenDispatch'));assert.equal(r.page,'dispatch');assert.ok(button(r.content,'继续本单'));assert.equal(r.run,undefined);assert.equal(r.service.pick().accepted,true);
 action(r.content,'继续本单');await flush();assert.equal(r.page,'run');assert.equal(r.run.assignmentId,original.assignmentId);
 r.onDestroy();
});


test('three dispatch tabs select real mode, urgent settlement and paired pickup/handoff/resume run through native page entry points',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.s.xp=175;r.s.nextOrder=3;r.lobby();
 fire(all(r.content).find(n=>n.name==='OpenDispatch'));const first=r.service.pick();
 assert.ok(labelText(r.content).includes('高价急单'));assert.ok(labelText(r.content).includes('顺路拼单'));
 fire(all(r.content).find(n=>n.name==='OrderTab1'));assert.equal(r.dispatchTab,1);
 assert.ok(button(r.content,'接急单出发'));assert.equal(r.service.pick().assignmentId,first.assignmentId);
 action(r.content,'接急单出发');await flush();assert.equal(r.page,'run');assert.equal(r.run.mode,'urgent');assert.equal(r.clock.string,'00:36');
 r.run.distance=r.run.order.distance-.05;r.run.eventStarted=r.run.eventDone=true;r.run.quality=100;r.run.lane=r.run.stopLane;r.run.x=(r.run.stopLane-1)*2.25;r.run.held=false;r.run.speed=15;
 r.update(.05);await flush();assert.equal(r.page,'settle');assert.ok(r.lastResult.modeBonus>0);action(r.modal,'再跑一单');assert.equal(r.page,'lobby');
 fire(all(r.content).find(n=>n.name==='OpenDispatch'));fire(all(r.content).find(n=>n.name==='OrderTab2'));action(r.content,'接单出发 · 2单');await flush();
 assert.equal(r.run.mode,'pair');assert.equal(r.page,'run');
 r.run.distance=59.9;r.update(.05);assert.equal(r.page,'pickup');assert.ok(button(r.modal,'确认取餐 · 继续配送'));action(r.modal,'确认取餐 · 继续配送');assert.equal(r.page,'run');assert.ok(r.run.secondPicked);
 r.run.liveSeconds=12;r.run.distance=r.run.eventAt-.05;r.update(.05);assert.equal(r.page,'event');r.resolve(true);assert.equal(r.page,'reveal');r.showRun();
 r.run.distance=r.run.firstStop-.05;r.run.held=false;r.run.speed=15;r.run.lane=1;r.run.x=0;r.update(.05);assert.equal(r.page,'handoff');
 action(r.modal,'确认交付 · 继续第二单');await flush();assert.equal(r.page,'run');assert.ok(r.run.firstDelivered);const saved=r.service.pick().checkpoint;assert.ok(saved);
 r.pause(true);action(r.modal,'返回大厅');assert.equal(r.page,'lobby');
 fire(all(r.content).find(n=>n.name==='OpenDispatch'));assert.equal(r.dispatchTab,2);action(r.content,'继续第二单');await flush();assert.equal(r.run.distance,saved.distance);assert.ok(r.run.firstDelivered);
 r.run.distance=r.run.order.distance-.05;r.run.quality=100;r.run.held=false;r.run.speed=15;r.run.lane=r.run.stopLane;r.run.x=(r.run.stopLane-1)*2.25;r.update(.05);await flush();assert.equal(r.page,'settle');assert.equal(r.lastResult.deliveredCount,2);assert.equal(C.stats(r.s).orders,3);assert.equal(r.s.ledger.length,2);
 r.onDestroy();
});

test('dispatch footer refreshes only eligible unaccepted system orders and exposes native ad after free quota',async()=>{
 const {select}=await import('cc/env'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{RiderService}=await import('../assets/scripts/RiderService.ts'),{RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},callbacks={};
 let calls=0;
 const sdk={createRewardedVideoAd(){calls++;return {show:()=>Promise.resolve(),onClose(f){callbacks.close=f},onError(f){callbacks.error=f},offClose(){},offError(){},destroy(){}}}};
 select(true,false,false);
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.platform=new RiderPlatform('wechat',sdk,storage,{rewardedAdUnitId:'configured-test-ad'});
  r.service=new RiderService(r.platform);
  r.service.state=C.empty();r.lobby();r.dispatch();
  assert.ok(button(r.content,'前三单后开放'));assert.ok(!button(r.content,'前三单后开放').listeners.up);
  r.service.state.nextOrder=r.service.state.dispatch.cursor=3;r.service.state.dispatch.assigned=null;r.dispatch();
  const first=r.service.pick();assert.ok(button(r.content,'免费刷新 1/1'));
  action(r.content,'免费刷新 1/1');await flush();
  const second=r.service.pick();assert.notEqual(second.assignmentId,first.assignmentId);
  assert.ok(button(r.content,'看广告刷新 3'));assert.equal(calls,0,'native ad never auto-launches');
  action(r.content,'看广告刷新 3');await flush();assert.equal(calls,1);
  callbacks.close({isEnded:false});await flush();assert.equal(r.service.pick().assignmentId,second.assignmentId);assert.ok(button(r.content,'看广告刷新 3'));
  action(r.content,'看广告刷新 3');await flush();callbacks.close({isEnded:true});await flush();
  const third=r.service.pick();assert.notEqual(third.assignmentId,second.assignmentId);assert.ok(button(r.content,'看广告刷新 2'));
  const loaded=new RiderService(r.platform);await loaded.init();assert.equal(loaded.pick().assignmentId,third.assignmentId);assert.equal(C.refreshInfo(loaded.state,loaded.now()).adRemaining,2);
  assert.ok(C.accept(r.service.state,third.assignmentId,r.service.now()).ok);r.dispatch();assert.ok(button(r.content,'已接单不可刷新'));assert.ok(!button(r.content,'已接单不可刷新').listeners.up);
 }finally{r.onDestroy();select(false,false,true)}
});

test('failed network during completed ad claim keeps pending ticket; retry does not replay native ad',async()=>{
 const {RiderService}=await import('../assets/scripts/RiderService.ts'),{RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},callbacks={};
 let calls=0;
 const sdk={createRewardedVideoAd(){calls++;return {show:()=>Promise.resolve(),onClose(f){callbacks.close=f},onError(f){callbacks.error=f},offClose(){},offError(){},destroy(){}}}};
 const platform=new RiderPlatform('wechat',sdk,storage,{rewardedAdUnitId:'configured-test-ad'});
 const service=new RiderService(platform);service.state.nextOrder=service.state.dispatch.cursor=3;
 const a=service.pick();await service.command('refresh',{assignmentId:a.assignmentId});const b=service.pick();
 const command=service.command.bind(service);service.command=async(action,payload)=>{if(action==='refresh-ad-complete')throw Error('network');return command(action,payload)};
 const pending=service.refreshWithAd(b.assignmentId);await flush();callbacks.close({isEnded:true});await assert.rejects(pending,/network/);
 assert.ok(service.hasPendingRefreshReward);assert.equal(service.pick().assignmentId,b.assignmentId);assert.equal(calls,1);
 const restored=new RiderService(platform);await restored.init();assert.equal(restored.hasPendingRefreshReward,false);assert.notEqual(restored.pick().assignmentId,b.assignmentId);assert.equal(calls,1);
 assert.equal(C.refreshInfo(restored.state,restored.now()).adRemaining,2);
});

test('game settings is distinct from dispatch conditions, changes persist and actual host callbacks are used',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{select}=await import('cc/env');
 const {default:C}=await import('../assets/scripts/RiderCore.ts');
 const old=globalThis.wx;let r,awake=[];
 try{
  select(true,false,false);globalThis.wx={shareAppMessage(){},setKeepScreenOn(o){awake.push(o.keepScreenOn);o.success({})}};
  r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
  fire(all(r.content).find(n=>n.name==='GameSettings'));assert.equal(r.page,'game-settings');
  const get=(key)=>all(r.modal).find(n=>n.name==='GameSetting:'+key);
  assert.ok(get('游戏推荐')&&get('游戏评价')&&get('添加我的小程序')&&get('添加到桌面'));
  const was=r.sounds.musicEnabled,fx=r.sounds.enabled;
  fire(get('背景音乐'));assert.equal(r.sounds.musicEnabled,!was);assert.equal(r.sounds.enabled,fx);
  fire(get('游戏音效'));assert.equal(r.sounds.enabled,!fx);
  fire(get('屏幕常亮'));await flush();assert.equal(r.platform.keepAwake,true);assert.equal(awake.at(-1),true);
  const assignment=r.service.pick().assignmentId;
  fire(get('接单条件'));assert.equal(r.page,'settings');action(r.modal,'完成设置');assert.equal(r.page,'game-settings');action(r.modal,'×');assert.equal(r.page,'lobby');
  assert.equal(r.service.pick().assignmentId,assignment);
  r.onHide();r.onShow();await flush();assert.equal(awake.at(-1),true);
  r.sounds.toggleMusic();r.sounds.toggle();await r.platform.setKeepAwake(false);r.onDestroy();r=undefined;
 }finally{r?.onDestroy();select(false,false,true);globalThis.wx=old}
});

test('full report image route and equipment screenshot crop never substitute a chat screenshot for statistics',async()=>{
 const {RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{canvasCrop,EQUIPMENT_CROP,reportHeight}=await import('../assets/scripts/RiderShareArt.ts');
 const storage={getItem(){return null},setItem(){}},calls=[],labels=[];
 const fakeCtx=new Proxy({measureText(s){return {width:s.length*20}},createLinearGradient(){return {addColorStop(){}}},fillText(s){labels.push(s)}},{get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}});
 const surface={width:1,height:1,getContext:()=>fakeCtx,toTempFilePathSync(o){calls.push(['export',o]);return 'wxfile://full-report.png'}};
 const platform=new RiderPlatform('wechat',{
  createCanvas(){return surface},
  showShareImageMenu(o){calls.push(['image-menu',o.path]);o.success({})},
  shareAppMessage(o){calls.push(['chat',o])}
 },storage,{});
 const report={title:'每日战报',subtitle:'2026-12-27',income:'128',penalty:'10',orders:3,safe:2,refused:1,distance:'1.20 km',violations:1,exp:56,level:'Lv.1 新手骑手',groups:[{label:'05:00',safe:2,complete:3}],rows:Array.from({length:10},(_,i)=>({title:'跑单记录'+i,detail:'订单'+i,value:'+10'})),pageLabel:'第 1 页',kind:'day'};
 assert.equal(await platform.publishReport(report),'opened');
 assert.equal(surface.width,740);assert.equal(surface.height,reportHeight(report));
 assert.ok(labels.includes('跑单记录9')&&labels.includes('128')&&labels.includes('累计经验'));assert.ok(labels.includes('外卖骑手模拟器'));assert.ok(!labels.includes('外卖千万别洒'));
 assert.equal(calls.filter(([kind])=>kind==='chat').length,0);
 assert.deepEqual(calls[1],['image-menu','wxfile://full-report.png']);
 const screenCanvas={width:1080,height:2340,toTempFilePathSync(o){calls.push(['capture',o]);return 'wxfile://gear.jpg'}};
 assert.equal(platform.shareEquipment(screenCanvas,EQUIPMENT_CROP,'我的装备'),true);
 const crop=canvasCrop(screenCanvas,EQUIPMENT_CROP);
 assert.deepEqual(calls[2][1],{...crop,destWidth:500,destHeight:400,fileType:'jpg',quality:.93});
 assert.ok(Math.abs(crop.width/crop.height-1.25)<.005&&crop.width<1080);
 assert.equal(calls[3][1].imageUrl,'wxfile://gear.jpg');
 assert.equal(calls[3][1].query,'from=gear');
 assert.equal(platform.shareEquipment({width:100,height:100},EQUIPMENT_CROP,'失败'),false);
 assert.equal(calls.length,4);
 const dy=new RiderPlatform('douyin',{createCanvas(){return surface},shareAppMessage(o){calls.push(['douyin-picture',o]);o.success({})}},storage,{});
 assert.equal(dy.canEquipmentShare,false);
 assert.equal(await dy.publishReport(report),'opened');assert.equal(calls.at(-1)[1].channel,'picture');assert.deepEqual(calls.at(-1)[1].extra.picturePath,['wxfile://full-report.png']);
 const unavailable=new RiderPlatform('wechat',{},storage,{});
 assert.equal(await unavailable.publishReport(report),'unavailable');assert.equal(await unavailable.setKeepAwake(true),false);
});

test('statistics and gear controls feed distinct native artifacts and preserve the selected equipment state',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{select}=await import('cc/env');
 const {default:C}=await import('../assets/scripts/RiderCore.ts');
 const {EQUIPMENT_CROP}=await import('../assets/scripts/RiderShareArt.ts');
 const old=globalThis.wx,oldCanvas=globalThis.canvas;let r,reports=[],chat=[];
 try{
  select(true,false,false);
  globalThis.wx={shareAppMessage(o){chat.push(o)},createCanvas(){},showShareImageMenu(){}};
  globalThis.canvas={width:740,height:1334,toTempFilePathSync(o){assert.deepEqual({x:o.x,y:o.y,width:o.width,height:o.height},EQUIPMENT_CROP);return 'wxfile://current-equipped.jpg'}};
  r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.s.xp=175;
  const p=C.pick(r.s,r.service.now());C.accept(r.s,p.assignmentId,r.service.now());
  C.settle(r.s,{id:'share-actual',assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,quality:100,complete:true,good:true,violations:0,distance:p.order.distance},r.service.now());
  const oldState=JSON.stringify(r.s);
  r.shareReport=data=>reports.push(data);
  r.history();action(r.content,'晒战绩');assert.equal(reports.length,1);assert.equal(reports[0].orders,1);assert.equal(reports[0].rows.length,1);assert.ok(reports[0].rows[0].title.includes(p.order.food));
  r.career();action(r.content,'晒战绩');assert.equal(reports[1].kind,'career');assert.equal(reports[1].rows.length,1);
  assert.equal(chat.length,0);
  r.gear(3);assert.ok(all(r.modal).find(n=>n.name==='EquipmentShareFrame'));action(r.modal,'分享装备');assert.equal(chat.length,1);assert.equal(chat[0].imageUrl,'wxfile://current-equipped.jpg');
  assert.equal(JSON.stringify(r.s),oldState);
 }finally{r?.onDestroy();select(false,false,true);globalThis.wx=old;globalThis.canvas=oldCanvas}
});

test('native evaluation opens existing WeChat shared component without awarding anything and frees its own native page',async()=>{
 const {RiderPlatform,CHANNEL_CONFIG}=await import('../assets/scripts/RiderPlatform.ts');
 const store={getItem(){return null},setItem(){assert.fail('opening a native opinion panel must not award anything')}};
 const events={},shows=[];let destroyed=0;
 const p=new RiderPlatform('wechat',{createPageManager(){return {on(e,f){events[e]=f},show(o){shows.push(o);return Promise.resolve()},destroy(){destroyed++}}}},store,CHANNEL_CONFIG.wechat);
 assert.ok(p.canEvaluate);assert.equal(await p.evaluate(),true);
 assert.deepEqual(shows,[{openlink:CHANNEL_CONFIG.wechat.ratingOpenLink}]);assert.ok(shows[0].openlink.length>40);
 assert.equal(destroyed,0,'do not close open native recommendation UI prematurely');
 p.dispose();assert.equal(destroyed,1);
 const gridEvents={};let grids=0,gridDestroyed=0;
 const dy=new RiderPlatform('douyin',{createGridGamePanel(o){grids++;assert.equal(o.gridCount,'nine');return {onStateChange(fn){gridEvents.on=fn},show(){return Promise.resolve()},destroy(){gridDestroyed++}}}},store,{});
 assert.equal(await dy.recommendGames(),true);assert.equal(await dy.recommendGames(),true);assert.equal(grids,1);
 gridEvents.on({state:'close'});assert.equal(gridDestroyed,1);assert.equal(await dy.recommendGames(),true);dy.dispose();assert.equal(gridDestroyed,2);
});

test('parking elevator event begins at the destination; its exact result is visible in reveal, receipt history and persistent ledger',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();const s=C.empty();s.nextOrder=1;r.service.state=s;r.lobby();r.dispatch();await r.acceptOrder();
 const run=r.run;assert.equal(run.event.id,'E02');assert.equal(run.eventAt,run.order.distance);
 run.liveSeconds=12;run.distance=run.order.distance-.05;run.lane=run.stopLane;run.x=(run.stopLane-1)*2.25;run.held=false;run.speed=15;
 for(const o of run.obstacles)o.hit=true;for(const g of run.pilot.gates)g.passed=true;r.update(.05);
 assert.equal(r.page,'event');assert.equal(run.speed,0);assert.equal(run.distance,run.order.distance);const clock=run.time;
 assert.ok(all(r.modal).some(n=>n.components.some(c=>c.string==='已停车 · 交付奇遇')));
 r.update(.1);assert.equal(run.time,clock);r.mini.value=.5;action(r.modal,'安全确认');
 assert.equal(r.page,'reveal');const text=run.eventResult.text;
 assert.ok(all(r.modal).some(n=>n.components.some(c=>c.string===text)));
 action(r.modal,'确认交付');await flush();assert.equal(r.page,'settle');assert.equal(r.s.ledger[0].eventResultText,text);
 r.lobby();r.history(C.dayKey(r.service.now()));const row=all(r.content).find(n=>n.name==='EventHistoryRow');assert.ok(row);fire(row);
 assert.ok(all(r.modal).some(n=>n.components.some(c=>c.string===text)));action(r.modal,'返回记录');assert.equal(r.page,'history');r.onDestroy();
});

test('independent road actors and choices reach native UI, collision feedback and actual elapsed timer',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');const r=new RiderEntry();r.onLoad();await flush();
 const open=async(index)=>{r.service.state=C.empty();r.s.nextOrder=index;r.s.dispatch.cursor=index;r.lobby();r.dispatch();await r.acceptOrder();assert.equal(r.page,'run');return r.run;};
 const skip=(run,at,speed=15,held=false,lane=1)=>{run.liveSeconds=12;run.distance=(at-.03)/run.worldScale;run.speed=speed;run.held=held;run.lane=lane;run.x=(lane-1)*2.25;run.obstacles.forEach(o=>{if(o.at<run.distance)o.hit=true});run.pilot?.gates.forEach(g=>{if(g.at<run.distance)g.passed=true});run.pickups.forEach(p=>{if(p.at<run.distance)p.passed=true})};
 try{
  let run=await open(1),h=run.trip.hazards[0];assert.equal(h.kind,'elder');
  assert.ok(r.world.guests.some(v=>v.hazard===h&&v.kind==='grandma'));
  run.eventAt=Infinity;skip(run,h.at-4);r.update(.03);assert.equal(r.page,'gate');assert.ok(labelText(r.modal).some(t=>t.includes('道路突发')));
  const time=run.time;r.update(.1);assert.equal(run.time,time);
  const opt=run.trip.pending.incident.choices[0];action(r.modal,opt.label);assert.equal(run.time,time-run.roadEvents.at(-1).seconds);assert.ok(labelText(r.modal).some(t=>t===run.roadEvents.at(-1).plotTitle));action(r.modal,'继续送餐');assert.equal(r.page,'run');assert.equal(run.roadEvents.length,1);
  run=await open(2);h=run.trip.hazards[0];assert.equal(h.kind,'football');assert.ok(r.world.guests.some(v=>v.hazard===h&&v.kind==='football'));assert.ok(r.world.guests.some(v=>v.hazard===h&&v.kind==='child'));
  skip(run,h.at-12);r.world.update(run);r.world.animate(.05,run);assert.ok(r.world.guests.filter(v=>v.hazard===h).every(v=>v.root.active));
  skip(run,h.at,25,true);r.update(.03);assert.equal(r.page,'run');assert.equal(run.violations,1);assert.ok(all(r.content).some(n=>n.name==='RoadFlash'));assert.equal(run.roadEvents[0].seconds,7);assert.ok(all(r.content).some(n=>n.plotArtKey==='PlotRoadFlash:1'));
  // The late timer is not clamped to zero even though delivery remains playable.
  run.time=-3.2;r.refreshHUD();assert.equal(r.clock.string,'+4s');
 }finally{r.onDestroy()}
});

test('actual obstacle impact shows animated collision setup and reveal; decision persists and replay is available',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  for(const [index,type,kind,title,choice] of [[0,'box','box','纸箱开盲盒','靠边停好，帮忙收拾'],[1,'goose','duck','鸭鸭来碰瓷？','停稳，确认鸭子没事']]){
   r.service.state=C.empty();r.s.nextOrder=index;r.s.dispatch.cursor=index;r.lobby();r.dispatch();await r.acceptOrder();
   const run=r.run,o=run.obstacles.find(v=>v.type===type);run.liveSeconds=12;run.eventAt=Infinity;run.distance=o.at-.025;run.lane=o.lane;run.x=(o.lane-1)*2.25;
   for(const v of run.obstacles)if(v.at<run.distance)v.hit=true;
   for(const g of run.pilot.gates)if(g.at<run.distance)g.passed=true;
   r.update(.03);assert.equal(r.page,'gate');assert.equal(run.trip.pending.type,kind);
   assert.ok(labelText(r.modal).includes(title));assert.ok(all(r.modal).some(n=>n.name==='EventIllustration'));
   const time=run.time;r.update(.1);assert.equal(run.time,time);
   action(r.modal,choice);assert.equal(run.roadEvents[0].kind,kind);assert.ok(labelText(r.modal).includes(run.roadEvents[0].text));assert.ok(all(r.modal).some(n=>n.name==='EventIllustration'));
   action(r.modal,'继续送餐');assert.equal(r.page,'run');assert.equal(r.world.eventMotion.length,0);
   run.distance=run.order.distance;run.rideSeconds=run.timing.deadline-1;
   const receipt=C.settle(r.s,run.result(true));assert.equal(receipt.roadEvents[0].kind,kind);
   r.history(C.dayKey(r.service.now()));const row=all(r.content).find(n=>n.name==='EventHistoryRow');assert.ok(row);fire(row);assert.ok(labelText(r.modal).includes(receipt.roadEvents[0].text));
  }
 }finally{r.onDestroy()}
});

test('native drag crosses into the adjacent motor lane only on open streets and can steer safely back',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const {LANE,SIM_LANE,MOTOR_WORLD_X,route,roadSeparated,travelWorldX}=await import('../assets/scripts/Street.ts');
 const ui=new RiderEntry();ui.onLoad();await flush();
 try{
  ui.service.state=C.empty();ui.lobby();ui.dispatch();await ui.acceptOrder();
  const run=ui.run;
  run.trip.legs=[];run.trip.hazards=[];run.trip.trafficScenes=[];run.obstacles=[];run.pilot.gates=[];run.pickups=[];
  for(const at of [5,17.9,65.85,66.15,77]){
   run.distance=at/run.worldScale;run.lane=1;run.x=0;
   for(let i=0;i<12;i++)run.shift(-1);
   assert.equal(run.lane,0);assert.ok(run.boundaryHint||run.motorHint);
   ui.refreshHUD();assert.ok(ui.tip.string.includes('车道')||ui.tip.string.includes('隔离栏'));
  }
  run.distance=31/run.worldScale;run.lane=1;run.x=0;
  ui.down={id:8,x:0};
  for(let i=1;i<=12;i++)ui.touchMove({getID:()=>8,getUILocation:()=>({x:-100*i,y:100})});
  assert.equal(run.lane,-2);assert.equal(run.shift(-1),false);assert.equal(run.lane,-2);
  assert.equal(run.shift(1),true);assert.equal(run.lane,-1);
  ui.refreshHUD();assert.ok(ui.tip.string.includes('机动车道违规'));
  // Native tick and actual renderer agree at a curved open street coordinate.
  run.x=-2*SIM_LANE;ui.world.update(run);const at=run.distance*run.worldScale,p=route(at),r=ui.world.rider.position;
  assert.ok(Math.abs((r.x-p.x)*p.cos-r.z*p.sin-MOTOR_WORLD_X)<1e-6);
  assert.ok(Math.abs(ui.world.cameraLane-MOTOR_WORLD_X)<=1.45+1e-6);
  // Use actual native input to move right rather than teleporting across the lane.
  assert.equal(run.shift(1),true);assert.equal(run.lane,0);let prior=run.x;
  for(let i=0;i<12;i++){ui.update(1/120);assert.ok(run.x>=prior-1e-6);prior=run.x}
  for(let i=0;i<12;i++)ui.update(1/120);
  assert.equal(run.x,-SIM_LANE);assert.equal(travelWorldX(run.x),-LANE);
  assert.ok(run.violations>=1);
  // Native update crosses the ordinary divider join without an automatic
  // lane jump; rendered position remains on the motor road throughout.
  run.motorImpactFor=0;run.motorExposure=0;run.distance=43.5/run.worldScale;run.lane=0;run.x=-SIM_LANE;ui.world.elapsed=8;
  assert.equal(run.shift(-1),true);
  let entered=false,protectedSeen=false,returned=false;
  for(let i=0;i<600;i++){
   ui.update(1/60);const pos=run.distance*run.worldScale,path=route(pos),rider=ui.world.rider.position;
   const lateral=(rider.x-path.x)*path.cos-rider.z*path.sin;
   assert.ok(Math.abs(lateral-travelWorldX(run.x))<1e-6);
   if(lateral<-LANE-.02)assert.ok(Math.abs(ui.world.cameraLane-lateral)<=1.45+1e-6);
   if(lateral< -2.5)entered=true;
   if(pos>=66&&pos<90){assert.ok(Math.abs(lateral-MOTOR_WORLD_X)<1e-6);assert.ok(roadSeparated(pos));assert.equal(run.shift(1),false);protectedSeen=true}
   if(pos>92&&run.motorCrossingOpen&&run.lane===-1)assert.equal(run.shift(1),true);
   if(pos>92&&lateral>=-LANE-1e-6){returned=true;break}
  }
  assert.ok(entered&&protectedSeen&&returned);
  // Actual native warning modal uses an independent warning graphic, with
  // reading time frozen and a single acknowledgment which does not steer.
  run.motorImpactFor=0;run.distance=105/run.worldScale;run.lane=-1;run.x=-2*SIM_LANE;run.motorExposure=5;run.liveSeconds+=12;run.roadEvents=[];
  ui.update(.02);assert.equal(ui.page,'gate');assert.ok(labelText(ui.modal).includes('交警临检'));
  assert.ok(all(ui.modal).some(n=>n.name==='TrafficPoliceWarning'&&n.plotArtKey==='PlotTraffic:5'));assert.ok(!all(ui.modal).some(n=>n.name==='EventIllustration'));
  const time=run.time;ui.update(.1);assert.equal(run.time,time);
  action(ui.modal,'接受处理 · 安全回道');assert.equal(ui.page,'run');assert.equal(run.lane,-1);

 }finally{ui.onDestroy()}
});

test('branded loading screen tracks actual warm-up milestones and service readiness; background covers tall and compact viewports',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{screen,resources,UITransform,Sprite}=await import('cc');
 const r=new RiderEntry();r.loadingBackground={width:740,height:1334};r.loadingLogo={width:670,height:438};
 const original=resources.load,oldSize={...screen.windowSize},jobs=new Map();let completeSession;
 r.service.init=()=>new Promise(resolve=>{completeSession=resolve});
 resources.load=(path,type,cb)=>path.startsWith('events/Plot')?jobs.set(path,cb):original(path,type,cb);
 try{
  r.onLoad();assert.equal(r.page,'loading');assert.equal(r.bootPercent.string,'30%');assert.equal(jobs.size,3);assert.equal(r.bootRetry.active,false);
  const art=all(r.content).find(n=>n.name==='LoadingArtwork'),logo=all(r.content).find(n=>n.name==='LoadingBrandLogo');
  assert.ok(art.getComponent(Sprite).spriteFrame.texture===r.loadingBackground);assert.ok(logo.getComponent(Sprite).spriteFrame.texture===r.loadingLogo);
  for(const [width,height] of [[375,812],[360,640],[740,1334],[768,1024]]){
   screen.windowSize={width,height};r.reframe();const fit=Math.min(width/740,height/1334),tr=art.getComponent(UITransform);assert.ok(tr.width+1e-6>=width/fit);assert.ok(tr.height+1e-6>=height/fit);
  }
  const [first,second,third]=[...jobs.values()];first(null,{width:1446,height:840});assert.equal(r.bootPercent.string,'40%');
  completeSession();await flush();assert.equal(r.page,'loading');assert.equal(r.bootPercent.string,'80%');
  second(Error('optional preload failed'));assert.equal(r.bootPercent.string,'90%');assert.equal(r.page,'loading');
  third(null,{width:1446,height:840});await flush();assert.equal(r.page,'lobby');assert.equal(r.bootFrames.length,0);
 }finally{resources.load=original;screen.windowSize=oldSize;r.onDestroy()}
});
test('loading retry only appears after connection error and returns to lobby after successful retry',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');const r=new RiderEntry();let tries=0;
 r.service.init=async()=>{if(++tries===1)throw Error('offline')};
 try{
  r.onLoad();await flush();assert.equal(r.page,'loading');assert.equal(r.bootRetry.active,true);assert.equal(r.bootTrack.active,false);assert.ok(all(r.content).filter(n=>n.name.startsWith('HealthNoticeLine')).every(n=>n.active));assert.ok(r.bootStatus.string.includes('连接失败'));
  action(r.content,'重试连接');await flush();assert.equal(tries,2);assert.equal(r.page,'lobby');
 }finally{r.onDestroy()}
});

test('complete standard health notice stays legible in safe footer and remains visible for a minimum three seconds even on instant load',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{screen,UITransform,Label}=await import('cc');
 const {HEALTH_NOTICE_TITLE,HEALTH_NOTICE_LINES,HEALTH_NOTICE_MIN_SECONDS}=await import('../assets/scripts/RiderBrand.ts');
 const r=new RiderEntry();const oldSize={...screen.windowSize};let readable,delay;
 r.scheduleOnce=(fn,t)=>{readable=fn;delay=t};
 try{
  r.onLoad();await flush();assert.equal(r.page,'loading');assert.equal(r.bootPercent.string,'100%');assert.equal(delay,3);assert.equal(HEALTH_NOTICE_MIN_SECONDS,3);
  const header=all(r.content).find(n=>n.name==='HealthNoticeTitle'),lines=all(r.content).filter(n=>n.name.startsWith('HealthNoticeLine'));
  assert.equal(header.getComponent(Label).string,HEALTH_NOTICE_TITLE);
  assert.deepEqual(lines.map(n=>n.getComponent(Label).string),['抵制不良游戏，拒绝盗版游戏。','注意自我保护，谨防受骗上当。','适度游戏益脑，沉迷游戏伤身。','合理安排时间，享受健康生活。']);
  assert.deepEqual(lines.map(n=>n.getComponent(Label).string),[...HEALTH_NOTICE_LINES]);
  for(const [width,height] of [[360,640],[375,812],[390,844],[768,1024]]){
   screen.windowSize={width,height};r.reframe();const scale=Math.min(width/740,height/1334),visibleH=height/scale;
   for(const n of [header,...lines]){
    const tr=n.getComponent(UITransform),y=n.position.y+r.bottom.position.y;
    assert.ok(y-tr.height/2>=-visibleH/2+10);assert.ok(n.getComponent(Label).fontSize>=22);assert.equal(n.getComponent(Label).enableWrapText,false);
   }
  }
  readable();await flush();assert.equal(r.page,'lobby');
 }finally{screen.windowSize=oldSize;r.onDestroy()}
});

test('feel trial native input responds to a shorter swipe and keeps gameplay camera lateral motion damped',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run;assert.ok(run.feelTrial);
  r.touchStart({getID:()=>8,getUILocation:()=>({x:0,y:0})});
  r.touchMove({getID:()=>8,getUILocation:()=>({x:20,y:0})});assert.equal(run.lane,1);
  r.touchMove({getID:()=>8,getUILocation:()=>({x:26,y:0})});assert.equal(run.lane,2);
  r.update(1/60);assert.ok(run.x>0);assert.ok(r.world.cameraLane>0&&r.world.cameraLane<run.x*1.40/2.25*.40);
  for(let i=0;i<16;i++)r.update(1/60);assert.ok(Math.abs(run.x-2.25)<1e-6);
  assert.ok(r.world.cameraLane<1.4*.41);r.touchEnd({getID:()=>8});
  run.legacyFeel=true;run.lane=1;r.touchStart({getID:()=>9,getUILocation:()=>({x:0,y:0})});r.touchMove({getID:()=>9,getUILocation:()=>({x:26,y:0})});assert.equal(run.lane,1);r.touchEnd({getID:()=>9});
 }finally{r.onDestroy()}
});
test('real native feel pilot decorates each experience chain and impact with stronger visible and audio feedback',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run,signals=[];r.platform.vibrate=kind=>signals.push(kind);
  for(const p of run.pickups.slice(0,5)){
   run.distance=p.at-.01;run.lane=p.lane;run.x=(p.lane-1)*2.25;r.update(.02);
  }
  assert.equal(run.experience,5);for(const n of [2,3,4,5])assert.equal(r.sounds.sources.get('xp_chain'+n).starts,1);
  assert.ok(labelText(r.content).includes('五连收集！'));assert.ok(signals.includes('light'));
  const g=run.pilot.gates[0],o=run.obstacles.find(v=>v.gateId===g.id);
  run.distance=g.at-.01;run.lane=o.lane;run.x=(o.lane-1)*2.25;r.update(.02);
  assert.ok(labelText(r.content).some(t=>t.includes('撞击！')&&t.includes('−2秒')));
  assert.ok(r.world.impactVisual?.obstacle===o);assert.ok(signals.includes('medium'));
 }finally{r.onDestroy()}
});

test('new order arrival and acceptance have distinct one-shot cues, including actual refresh and resume',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.service.state.nextOrder=3;r.lobby();
  const cue=k=>r.sounds.sources.get(k);
  assert.equal(cue('order_in').starts,0);
  r.dispatch();const first=r.service.pick().assignmentId;assert.equal(cue('order_in').starts,1);
  r.dispatch(1);r.dispatch(0);r.lobby();r.dispatch();r.onHide();r.onShow();
  assert.equal(cue('order_in').starts,1);
  await r.refreshDispatch(first,false);
  assert.notEqual(r.service.pick().assignmentId,first);assert.equal(cue('order_in').starts,2);
  await r.acceptOrder();assert.equal(r.page,'run');assert.equal(cue('order_accept').starts,1);assert.equal(cue('bell').starts,0);
  r.pause();r.showRun();assert.equal(cue('order_accept').starts,1);
  r.lobby();r.dispatch();await r.acceptOrder();assert.equal(cue('order_accept').starts,1);assert.equal(cue('bell').starts,1);assert.equal(cue('order_in').starts,2);
 }finally{r.onDestroy()}
});

test('recorded calls play at nearby ducks and goose story without frame spam; gate and impact have separate cues',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run,a=r.sounds,cue=k=>a.sources.get(k);
  run.obstacles=[];run.trip.legs=[];run.trip.hazards=[];run.pickups=[];run.pilot=undefined;
  const duck={type:'goose',lane:run.lane,at:run.distance+10/run.worldScale,hit:false};
  run.obstacles=[duck];a.update(run,.016);assert.equal(cue('duck_quack').starts,1);
  for(let i=0;i<30;i++)a.update(run,.016);
  assert.equal(cue('duck_quack').starts,1);
  run.impact={type:'goose'};a.update(run,.016);run.impact=undefined;
  assert.equal(cue('duck_quack').starts,1);assert.equal(cue('bump').starts,1);
  r.pause();r.showRun();a.update(run,.016);
  assert.equal(cue('duck_quack').starts,1);
  const leg={area:'estate',entry:60,exit:130,opening:.4,done:false};
  run.trip.legs=[leg];a.update(run,.016);a.update(run,.016);assert.equal(cue('gate_up').starts,1);
  run.impact={type:'motor'};a.update(run,.016);run.impact=undefined;assert.equal(cue('motor_horn').starts,1);
  run.event=C.events.find(x=>x.id==='E06');r.event();assert.equal(cue('goose_honk').starts,1);
  a.toggle();a.animal('duck_quack');a.gateOpened({});assert.equal(cue('duck_quack').starts,1);assert.equal(cue('gate_up').starts,1);
  a.toggle();r.onHide();a.play('order_in');assert.equal(cue('order_in').starts,1);r.onShow();
 }finally{if(!r.sounds.enabled)r.sounds.toggle();r.onDestroy()}
});

test('XP reward feedback is equally punchy on later routes; particles and sound are bounded and cleared on hide',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.service.state.nextOrder=8;r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run;run.legacyFeel=true; // even A/B old physics must not remove the reward feedback
  run.obstacles=[];run.trip.legs=[];run.trip.hazards=[];run.pilot=undefined;run.eventStarted=true;run.eventDone=true;
  const cues=k=>r.sounds.sources.get(k),signals=[];r.platform.vibrate=kind=>signals.push(kind);
  const first=run.pickups[0],pre=r.world.experienceNodes.get(first);
  assert.equal(pre.glints.length,2);assert.ok(pre.ring.isValid);assert.ok(pre.star.scale.x>1.1);
  for(const p of run.pickups.slice(0,5)){
   run.distance=p.at-.01;run.lane=p.lane;run.x=(p.lane-1)*2.25;r.update(.02);
  }
  assert.equal(run.experience,5);assert.equal(r.xpHud.string,'EXP 5');
  const burst=r.world.experienceBursts.at(-1);assert.equal(burst.chain,5);assert.equal(burst.stars.length,12);
  assert.equal(r.xpBursts.length,4);assert.ok(r.xpChainBanner.node.isValid);
  assert.equal(r.xpFlights.length,4);assert.ok(labelText(r.content).includes('五连收集！'));
  assert.ok(signals.includes('light'));assert.equal(cues('xp_chain5').starts,1);
  assert.equal(cues('xp_chain2').playing,false);assert.equal(cues('xp').playing,false);
  for(const p of run.pickups.slice(5,10)){
   run.distance=p.at-.01;run.lane=p.lane;run.x=(p.lane-1)*2.25;r.update(.02);
  }
  assert.equal(run.experience,10);assert.ok(r.xpFlights.length<=4&&r.xpBursts.length<=4&&r.world.experienceBursts.length<=4);
  assert.equal(r.s.xp,0); // visuals never grant permanent XP
  r.onHide();assert.equal(r.xpFlights.length,0);assert.equal(r.xpBursts.length,0);assert.equal(r.world.experienceBursts.length,0);assert.equal(r.xpChainBanner,undefined);
  r.onShow();assert.equal(run.experience,10);assert.equal(r.xpHud.string,'EXP 10');assert.equal(cues('xp_chain5').playing,false);
 }finally{r.onDestroy()}
});

test('Creator-only preview can jump straight to stage 30 and compare bicycle vs electric without touching the real saved game',async()=>{
 const {select}=await import('cc/env'),{sys}=await import('cc'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const previous=globalThis.location,key='rider-native-v1',saved=sys.localStorage.getItem(key),before=JSON.stringify(C.empty());sys.localStorage.setItem(key,before);
 let ui;
 try{
  for(const gear of [0,1,2,3]){
   globalThis.location={search:'?pilot=30&gear='+gear};select(false,false,true,true);
   ui=new RiderEntry();ui.onLoad();await flush();
   assert.equal(ui.pilotPreview,30);assert.equal(ui.service.pick().index,29);assert.equal(C.gearFor(ui.s.xp),gear);
   ui.dispatch();await ui.acceptOrder();assert.equal(ui.run.pilot.stage,30);assert.equal(ui.run.timing.speedFactor,gear?1.1:1);
   assert.ok(ui.run.feelTrial);assert.ok(ui.world.pilotMarkers.length>0);assert.equal(sys.localStorage.getItem(key),before);
   ui.onDestroy();ui=undefined;
  }
  select(false,false,true,false);ui=new RiderEntry();ui.onLoad();await flush();assert.equal(ui.pilotPreview,0);assert.equal(ui.service.pick().index,0);
 }finally{ui?.onDestroy();select(false,false,true);globalThis.location=previous;sys.localStorage.setItem(key,saved)}
});

test('returning from a run to lobby and opening dispatch clears destroyed xpHalo without throwing',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();
 try{
  r.onLoad();await flush();r.service.state=C.empty();
  r.lobby();r.dispatch();await r.acceptOrder();
  assert.ok(r.xpHalo?.node?.isValid);
  r.lobby();
  assert.equal(r.xpHalo,undefined);
  assert.doesNotThrow(()=>r.dispatch());
  assert.equal(r.page,'dispatch');
 }finally{r.onDestroy()}
});

test('pickup flies physically toward the rear chase camera facing the viewer before handing over to the 2D HUD trail',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const ui=new RiderEntry();ui.onLoad();await flush();
 try{
  ui.service.state=C.empty();ui.lobby();ui.dispatch();await ui.acceptOrder();
  const r=ui.run,p=r.pickups[0];r.distance=p.at-.01;r.lane=p.lane;r.x=(p.lane-1)*2.25;
  ui.update(.02);assert.equal(r.experience,1);
  const b=ui.world.experienceBursts[0],f=ui.xpFlights[0],initial=b.front.position.z;
  assert.ok(b.front.active);assert.equal(f.star.active,false);
  ui.update(.07);assert.ok(b.front.position.z>initial+.25);assert.ok(b.front.active);assert.equal(f.star.active,false);
  ui.update(.08);assert.equal(b.front.active,false);assert.equal(f.star.active,true);assert.ok(f.star.scale.x>1);
  ui.update(.09);assert.ok(f.star.scale.x<1.65);
  for(let i=0;i<5;i++)ui.update(.09);
  assert.ok(!ui.xpFlights.some(v=>v.pickup===p));assert.ok(!ui.world.experienceBursts.some(v=>v.pickup===p));
  assert.equal(ui.s.xp,0);
 }finally{ui.onDestroy()}
});

test('native lower card is a real optional 1060m/01:36 long task at any progression; upper stays normal and accepted long resumes',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();
  const primary=r.service.pick();assert.equal(primary.order.distance,380);assert.ok(labelText(r.content).includes('新任务 (2)'));
  assert.ok(labelText(r.content).includes('96s 长途'));assert.ok(labelText(r.content).some(t=>t.includes('1060m')));
  assert.ok(button(r.content,'接单出发')?.listeners.up?.length);action(r.content,'接长途单出发');await flush();
  assert.equal(r.page,'run');assert.equal(r.run.order.id,'O02');assert.equal(r.run.order.distance,1060);assert.equal(r.clock.string,'01:36');
  assert.equal(r.run.pilot.gates.length,24);assert.equal(r.run.pickups.length,70);assert.ok(r.world.pilotMarkers.length>0);
  const longId=r.service.pick().assignmentId;assert.notEqual(longId,primary.assignmentId);
  r.lobby();r.dispatch();assert.ok(button(r.content,'继续本单')?.listeners.up?.length);assert.ok(labelText(r.content).includes('新任务 (1)'));
  assert.ok(labelText(r.content).includes('原订单 · 完成长途后恢复'));assert.ok(!button(r.content,'原订单 · 完成长途后恢复')?.listeners.up?.length);assert.ok(labelText(r.content).some(t=>t.includes('380m')));
  assert.ok(!button(r.content,'接长途单出发')?.listeners.up?.length);
  action(r.content,'继续本单');await flush();assert.equal(r.run.assignmentId,longId);assert.equal(r.clock.string,'01:36');
  await r.service.settle({id:longId,assignmentId:longId,orderId:'O02',quality:100,distance:1060,complete:true,timingVersion:5,rideSeconds:88,violations:0});
  assert.equal(r.service.pick().assignmentId,primary.assignmentId);r.lobby();r.dispatch();action(r.content,'接单出发');await flush();
  assert.equal(r.run.order.distance,380);assert.notEqual(r.clock.string,'01:36');
 }finally{r.onDestroy()}
});

test('GM can start all 30 authentic route slots at each of four gear levels without modifying player data',async()=>{
 const {select}=await import('cc/env'),{RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{RiderService}=await import('../assets/scripts/RiderService.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const key='rider-native-v1',store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 select(false,false,true,true);
 try{
  const svc=new RiderService(new RiderPlatform('web',undefined,storage,{}));await svc.init();
  const original=svc.pick(),before=store.get(key);assert.ok(before);
  for(let stage=1;stage<=30;stage++)for(let gear=0;gear<C.GEAR.length;gear++){
   const a=svc.startGM(stage,gear);assert.equal(a.index,stage-1);assert.equal(a.order.id,C.orders[stage-1].id);
   assert.equal(a.event.id,C.events[(stage-1)%C.events.length].id);
   assert.equal(C.gearFor(svc.state.xp),gear);assert.equal(svc.gmTesting,true);
   assert.ok(C.routePlan(a.order,a.index,gear).pickups.length>0);
   if(stage===2){assert.equal(a.order.distance,420);assert.equal(C.routePlan(a.order,a.index,gear).timing.deadline,39)}
   assert.equal(store.get(key),before);assert.equal(svc.canRefreshAd,false);
  }
  assert.throws(()=>svc.startGM(31,0),/无效/);assert.throws(()=>svc.startGM(1,4),/无效/);
  const a=svc.startGM(30,3);assert.equal((await svc.command('accept',{assignmentId:a.assignmentId,mode:'normal'})).ok,true);
  await svc.settle({id:a.assignmentId,assignmentId:a.assignmentId,orderId:a.order.id,quality:100,complete:true});
  assert.equal(svc.state.ledger.length,1);assert.equal(store.get(key),before);
  svc.clearProgress();assert.equal(svc.pick().index,29);assert.ok(svc.gmTesting);assert.equal(store.get(key),before);
  const restored=svc.endGM();assert.equal(restored.assignmentId,original.assignmentId);assert.equal(svc.state.xp,0);assert.equal(svc.state.ledger.length,0);assert.equal(svc.gmTesting,false);
  assert.equal(store.get(key),before);
  // No developer controls in a release build or online account.
  select(false,false,true,false,false);assert.throws(()=>svc.startGM(1,1),/不支持/);
  select(false,false,true,false,true);const online=new RiderService(new RiderPlatform('web',undefined,storage,{apiBase:'https://example.com'}));
  assert.throws(()=>online.startGM(1,1),/不支持/);
 }finally{select(false,false,true)}
});

test('lobby has a direct settings entry and GM selection opens the real dispatch and run at the chosen stage and level',async()=>{
 const {select}=await import('cc/env'),{sys,UITransform}=await import('cc'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const key='rider-native-v1',old=sys.localStorage.getItem(key),profile=C.empty();profile.xp=65;sys.localStorage.setItem(key,JSON.stringify(profile));select(false,false,true,true);
 let r;
 try{
  r=new RiderEntry();r.onLoad();await flush();const original=r.service.pick();
  const direct=all(r.content).find(n=>n.name==='LobbyDispatchSettings'),start=all(r.content).find(n=>n.name==='OpenDispatch');
  assert.ok(direct&&start);assert.ok(direct.position.y-direct.getComponent(UITransform).height/2>=start.position.y+start.getComponent(UITransform).height/2);
  fire(direct);assert.equal(r.page,'settings');action(r.modal,'长途');await flush();assert.equal(C.dispatchState(r.s).settings.distance,'far');action(r.modal,'完成设置');assert.equal(r.page,'lobby');assert.equal(r.service.pick().assignmentId,original.assignmentId);
  const before=sys.localStorage.getItem(key);
  action(r.content,'GM');assert.equal(all(r.modal).filter(n=>n.name.startsWith('GMOrder:')).length,30);
  assert.equal(all(r.modal).filter(n=>n.name.startsWith('GMLevel:')).length,4);
  fire(all(r.modal).find(n=>n.name==='GMOrder:27'));fire(all(r.modal).find(n=>n.name==='GMLevel:2'));action(r.modal,'升一级');
  action(r.modal,'进入测试');await flush();assert.equal(r.page,'dispatch');assert.equal(r.service.pick().order.id,'O27');assert.equal(C.gearFor(r.s.xp),2);
  assert.ok(labelText(r.content).includes('GM测试 · 不计入正式记录'));
  action(r.content,'接单出发');await flush();assert.equal(r.page,'run');assert.equal(r.run.order.id,'O27');assert.equal(r.run.pilot.stage,27);
  r.pause(true);action(r.modal,'返回大厅');assert.equal(r.page,'lobby');assert.equal(sys.localStorage.getItem(key),before);
  action(r.content,'GM');action(r.modal,'退出测试');await flush();assert.equal(r.page,'lobby');assert.equal(r.service.pick().assignmentId,original.assignmentId);assert.equal(C.gearFor(r.s.xp),1);assert.equal(sys.localStorage.getItem(key),before);
 }finally{r?.onDestroy();select(false,false,true);sys.localStorage.setItem(key,old)}
});

test('live deductible amount, receipt disclosure and history drill-down expose actual itemized charges',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const {policeRoadResult}=await import('../assets/scripts/RoadIncidents.ts');const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run;run.quality=80;run.rideViolations.motorLane=1;run.violations=1;run.applyRoadOutcome(policeRoadResult());
  r.refreshHUD();assert.equal(r.deductionHud.string,'预计扣减 23 ›');
  const beforeTime=run.time,estimate=all(r.content).find(n=>n.name==='RideDeductionDetails');assert.ok(estimate);fire(estimate);
  assert.equal(r.page,'pause');assert.ok(labelText(r.modal).includes('预计扣减明细'));assert.ok(labelText(r.modal).includes('机动车道违规占道'));
  r.update(.1);assert.equal(run.time,beforeTime);action(r.modal,'继续配送');assert.equal(r.page,'run');assert.equal(r.deductionHud.string,'预计扣减 23 ›');
  r.policeNotice();assert.ok(labelText(r.modal).includes('临检模拟扣款'));assert.ok(labelText(r.modal).includes('−12'));assert.ok(labelText(r.modal).some(t=>t.includes('本单预计扣减 23')));
  r.showRun();run.distance=run.order.distance;run.rideSeconds=run.timing.deadline+4;run.time=-4;
  r.finish(true);await flush();
  const rec=r.lastResult;assert.equal(rec.penalty,26);
  const row=all(r.modal).find(n=>n.name==='ReceiptDeductionDetails');assert.ok(row);fire(row);
  const labels=labelText(r.modal);assert.ok(labels.includes('模拟扣减明细'));assert.ok(labels.includes('餐品破损'));assert.ok(labels.includes('机动车道违规占道'));assert.ok(labels.includes('交警临检 · 模拟处罚'));assert.ok(labels.includes('配送超时'));assert.ok(labels.includes('− 26'));
  action(r.modal,'返回');assert.ok(labelText(r.modal).includes('扣减明细 ›'));
  r.lobby();r.history(C.dayKey(r.service.now()));const eventRow=all(r.content).find(n=>n.name==='EventHistoryRow');assert.ok(eventRow);fire(eventRow);
  action(r.modal,'扣减明细 ›');assert.ok(labelText(r.modal).includes('模拟扣减明细'));action(r.modal,'返回');assert.ok(labelText(r.modal).includes('奇遇回放'));
  action(r.modal,'返回记录');
  const next=r.service.pick();C.accept(r.s,next.assignmentId,r.service.now());C.settle(r.s,{id:next.assignmentId,assignmentId:next.assignmentId,orderId:next.order.id,quality:55,complete:false,violations:0,distance:100});
  r.history(C.dayKey(r.service.now()));const simple=all(r.content).find(n=>n.name==='DeductionHistoryRow');assert.ok(simple);fire(simple);
  assert.ok(labelText(r.modal).includes('未完成配送'));action(r.modal,'返回');assert.equal(r.page,'history');
 }finally{r.onDestroy()}
});

test('lobby ranking opens real daily reference, lists top 10 plus self, and does not fabricate WeChat friends on web',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{select}=await import('cc/env'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 select(false,false,true);const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.s.nickname='测试骑手';r.service.now=()=>Date.parse('2026-12-28T19:00:00+08:00');r.lobby();
  fire(all(r.content).find(n=>n.name==='LobbyIncomeRank'));assert.equal(r.page,'rank');
  let l=labelText(r.modal);assert.ok(l.includes('收入排行榜'));assert.ok(l.includes('我的名次'));assert.ok(l.includes('测试骑手'));assert.ok(l.includes('虚拟骑手参考 · 非真实联网玩家'));
  assert.equal(l.filter(t=>/^\d+单$/.test(t)).length,10);
  action(r.modal,'微信好友榜');assert.ok(labelText(r.modal).includes('微信小游戏内可使用'));assert.equal(r.rankCanvas,undefined);
  action(r.modal,'当日收入榜');r.service.now=()=>Date.parse('2026-12-29T05:00:00+08:00');r.update(.01);assert.ok(labelText(r.modal).some(v=>v.includes('2026-12-29')));
  action(r.modal,'返回大厅');assert.equal(r.page,'lobby');
 }finally{r.onDestroy();select(false,false,true)}
});

test('WeChat rank is opt-in only, syncs signed simulated net income, and renders open context via real UI button',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{select}=await import('cc/env'),{sys}=await import('cc'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const oldWx=globalThis.wx,oldConsent=sys.localStorage.getItem('rider-friend-rank-opt-in'),messages=[],uploads=[];
 const canvas={width:0,height:0};let granted=false,prompts=0;
 globalThis.wx={
  getSetting:o=>o.success({authSetting:granted?{'scope.WxFriendInteraction':true}:{}}),
  authorize:o=>{prompts++;granted=true;o.success({})},
  getPrivacySetting:o=>o.success({needAuthorization:false}),
  setUserCloudStorage:o=>{uploads.push(o.KVDataList);o.success({})},
  getOpenDataContext:()=>({canvas,postMessage:m=>messages.push(m)})
 };
 select(true,false,false);sys.localStorage.setItem('rider-friend-rank-opt-in','');let r;
 try{
  r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
  assert.equal(uploads.length,0);fire(all(r.content).find(n=>n.name==='LobbyIncomeRank'));action(r.modal,'微信好友榜');await flush();
  assert.equal(prompts,0);assert.equal(messages.length,0);assert.equal(uploads.length,0);assert.ok(button(r.modal,'授权并查看'));
  action(r.modal,'授权并查看');await flush();await flush();assert.equal(prompts,1);assert.equal(uploads.length,1);assert.equal(uploads[0][0].key,'rider_sim_income_total_v1');assert.equal(uploads[0][0].value,'0');
  assert.ok(r.rankCanvas);assert.equal(canvas.width,600);assert.equal(canvas.height,722);assert.ok(messages.some(x=>x.type==='riderShowIncomeRank'));
  action(r.modal,'当日收入榜');assert.equal(r.rankCanvas,undefined);assert.ok(messages.some(x=>x.type==='riderHideIncomeRank'));
  await r.platform.syncFriendIncome(-12);assert.equal(uploads.at(-1)[0].value,'-12');
  granted=false;assert.equal(await r.platform.syncFriendIncome(50),false);assert.equal(uploads.at(-1)[0].value,'-12');
 }finally{r?.onDestroy();select(false,false,true);globalThis.wx=oldWx;sys.localStorage.setItem('rider-friend-rank-opt-in',oldConsent)}
});

test('settlement displays five-rating stars and explicit subsidy and actual history shows the rating',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();const run=r.run;
  run.eventStarted=true;assert.ok(run.resolve(run.event.kind==='choice'?run.event.correct:true));
  run.distance=run.order.distance;run.quality=100;run.rideSeconds=run.timing.deadline-1;run.time=1;
  r.finish(true);await flush();assert.equal(r.lastResult.rating,5);assert.equal(r.lastResult.ratingBonus,3);
  assert.equal(all(r.modal).filter(n=>/^RatingStar[1-5]$/.test(n.name)).length,5);
  assert.ok(labelText(r.modal).includes('配送评价 5/5'));assert.ok(labelText(r.modal).includes('五星补贴 +3'));
  r.lobby();r.history(C.dayKey(r.service.now()));assert.ok(labelText(r.content).includes('5星 +3'));
 }finally{r.onDestroy()}
});

test('actual continuous boosted ride plays five ascending pickup cues exactly once, then resets for the next group',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.service.state.xp=65;r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run,notes=['xp','xp_chain2','xp_chain3','xp_chain4','xp_chain5'],seen=[],signals=[];
  r.platform.vibrate=kind=>signals.push(kind);run.held=true;
  const count=()=>notes.map(n=>r.sounds.sources.get(n).starts);
  let last=count(),steps=0;
  while(run.experience<5&&steps++<600){
   r.update(1/60);const next=count();
   next.forEach((n,i)=>{if(n>last[i]){assert.equal(n,last[i]+1);seen.push(i+1)}});last=next;
  }
  assert.equal(run.experience,5);assert.deepEqual(seen,[1,2,3,4,5]);assert.equal(signals.filter(v=>v==='light').length,1);
  assert.ok(labelText(r.content).includes('五连收集！'));
  // Moving to the next group plays pitch one regardless of the previous full chain.
  const firstNext=run.pickups.find(p=>p.id==='xp-1-0');
  run.obstacles=[];run.pilot.gates=[];run.trip.legs=[];run.trip.hazards=[];
  run.distance=firstNext.at-.001;run.lane=firstNext.lane;run.x=(firstNext.lane-1)*2.25;r.update(1/60);
  assert.equal(run.experience,6);assert.equal(r.sounds.sources.get('xp').starts,2);assert.equal(r.sounds.sources.get('xp_chain5').starts,1);
  assert.ok(notes.slice(1).every(n=>!r.sounds.sources.get(n).playing));
 }finally{r.onDestroy()}
});

test('native actual traffic scenes display world fixtures and different 2D setup and result images',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const {trafficIncidents}=await import('../assets/scripts/RoadIncidents.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  for(const [index,kind] of ['signal','zebra','turn','door'].entries()){
   r.service.state=C.empty();r.service.state.nextOrder=r.service.state.dispatch.cursor=index;r.lobby();r.dispatch();await r.acceptOrder();
   const run=r.run,t=run.trip.trafficScenes.find(v=>v.kind===kind);assert.ok(t,kind);
   const scene=r.world.trafficNodes.find(v=>v.scene===t);assert.ok(scene&&scene.root.name==='TrafficScene:'+kind);assert.ok(scene.actor);
   run.liveSeconds=12;run.distance=(t.at-5.05)/run.worldScale;
   run.obstacles=[];run.pilot.gates=[];run.pickups=[];run.trip.hazards=[];run.trip.legs=[];run.eventAt=Infinity;
   r.world.update(run);r.world.animate(.02,run);assert.ok(scene.root.active);if(kind==='signal'){assert.ok(scene.red.active);assert.equal(scene.green.active,false)}
   const priorTime=run.time;r.update(.03);assert.equal(r.page,'gate');assert.equal(run.trip.pending.type,kind);
   assert.ok(all(r.modal).some(n=>n.name==='TrafficIncidentIllustration'));assert.ok(!all(r.modal).some(n=>n.name==='EventIllustration'));
   const picture=()=>all(r.modal).find(n=>n.name==='TrafficIncidentIllustration');
   const first=picture();assert.equal(first.plotArtKey,'PlotTraffic:'+index);
   const {Sprite}=await import('cc');assert.ok(first.getComponent(Sprite).spriteFrame.texture);
   const paused=run.time;r.update(.1);assert.equal(run.time,paused);
   action(r.modal,trafficIncidents[kind].choices[0].label);assert.equal(run.roadEvents.at(-1).kind,kind);assert.equal(run.violations,0);assert.ok(run.time<priorTime);assert.ok(t.done);
   assert.notEqual(picture().plotArtKey,first.plotArtKey);assert.ok(picture().getComponent(Sprite).spriteFrame.texture);
   r.update(.02);if(kind==='signal'){assert.equal(scene.red.active,false);assert.ok(scene.green.active)}
   action(r.modal,'继续送餐');assert.equal(r.page,'run');
  }
 }finally{r.onDestroy()}
});

test('deduction details is a single clipped scroll list, all costs remain accessible and totals and button stay fixed',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{ScrollView,UITransform,Mask}=await import('cc');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  const lines=Array.from({length:13},(_,i)=>({id:'cost'+i,label:'费用明细'+i,detail:'模拟费用',amount:i+1}));
  let returned=false;
  r.deductionDetails({deductions:lines,penalty:91,gross:100,income:9},()=>returned=true);
  const viewport=all(r.modal).find(n=>n.name==='DeductionViewport');
  const list=viewport.getComponent(ScrollView);
  assert.ok(viewport.getComponent(Mask));assert.equal(list.vertical,true);assert.equal(list.horizontal,false);assert.equal(list.inertia,true);
  assert.ok(list.content.getComponent(UITransform).height>viewport.getComponent(UITransform).height);
  assert.equal(all(list.content).filter(n=>n.name.startsWith('DeductionRow:')).length,13);
  assert.ok(labelText(list.content).includes('费用明细12'));
  assert.equal(list.getMaxScrollOffset().y,13*93-550);
  assert.ok(labelText(r.modal).includes('上下滑动查看全部 13 项')||labelText(r.modal).some(t=>t.includes('上下滑动查看全部 13 项')));
  assert.ok(labelText(r.modal).includes('− 91'));
  action(r.modal,'返回');assert.ok(returned);
 }finally{r.onDestroy()}
});

test('food integrity icon shakes side to side on actual quality loss only and resets to original position',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run,icon=r.foodIconHUD;assert.equal(icon.name,'FoodIntegrityIcon');const x=icon.position.x,y=icon.position.y;
  r.refreshHUD(.1);assert.equal(icon.position.x,x);
  run.quality-=18;r.refreshHUD();assert.ok(icon.position.x>x);assert.ok(icon.eulerAngles.z>0);
  const fixed=r.hud.node.position.x;r.refreshHUD(.075);assert.ok(icon.position.x<x);
  assert.equal(r.hud.node.position.x,fixed);assert.equal(r.hud.string,'82%');
  for(let i=0;i<6;i++)r.refreshHUD(.1);assert.equal(icon.position.x,x);assert.equal(icon.position.y,y);assert.equal(icon.eulerAngles.z,0);
  run.quality-=5;r.refreshHUD(.05);assert.notEqual(icon.position.x,x);
  r.pause();run.quality-=8;r.showRun();assert.notEqual(r.foodIconHUD.position.x,x);
  for(let i=0;i<6;i++)r.refreshHUD(.1);assert.equal(r.foodIconHUD.position.x,x);
 }finally{r.onDestroy()}
});

test('receipt explicitly displays other driver compensation even when the rider also has deductions',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.receipt({income:28,gross:33,penalty:5,xp:12,quality:75,complete:true,food:'测试餐品',place:'测试地点',rating:3,driverCompensation:20,eventBonus:20,eventCompensation:5},false,true);
  assert.ok(labelText(r.modal).includes('对方模拟赔偿 +20 · 奇遇赔付 −5'));
  assert.ok(labelText(r.modal).includes('− 5'));
 }finally{r.onDestroy()}
});

test('native rendered bus remains solid under actual sustained acceleration, then steering passes and rear overspeed contact alone opens driver-fault modal',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),{route,travelWorldX,SIM_LANE}=await import('../assets/scripts/Street.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run;run.trip.legs=[];run.trip.hazards=[];run.trip.trafficScenes=[];run.obstacles=[];run.pickups=[];run.pilot.gates=[];run.eventAt=Infinity;
  run.distance=35/run.worldScale;run.lane=0;run.shift(-1);run.x=-2*SIM_LANE;run.motorViolation=true;run.rideViolations.motorLane=1;run.violations=1;
  run.tick(0,r.world.trafficTime);
  const bus=run.trafficPhysics.bodies.find(v=>v.a.id==='delivery-van'),fast=run.trafficPhysics.bodies.find(v=>v.a.burst);
  bus.at=run.distance*run.worldScale+bus.length+2;fast.at=run.distance*run.worldScale+42;
  const guest=r.world.guests.find(x=>x.kind==='bus');let blocked=0;
  for(let i=0;i<120;i++){
   run.held=true;r.update(.05);if(r.page==='gate'){if(run.trip.pending?.type==='driver'){action(r.modal,run.trip.pending.incident.choices[0].label);action(r.modal,'继续送餐')}else if(run.policePending)action(r.modal,'接受处理 · 安全回道')}
   const at=run.distance*run.worldScale,actual=run.trafficVehicles.find(v=>v.a.id==='delivery-van'),x=travelWorldX(run.x),path=route(actual.at);
   if(guest.root.active){assert.ok(Math.abs(guest.root.position.x-(path.x+actual.a.lane*path.cos))<1e-5);assert.ok(Math.abs(guest.root.position.z-(at-actual.at-actual.a.lane*path.sin))<1e-5)}
   if(Math.abs(x-actual.a.lane)<actual.width-1e-5)assert.ok(Math.abs(actual.at-at)>=actual.length-1e-5);
   if(run.trafficPhysics.blocked)blocked++;
  }
  assert.ok(blocked>20);assert.ok(run.rideViolations.motorCollision<=2);
  for(let i=0;i<240&&run.x< -SIM_LANE-1e-6;i++){
   if(run.lane===-1&&run.motorCrossingOpen)run.shift(1);r.update(.05);
   if(r.page==='gate'&&run.policePending)action(r.modal,'接受处理 · 安全回道');
   if(r.page==='gate'&&run.trip.pending?.type==='driver'){action(r.modal,run.trip.pending.incident.choices[0].label);action(r.modal,'继续送餐')}
  }
  assert.equal(run.x,-SIM_LANE);
  // Reseed a distinct actual rear-end configuration, with no scene conflict.
  run.liveSeconds+=12;run.distance=42/run.worldScale;run.motorImpactFor=0;run.roadEvents=[];run.motorExposure=0;run._lane=0;run.x=-SIM_LANE;run.speed=15;run.held=false;
  run.tick(0,0);run._lane=-1;run.x=-2*SIM_LANE;run.motorViolation=true;run.motorImpactFor=0;const f=run.trafficPhysics.bodies.find(v=>v.a.burst),b=run.trafficPhysics.bodies.find(v=>v.a.id==='delivery-van');
  f.at=run.distance*run.worldScale-f.length-.15;b.at=run.distance*run.worldScale+36;r.world.elapsed=0;
  const violations=run.violations;
  for(let i=0;i<70&&r.page==='run';i++)r.update(1/120);
  assert.equal(r.page,'gate');assert.equal(run.trip.pending?.type,'driver');assert.ok(all(r.modal).some(n=>n.plotArtKey==='PlotTraffic:4'));assert.ok(labelText(r.modal).includes('后车快成了风'));assert.ok(all(r.modal).some(n=>n.name==='TrafficIncidentIllustration'));assert.equal(run.violations,violations);
  const time=run.time;r.update(.1);assert.equal(time,run.time);action(r.modal,run.trip.pending.incident.choices[0].label);assert.equal(run.roadEvents.at(-1).kind,'driver');assert.equal(run.roadEvents.at(-1).violation,false);action(r.modal,'继续送餐');assert.equal(r.page,'run');
 }finally{r.onDestroy()}
});

test('dispatch and native ride HUD display assigned scene, weather, period and actual adverse-weather subsidy, retaining assignment on reopen',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),{climateFor}=await import('../assets/scripts/RiderClimate.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  for(let index=0;index<4;index++){
   r.service.state=C.empty();r.service.state.nextOrder=index;r.service.state.dispatch.cursor=index;r.run=undefined;r.lobby();r.dispatch(0);
   const offer=r.service.pick(),climate=climateFor(offer);
   const title=climate.sceneName+' · '+climate.weatherName+' · '+climate.periodName;
   assert.ok(labelText(r.content).some(v=>v.startsWith(title)));
   if(climate.weatherBonus)assert.ok(labelText(r.content).some(v=>v.includes('天气补贴 +'+climate.weatherBonus)));
   await r.acceptOrder();assert.equal(r.page,'run');
   assert.ok(all(r.content).some(n=>n.name==='RideClimateBadge'));
   assert.ok(r.climateLabel.string.startsWith(title));assert.equal(r.rideClimate.weatherBonus,climate.weatherBonus);
   r.pause();r.showRun();assert.equal(r.run.assignmentId,offer.assignmentId);assert.equal(r.rideClimate.weather,climate.weather);
  }
 }finally{r.onDestroy()}
});

test('daily delivery reward card opens actual progress panel, settlement shows credited weather and milestone bonus, history and 05:00 refresh stay correct',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  let clock=Date.UTC(2026,11,28,20,59,59,999);r.service.now=()=>clock;
  const day=C.dayKey(clock);r.service.state=C.empty();r.s.nextOrder=2;r.s.dispatch.cursor=2;
  for(let i=0;i<4;i++)r.s.ledger.push({id:'history-'+i,day,at:clock-i-1,food:'米饭',place:'小区',quality:100,complete:true,income:20,penalty:0,xp:15,distance:400,good:true});
  r.lobby();assert.ok(labelText(r.content).includes('冲单奖 4/5'));
  let badge=all(r.content).find(n=>n.name==='DailyDeliveryReward');fire(badge);
  assert.equal(r.page,'daily-reward');assert.ok(labelText(r.modal).includes('今日完成 4 单'));assert.ok(labelText(r.modal).includes('还需 1 单'));
  action(r.modal,'返回大厅');r.dispatch();await r.acceptOrder();assert.equal(r.page,'run');
  r.run.distance=r.run.order.distance;r.run.quality=100;r.run.rideSeconds=r.run.timing.deadline-1;r.finish(true);await flush();
  assert.equal(r.page,'settle');assert.equal(r.lastResult.weatherBonus,3);assert.equal(r.lastResult.dailyRewardBonus,8);
  assert.ok(labelText(r.modal).includes('恶劣天气补贴 +3 · 冲单达标奖 +8 · 已入账'));
  action(r.modal,'再跑一单');assert.equal(r.page,'lobby');assert.ok(labelText(r.content).includes('冲单奖 5/10'));
  r.history(day);assert.ok(labelText(r.content).includes('天气补贴 +3  ·  冲单奖励 +8'));
  const history=all(r.content).find(n=>n.name==='EventHistoryRow');assert.ok(history);fire(history);
  assert.ok(labelText(r.modal).includes('恶劣天气补贴'));assert.ok(labelText(r.modal).includes('每日冲单达标奖'));
  r.lobby();badge=all(r.content).find(n=>n.name==='DailyDeliveryReward');fire(badge);
  assert.ok(labelText(r.modal).includes('已自动入账 +8 模拟元'));assert.ok(labelText(r.modal).includes('已自动入账'));
  clock+=1;r.update(.1);assert.ok(labelText(r.modal).includes('今日完成 0 单'));assert.ok(labelText(r.modal).includes('已自动入账 +0 模拟元'));
 }finally{r.onDestroy()}
});

test('native world switches authored theme nodes, actual weather rain and lights, and stable long-route tile phases without changing rider coordinates',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),{RideRun}=await import('../assets/scripts/RideRun.ts'),{climateFor,themeAt}=await import('../assets/scripts/RiderClimate.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  const world=r.world,p=C.pick(C.empty()),names=['market','oldtown','newtown','countryside'];
  for(let index=0;index<4;index++){
   const offer={...p,index,assignmentId:'climate'+index,plotSeed:'fixed',order:{...p.order,distance:500}};
   const plan=climateFor(offer);world.showLobby(0,offer);assert.equal(world.environment.theme,names[index]);
   const run=new RideRun(offer,0);world.start(run);
   assert.deepEqual(world.environment,plan);assert.equal(world.environmentTheme,plan.theme);
   if(index>0)assert.ok([...world.sceneryTiles].some(([key,n])=>key.includes(':'+plan.theme+':')&&(n.near.active||n.far.active)));
   assert.equal(world.rainNodes.length,plan.weather==='rain'||plan.weather==='storm'?3:0);
   assert.equal(world.headlamps[0].active,plan.period==='dusk'||plan.period==='night');
   assert.equal(world.rider.position.x,0);
   if(world.rainNodes.length){const n=world.rainNodes[0],before=n.position.y;world.animate(.08,run);assert.notEqual(n.position.y,before);assert.ok(world.wetTiles.some(n=>n.active))}
   if(plan.period==='dusk'||plan.period==='night')assert.ok([...world.windowTiles.values()].some(n=>n.active));
   world.start(new RideRun(offer,0));assert.deepEqual(world.environment,plan);
  }
  const longOffer={...p,index:1,assignmentId:'trial-climate',plotSeed:'fixed',order:{...p.order,id:'O02',longTrial:true,distance:1060}};
  const run=new RideRun(longOffer,0);world.start(run);const plan=world.environment;
  assert.equal(plan.themes.length,2);
  // Native trip destination tiles keep priority, while an absolute long-route
  // anchor can choose a new theme before the destination.
  run.trip.legs=[];run.trip.trafficScenes=[];
  const worldLen=run.order.distance*run.worldScale;
  let center=72;while(themeAt(plan,center,worldLen)===plan.theme)center+=72;
  run.distance=(center+12)/run.worldScale;world.update(run,.016);
  assert.equal(world.environmentTheme,plan.themes[1]);assert.ok([...world.sceneryTiles].some(([key,n])=>key.includes(':'+plan.themes[1]+':')&&(n.near.active||n.far.active)));
 }finally{r.onDestroy()}
});

test('native timed police node appears after real three-second motor occupation, five-second catch charges before the first popup window',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),{SIM_LANE}=await import('../assets/scripts/Street.ts');
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.service.state=C.empty();r.lobby();r.dispatch();await r.acceptOrder();
  const run=r.run;run.trip.legs=[];run.trip.hazards=[];run.trip.trafficScenes=[];run.obstacles=[];run.pickups=[];run.pilot.gates=[];run.eventAt=Infinity;run.trafficVisible=()=>false;
  run.distance=20/run.worldScale;run._lane=-1;run.x=-2*SIM_LANE;
  for(let i=0;i<59;i++)r.update(.05);
  assert.equal(r.page,'run');assert.equal(r.world.policeAhead.active,false);
  r.update(.05);assert.ok(r.world.policeAhead.active);assert.ok(run.policeAheadAt!==undefined);assert.match(r.tip.string,/前方交警/);
  for(let i=0;i<40;i++)r.update(.05);
  assert.equal(r.page,'run');assert.ok(run.roadEvents.some(v=>v.kind==='police'));assert.match(r.tip.string,/已拦停/);
  const at=run.distance,time=run.time;
  for(let i=0;i<110&&r.page==='run';i++)r.update(.05);
  assert.equal(r.page,'gate');assert.ok(run.liveSeconds>=10-1e-7);assert.equal(run.distance,at);assert.equal(run.time,time);
  assert.ok(labelText(r.modal).includes('交警临检'));action(r.modal,'接受处理 · 安全回道');
  assert.equal(r.page,'run');assert.equal(run.lane,-1);assert.equal(run.roadEvents.filter(v=>v.kind==='police').length,1);
 }finally{r.onDestroy()}
});

test('four optional order ad placements use only native completed videos, preserve real run/receipt and hide unconfigured release ads',async()=>{
 const {select}=await import('cc/env'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{RiderService}=await import('../assets/scripts/RiderService.ts'),{RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},callbacks={};const units=[];
 const sdk={shareAppMessage(){},createRewardedVideoAd(o){units.push(o.adUnitId);return {show:()=>Promise.resolve(),onClose(f){callbacks.close=f},onError(f){callbacks.error=f},offClose(){},offError(){},destroy(){}}}};
 select(true,false,false);const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.platform=new RiderPlatform('wechat',sdk,storage,{});
  r.service=new RiderService(r.platform);r.service.state=C.empty();r.lobby();r.dispatch();
  assert.ok(!button(r.content,'接单 · 广告防洒膜'));assert.equal(units.length,0);
  r.platform=new RiderPlatform('wechat',sdk,storage,{rewardedAdUnitId:'test-order'});
  r.service=new RiderService(r.platform);r.service.state=C.empty();r.lobby();r.dispatch();
  const p=r.service.pick();assert.ok(button(r.content,'接单 · 广告防洒膜'));assert.equal(units.length,0);
  action(r.content,'接单 · 广告防洒膜');await flush();assert.equal(r.service.pick().assignmentId,p.assignmentId);assert.equal(r.service.pick().accepted,true);assert.deepEqual(units,['test-order']);
  callbacks.close({isEnded:false});await flush();assert.equal(r.service.pick().spillFilm,false);
  action(r.content,'看广告 · 防洒膜');await flush();callbacks.close({isEnded:true});await flush();
  assert.equal(r.service.pick().spillFilm,true);assert.equal(r.page,'dispatch');assert.ok(button(r.content,'防洒膜已备好'));
  action(r.content,'继续本单');await flush();assert.equal(r.page,'run');assert.ok(r.run.filmAvailable);
  const run=r.run;run.applyRoadOutcome({id:'film-test',kind:'driver',text:'测试',seconds:0,loss:20,violation:false,cash:0});
  assert.equal(run.quality,90);assert.ok(run.spillFilmUsed);r.refreshHUD();assert.ok(labelText(r.content).includes('防洒膜 · 已消耗'));
  r.pause();assert.ok(button(r.modal,'防洒膜已消耗'));action(r.modal,'继续配送');
  // Enter actual failure (exhausted quality and grace) and opt into rescue.
  run.quality=0;run.time=-run.timing.grace;run.rideSeconds=run.timing.deadline+run.timing.grace;run.finished=true;
  r.finish(false);assert.equal(r.page,'settle');assert.ok(labelText(r.modal).includes('延长补救15秒，餐品恢复至65%'));const oldElapsed=run.rideSeconds;
  action(r.modal,'看广告 · 继续补救');await flush();callbacks.close({isEnded:true});await flush();
  assert.equal(r.page,'run');assert.equal(run.quality,65);assert.equal(run.rideSeconds,oldElapsed);assert.ok(run.rescueApplied&&!run.expired);
  // Finish at destination in extended grace; original late charge survives.
  run.distance=run.order.distance;run.finished=true;run.eventStarted=run.eventDone=true;r.finish(true);await flush();
  assert.equal(r.page,'settle');assert.ok(r.lastResult.complete);assert.ok(r.lastResult.latePenalty>0);
  const before={...r.lastResult},oldXp=r.s.xp;
  assert.ok(button(r.modal,'公司代缴（看广告）'));assert.ok(button(r.modal,'基础奖励加倍（广告）'));assert.ok(button(r.modal,'分享给好友'));assert.ok(button(r.modal,'再跑一单'));
  action(r.modal,'公司代缴（看广告）');await flush();callbacks.close({isEnded:true});await flush();
  const paid=r.lastResult.companyFineCredit;assert.ok(paid>0);assert.equal(r.lastResult.penalty,before.penalty);assert.equal(r.lastResult.income,before.income+paid);assert.ok(button(r.modal,'公司已代缴 +'+paid));
  action(r.modal,'基础奖励加倍（广告）');await flush();callbacks.close({isEnded:true});await flush();
  assert.ok(r.lastResult.adSettlementBonus);assert.equal(r.s.xp,oldXp+before.adBonusBaseXp);assert.equal(r.lastResult.income,before.income+paid+before.adBonusBaseFare);assert.equal(C.stats(r.s).orders,1);
  assert.deepEqual(units,Array(5).fill('test-order'));
  assert.ok(!button(r.modal,'公司代缴（看广告）'));assert.ok(!button(r.modal,'基础奖励加倍（广告）'));assert.ok(button(r.modal,'再跑一单'));
  const state=JSON.parse(storage.getItem('rider-native-v1'));assert.equal(state.ledger[0].adSettlementBonus.xp,before.adBonusBaseXp);
 }finally{r.onDestroy();select(false,false,true)}
});

test('completed order ad survive claim transport failure; retry/relaunch never need another video',async()=>{
 const {RiderService}=await import('../assets/scripts/RiderService.ts'),{RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},callbacks={};let plays=0;
 const sdk={createRewardedVideoAd(){plays++;return {show:()=>Promise.resolve(),onClose(f){callbacks.close=f},onError(f){callbacks.error=f},offClose(){},offError(){},destroy(){}}}};
 const platform=new RiderPlatform('wechat',sdk,storage,{rewardedAdUnitId:'configured-order'});
 const svc=new RiderService(platform);const p=svc.pick();await svc.command('accept',{assignmentId:p.assignmentId});
 const orig=svc.command.bind(svc);svc.command=async(action,payload)=>{if(action==='order-ad-complete')throw Error('network');return orig(action,payload)};
 const watched=svc.watchOrderAd('spill-film',p.assignmentId);await flush();callbacks.close({isEnded:true});await assert.rejects(watched,/network/);
 assert.ok(svc.orderRewardPending);assert.equal(svc.pick().spillFilm,false);
 const reload=new RiderService(platform);await reload.init();assert.equal(plays,1);assert.equal(reload.orderRewardPending,undefined);assert.equal(reload.pick().assignmentId,p.assignmentId);assert.equal(reload.pick().spillFilm,true);
 const second=await reload.watchOrderAd('spill-film',p.assignmentId);assert.equal(second.ok,false);assert.equal(plays,1);
});

test('explicit GM order-ad simulation never invokes SDK, never changes real save, and is denied outside GM',async()=>{
 const {select}=await import('cc/env'),{RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{RiderService}=await import('../assets/scripts/RiderService.ts'),{RiderPlatform}=await import('../assets/scripts/RiderPlatform.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 let actualAds=0;const platform=new RiderPlatform('wechat',{createRewardedVideoAd(){actualAds++;throw Error('No real ad should play in GM')}},storage,{rewardedAdUnitId:'test'});
 select(false,false,true,true,true);
 const r=new RiderEntry();r.onLoad();await flush();
 try{
  r.platform=platform;r.service=new RiderService(platform);r.service.state=C.empty();const original=r.service.pick(),saved=storage.getItem('rider-native-v1');
  assert.equal((await r.service.watchOrderAd('spill-film',original.assignmentId,undefined,true)).ok,false);
  r.service.startGM(1,0);r.lobby();r.dispatch();assert.ok(button(r.content,'GM接单 · 模拟防洒膜'));
  action(r.content,'GM接单 · 模拟防洒膜');await flush();assert.ok(r.service.pick().spillFilm);
  action(r.content,'继续本单');await flush();assert.ok(r.run.filmAvailable);
  r.run.quality=0;r.run.time=-r.run.timing.grace;r.run.rideSeconds=r.run.timing.deadline+r.run.timing.grace;r.run.finished=true;
  r.finish(false);assert.ok(button(r.modal,'GM模拟广告 · 继续补救'));action(r.modal,'GM模拟广告 · 继续补救');await flush();
  assert.equal(r.run.quality,65);assert.equal(r.page,'run');
  r.run.distance=r.run.order.distance;r.run.eventStarted=r.run.eventDone=true;r.finish(true);await flush();
  action(r.modal,'GM模拟广告 · 代缴');await flush();action(r.modal,'GM模拟广告 · 加成');await flush();
  assert.ok(r.lastResult.adSettlementBonus&&r.lastResult.companyFineCredit>0);
  r.service.endGM();assert.equal(r.service.state.ledger.length,0);assert.equal(r.service.state.xp,0);assert.equal(r.service.pick().assignmentId,original.assignmentId);assert.equal(storage.getItem('rider-native-v1'),saved);assert.equal(actualAds,0);
 }finally{r.onDestroy();select(false,false,true)}
});

test('theme gallery previews locked gear, equips available theme, holds it in lobby and native run, and queues restoration of classic',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
 const original=r.service.pick().assignmentId;
 r.gear();action(r.modal,'主题装备');checkButtons(r.modal);
 fire(all(r.modal).find(n=>n.name==='ThemeSelect:lion'));
 assert.ok(labelText(r.modal).includes('需 360 EXP'));assert.equal(button(r.modal,'经验不足').listeners.up,undefined);
 assert.equal(r.world.equipmentTheme,'classic');assert.ok(all(r.world.showcase).some(n=>n.name==='Vehicle0:lion'));
 fire(all(r.modal).find(n=>n.name==='ThemeSelect:lemon'));
 action(r.modal,'穿戴主题');await flush();assert.equal(r.s.equipmentTheme,'lemon');assert.equal(r.world.equipmentTheme,'lemon');
 assert.ok(all(r.world.rider).some(n=>n.name==='VehicleBase0:lemon'));assert.ok(all(r.world.rider).some(n=>n.name==='SwingBag:lemon'));
 action(r.modal,'返回大厅');assert.equal(r.page,'lobby');assert.equal(r.service.pick().assignmentId,original);
 r.dispatch();await r.acceptOrder();assert.equal(r.page,'run');assert.equal(r.world.equipmentTheme,'lemon');assert.equal(r.s.xp,0);
 r.lobby();r.gear();action(r.modal,'主题装备');fire(all(r.modal).find(n=>n.name==='ThemeSelect:classic'));
 action(r.modal,'穿戴主题');await flush();assert.equal(r.world.equipmentTheme,'lemon');assert.equal(r.s.equipmentTheme,'classic');assert.equal(C.currentTheme(r.s),'lemon');assert.ok(labelText(r.modal).includes('下单使用'));
 const p=r.service.pick();C.settle(r.s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,complete:false,good:false,quality:0,violations:0,distance:0});r.lobby();assert.equal(r.world.equipmentTheme,'classic');
 r.onDestroy();
});

test('native activated vehicle gallery uses chosen chassis and vehicle physics without reducing career privileges; later switch is queued during a delivery',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.s.xp=175;r.lobby();
 r.gear(3);assert.equal(button(r.modal,'尚未激活').listeners.up,undefined);
 r.gear(0);checkButtons(r.modal);action(r.modal,'使用这套装备');await flush();
 assert.equal(C.equippedGear(r.s),0);assert.equal(C.gearFor(r.s.xp),2);
 assert.equal(r.world.gear,0);assert.ok(all(r.world.rider).some(n=>n.name==='VehicleBase0'));
 action(r.modal,'主题装备');fire(all(r.modal).find(n=>n.name==='ThemeSelect:night'));
 action(r.modal,'穿戴主题');await flush();assert.equal(r.s.equipmentTheme,'night');action(r.modal,'返回大厅');
 r.dispatch();await r.acceptOrder();assert.equal(r.run.vehicleLevel,0);assert.equal(r.run.gearLevel,2);
 assert.equal(r.run.timing.speedFactor,1);assert.equal(r.run.gear.steady,C.GEAR[0].steady);assert.equal(r.run.gear.risk,C.GEAR[2].risk);
 assert.ok(all(r.world.rider).some(n=>n.name==='VehicleBase0:night'));
 r.lobby();r.gear(2);action(r.modal,'使用这套装备');await flush();
 assert.equal(C.equippedGear(r.s),2);assert.equal(C.currentGear(r.s),0);assert.ok(labelText(r.modal).some(t=>t.includes('下一单生效')));
 action(r.modal,'返回大厅');r.dispatch();await r.acceptOrder();assert.equal(r.run.vehicleLevel,0);assert.equal(r.s.xp,175);
 r.onDestroy();
});

test('dispatch gives a usable situational recommendation and trait cards explain tradeoffs; chosen theme is held for the active order',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts');
 const r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.s.xp=175;r.s.nextOrder=r.s.dispatch.cursor=2;r.lobby();r.dispatch();
 const banner=all(r.content).find(n=>n.name==='GearAdvice');assert.ok(banner?.listeners.up?.length);
 assert.ok(labelText(r.content).some(s=>s.includes('海盐航线')&&s.includes('去换装')));
 fire(banner);assert.equal(r.page,'gear');assert.ok(labelText(r.modal).some(s=>s.includes('双层防震')));
 action(r.modal,'主题装备');fire(all(r.modal).find(n=>n.name==='ThemeSelect:ocean'));
 assert.ok(labelText(r.modal).some(s=>s.includes('海盐防水')&&s.includes('当前订单适配')));
 action(r.modal,'穿戴主题');await flush();action(r.modal,'返回接单');assert.equal(r.page,'dispatch');await r.acceptOrder();
 assert.equal(r.run.equipmentTheme,'ocean');assert.equal(r.run.profile.wet,true);assert.equal(r.run.profile.themeActive,true);
 r.onDestroy();
});

test('late art loads populate only live event cards, retry cleanly and cache frames',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{resources,Sprite}=await import('cc');
 const r=new RiderEntry();r.onLoad();await flush();
 const orig=resources.load,jobs=[];
 resources.load=(path,type,cb)=>path==='events/PlotTraffic/texture'?jobs.push(cb):orig(path,type,cb);
 try{
  function mount(){
   r.shade();r.eventStage({id:'TRAFFIC_turn'},77,302,586);
   return all(r.modal).find(n=>n.name==='TrafficIncidentIllustration').getComponent(Sprite);
  }
  mount();jobs.shift()(Error('unavailable'));
  const stale=mount(),live=mount();assert.equal(jobs.length,1);
  const t={width:1446,height:840};jobs.shift()(null,t);
  assert.ok(!stale.spriteFrame);assert.equal(live.spriteFrame.texture,t);
  const rect=live.spriteFrame.rect;assert.equal(rect.x,965);assert.equal(rect.y,1);assert.equal(rect.width,480);
  const again=mount();assert.equal(again.spriteFrame,live.spriteFrame);assert.equal(jobs.length,0);
 }finally{resources.load=orig;r.onDestroy()}
});
