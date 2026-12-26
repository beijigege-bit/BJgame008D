import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks,stripTypeScriptTypes} from 'node:module';import {readFileSync} from 'node:fs';
// Component smoke test with a tiny Cocos API test double. Not a renderer or actual Creator build.
const fake=`
export const _decorator={ccclass:()=>v=>v};
export class Node{static EventType={TOUCH_START:'down',TOUCH_END:'up',TOUCH_MOVE:'move',TOUCH_CANCEL:'cancel'};constructor(name){this.name=name;this.children=[];this.isValid=true;this.listeners={};this.components=[]}addChild(n){this.children.push(n);n.parent=this}addComponent(C){const a=new C();a.node=this;this.components.push(a);return a}getComponent(C){return this.components.find(x=>x instanceof C)}destroyAllChildren(){for(const n of this.children)n.destroy();this.children=[]}destroy(){this.isValid=false}setPosition(){}setScale(){}setRotationFromEuler(){}lookAt(){}on(e,f,c){(this.listeners[e]||=[]).push([f,c])}}
export class Component{node=new Node('entry');scheduleOnce(f){f()}}
export class Color{constructor(){}fromHEX(){return this}}
export class Vec3{constructor(){}set(){}}
export class Camera{static ClearFlag={SOLID_COLOR:7,DEPTH_ONLY:2};static ProjectionType={ORTHO:0}}
export class EffectAsset{};export class Canvas{};export class DirectionalLight{};export class Material{initialize(){}setProperty(){}destroy(){}};export class Mesh{destroy(){}};export class MeshRenderer{setMaterial(){}}
export const primitives={sphere:()=>({}),cylinder:()=>({}),cone:()=>({}),box:()=>({})};export const utils={createMesh:()=>new Mesh()};
export const Layers={Enum:{UI_2D:1,DEFAULT:2}};
export class Graphics{moveTo(){}lineTo(){}close(){}fill(){}stroke(){}roundRect(){}rect(){}circle(){}clear(){}}
export class Label{static HorizontalAlign={LEFT:0,CENTER:1,RIGHT:2};static VerticalAlign={CENTER:1};static Overflow={SHRINK:2}}
export class UITransform{setContentSize(){}}
export class Sprite{static SizeMode={CUSTOM:0}};export class SpriteFrame{};export class Texture2D{};export class RenderTexture{reset(){}destroy(){}};
export const resources={load:(path,type,cb)=>cb(null,new Texture2D())};
export class EventTouch{};export class EventKeyboard{};export class Game{static EVENT_HIDE='hide';static EVENT_SHOW='show'};
export const game={on(){},off(){}};export const input={on(){},off(){}};export const Input={EventType:{}};export const KeyCode={};
export const screen={windowSize:{width:740,height:1334}};export const view={setDesignResolutionSize(){},on(){},off(){}};export const ResolutionPolicy={SHOW_ALL:0};
const storage=new Map();export const sys={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
`;
registerHooks({resolve(spec,ctx,next){if(spec==='cc')return {url:'mock:cc',shortCircuit:true};if(ctx.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(spec))return next(spec+'.ts',ctx);return next(spec,ctx)},load(url,ctx,next){if(url==='mock:cc')return {format:'module',source:fake,shortCircuit:true};if(url.includes('/assets/scripts/')&&url.endsWith('.ts'))return {format:'module',source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8').replace(/^ *@(?:ccclass|_decorator.property).*$/gm,''),{mode:'strip'}),shortCircuit:true};return next(url,ctx)}})
test('native component enters lobby, accepts one system order, displays event, settles and returns without reroll',async()=>{const {RiderEntry}=await import('../assets/scripts/RiderEntry.ts');const r=new RiderEntry();r.onLoad();await new Promise(resolve=>setImmediate(resolve));assert.equal(r.page,'lobby');const first=r.service.pick();assert.equal(first.order.id,'O01');await r.acceptOrder();assert.equal(r.page,'run');assert.equal(r.service.pick().accepted,true);assert.equal(r.run.assignmentId,first.assignmentId);r.pause();assert.equal(r.page,'pause');r.showRun();
 let count=0;while(r.page==='run'&&count++<1500)r.update(.1);assert.equal(r.page,'event');r.resolve(true);assert.equal(r.page,'reveal');r.showRun();while(r.page==='run'&&count++<2200){r.run.held=true;r.update(.1)}await new Promise(resolve=>setImmediate(resolve));assert.equal(r.page,'settle');assert.equal(r.s.ledger.length,1);assert.equal(r.s.ledger[0].eventId,'E01');assert.ok(r.s.ledger[0].complete);r.lobby();assert.notEqual(r.service.pick().assignmentId,first.assignmentId);r.onDestroy()})
