import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks,stripTypeScriptTypes} from 'node:module';import {readFileSync} from 'node:fs';
// Component smoke test with a tiny Cocos API test double. Not a renderer or actual Creator build.
const fake=`
export const _decorator={ccclass:()=>v=>v};
export class Node{static EventType={TOUCH_START:'down',TOUCH_END:'up',TOUCH_MOVE:'move',TOUCH_CANCEL:'cancel'};constructor(name){this.name=name;this.children=[];this.isValid=true;this.active=true;this.listeners={};this.components=[];this.position={x:0,y:0,z:0};this.scale={x:1,y:1,z:1};this.eulerAngles={x:0,y:0,z:0}}addChild(n){this.children.push(n);n.parent=this}addComponent(C){const a=new C();a.node=this;this.components.push(a);return a}getComponent(C){return this.components.find(x=>x instanceof C)}destroyAllChildren(){for(const n of this.children)n.destroy();this.children=[]}destroy(){this.isValid=false;for(const n of this.children)n.destroy()}setPosition(x,y,z){this.position=typeof x==='object'?x:{x,y,z}}setScale(x,y,z){this.scale=typeof x==='object'?x:{x,y,z}}setRotationFromEuler(x,y,z){this.eulerAngles=typeof x==='object'?x:{x,y,z}}lookAt(){}on(e,f,c){(this.listeners[e]||=[]).push([f,c])}}
export class Component{node=new Node('entry');scheduleOnce(f){f()}}
export class Color{constructor(){}fromHEX(){return this}}
export class Vec3{constructor(){}set(){}}
export class Camera{static ClearFlag={SOLID_COLOR:7,DEPTH_ONLY:2};static ProjectionType={ORTHO:0}}
export class EffectAsset{};export class Canvas{};export class DirectionalLight{};export class Material{initialize(){}setProperty(){}destroy(){}};export class Mesh{destroy(){}};export class MeshRenderer{setMaterial(){}}
export const primitives={sphere:()=>({}),cylinder:()=>({}),cone:()=>({}),box:()=>({})};export const utils={createMesh:()=>new Mesh()};
export const Layers={Enum:{UI_2D:1,DEFAULT:2}};
export class Graphics{moveTo(){}lineTo(){}close(){}fill(){}stroke(){}roundRect(){}rect(){}circle(){}clear(){}}
export class Label{static HorizontalAlign={LEFT:0,CENTER:1,RIGHT:2};static VerticalAlign={CENTER:1};static Overflow={SHRINK:2}}
export class UITransform{setContentSize(width,height){this.width=width;this.height=height}}
export class Sprite{static SizeMode={CUSTOM:0}};export class SpriteFrame{destroy(){}};export class Texture2D{};export class RenderTexture{reset(){}destroy(){}};
export const resources={load:(path,type,cb)=>cb(null,new Texture2D())};
export class EventTouch{};export class EventKeyboard{};export class Game{static EVENT_HIDE='hide';static EVENT_SHOW='show'};
export const game={on(){},off(){}};export const input={on(){},off(){}};export const Input={EventType:{}};export const KeyCode={};
export const screen={windowSize:{width:740,height:1334}};export const view={setDesignResolutionSize(){},on(){},off(){}};export const ResolutionPolicy={SHOW_ALL:0};
const storage=new Map();export const sys={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
`;
registerHooks({resolve(spec,ctx,next){if(spec==='cc')return {url:'mock:cc',shortCircuit:true};if(ctx.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(spec))return next(spec+'.ts',ctx);return next(spec,ctx)},load(url,ctx,next){if(url==='mock:cc')return {format:'module',source:fake,shortCircuit:true};if(url.includes('/assets/scripts/')&&url.endsWith('.ts'))return {format:'module',source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8').replace(/^ *@(?:ccclass|_decorator.property).*$/gm,''),{mode:'strip'}),shortCircuit:true};return next(url,ctx)}})
test('native component enters lobby, accepts one system order, displays event, settles and returns without reroll',async()=>{const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');const r=new RiderEntry();r.onLoad();await new Promise(resolve=>setImmediate(resolve));assert.equal(r.page,'lobby');const first=r.service.pick();assert.equal(first.order.id,'O01');await r.acceptOrder();assert.equal(r.page,'run');assert.equal(r.service.pick().accepted,true);assert.equal(r.run.assignmentId,first.assignmentId);r.pause();assert.equal(r.page,'pause');r.showRun();
 let count=0;while(r.page==='run'&&count++<1500)r.update(.1);assert.equal(r.page,'event');r.resolve(true);assert.equal(r.page,'reveal');r.showRun();while(r.page==='run'&&count++<2200){r.run.held=true;r.update(.1)}await new Promise(resolve=>setImmediate(resolve));assert.equal(r.page,'settle');assert.equal(r.s.ledger.length,1);assert.equal(r.s.ledger[0].eventId,'E01');assert.ok(r.s.ledger[0].complete);r.lobby();assert.notEqual(r.service.pick().assignmentId,first.assignmentId);r.onDestroy()})

const all=(p)=>p?[p,...p.children.flatMap(all)]:[];
const labels=n=>n.components.filter(c=>typeof c.string==='string');
const labelText=p=>all(p).flatMap(labels).map(c=>c.string);
const button=(p,t)=>all(p).find(n=>n.name==='ClayAction'&&n.children.some(c=>labels(c).some(l=>l.string===t)));
function fire(b,kind='up'){assert.ok(b,'target button exists');for(const [fn,ctx] of b.listeners[kind]||[])fn.call(ctx,{propagationStopped:false,getID:()=>0,getUILocation:()=>({x:0,y:0})});}
function action(p,t){const b=button(p,t);assert.ok(b?.listeners.up?.length,'active button '+t);fire(b);}
const flush=()=>new Promise(r=>setImmediate(r));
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
 r.dispatch();checkButtons(r.modal);assert.ok(button(r.modal,'接单出发'));assert.ok(!button(r.modal,'拒接 0'));
 action(r.modal,'×');assert.equal(r.page,'lobby');
 r.settings();checkButtons(r.modal);assert.ok(button(r.modal,'短途'));assert.equal(button(r.modal,'短途').listeners.up,undefined);action(r.modal,'完成设置');
 r.s.xp=400;r.settings();checkButtons(r.modal);action(r.modal,'短途');await flush();
 assert.equal(C.dispatchState(r.s).settings.distance,'near');assert.equal(r.page,'settings');action(r.modal,'完成设置');
 r.dispatch();checkButtons(r.modal);assert.ok(button(r.modal,'拒接 3'));action(r.modal,'×');
 r.gear();checkButtons(r.modal);assert.ok(all(r.modal).some(n=>n.name==='Studio'));action(r.modal,'×');
 r.history();checkButtons(r.modal);assert.ok(labelText(r.modal).includes('暂无记录'));assert.equal(button(r.modal,'上一页').listeners.up,undefined);action(r.modal,'全部记录');checkButtons(r.modal);action(r.modal,'返回大厅');
 r.career();checkButtons(r.modal);action(r.modal,'×');assert.equal(r.page,'lobby');r.onDestroy();
});
test('all event pages use live 3D prop studio; choice, timing, hold and receipt buttons remain operable',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();await r.acceptOrder();
 r.pause(true);checkButtons(r.modal);action(r.modal,'继续配送');assert.equal(r.page,'run');
 for(const event of C.events){
  r.run.event=event;r.run.eventStarted=true;r.run.eventDone=false;
  r.event();checkButtons(r.modal);assert.ok(all(r.modal).some(n=>n.name==='EventStudio'));assert.ok(!all(r.modal).some(n=>n.name==='EventIllustration'));
  if(event.kind==='choice')action(r.modal,event.options[event.correct]);
  else if(event.kind==='timing'){r.mini.value=.5;action(r.modal,'安全确认')}
  else{
   const hold=button(r.modal,'长按校正 · 松手回弹');fire(hold,'down');assert.equal(r.mini.held,true);fire(hold,'cancel');assert.equal(r.mini.held,false);r.resolve(true);
  }
  assert.equal(r.page,'reveal');checkButtons(r.modal);assert.ok(all(r.modal).some(n=>n.name==='EventStudio'));action(r.modal,'继续配送');assert.equal(r.page,'run');
 }
 const out={food:'小笼包',place:'阳光小区',income:14,gross:18,penalty:4,xp:24,quality:91,complete:true,tag:'安全配送',eventTitle:'手搓导航'};
 r.receipt(out,false);checkButtons(r.modal);assert.ok(r.shareButton);assert.equal(r.shareLabel.string,r.shareShadow.string);assert.ok(button(r.modal,'再跑一单'));
 r.refreshRecording({roundId:r.attempt,state:'ready',videoPath:'local',duration:7});assert.equal(r.shareLabel.string,'发布本单视频');assert.equal(r.shareLabel.string,r.shareShadow.string);
 action(r.modal,'再跑一单');assert.equal(r.page,'lobby');r.onDestroy();
});
test('lobby street is animated rather than baked; event previews release mesh resources; paused distance remains stable',async()=>{
 const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts'),{default:C}=await import('../assets/scripts/RiderCore.ts'),r=new RiderEntry();r.onLoad();await flush();r.service.state=C.empty();r.lobby();
 const world=r.world,cars=world.city.filter(x=>x.spec.kind==='compact'),car=cars.find(x=>x.node.active);assert.ok(car);
 const pos={...car.node.position},wheel={...car.wheels[0].eulerAngles};r.update(.08);assert.notDeepEqual(car.node.position,pos);assert.notDeepEqual(car.wheels[0].eulerAngles,wheel);
 assert.equal(world.rider.eulerAngles.y,34);assert.equal(world.head.eulerAngles.z,0);
 await r.acceptOrder();r.pause(true);const distance=r.run.distance,ambient=world.elapsed;r.update(.1);assert.ok(world.elapsed>ambient);assert.equal(r.run.distance,distance);r.showRun();
 r.run.event=C.events[0];r.run.eventStarted=true;r.event();assert.ok(world.eventMotion.length>0);
 const actor=world.eventMotion[0],node=actor.node,rotation={...node.eulerAngles},position={...node.position};r.update(.1);assert.ok(JSON.stringify(rotation)!==JSON.stringify(node.eulerAngles)||JSON.stringify(position)!==JSON.stringify(node.position));
 r.resolve(true);const eventKeys=[...world.eventMeshes];r.showRun();assert.equal(world.eventMotion.length,0);assert.ok(eventKeys.every(k=>!world.meshes.has(k)));r.onDestroy();
});
