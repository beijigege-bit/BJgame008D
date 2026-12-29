import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {readFileSync,readdirSync} from 'node:fs';
registerHooks({resolve(specifier,context,next){if(context.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(specifier))return next(specifier+'.ts',context);return next(specifier,context)}});
const {RideRun,EventMini}=await import('../assets/scripts/RideRun.ts');
const {default:C}=await import('../assets/scripts/RiderCore.ts');
test('native run stops for the event, resumes, and settles one persistent assignment',()=>{let s=C.empty(),p=C.pick(s);assert.ok(C.accept(s,p.assignmentId).ok);const r=new RideRun(p,0);let result;let dt=.05;
 for(let i=0;i<2000;i++){for(const o of r.obstacles)if(!o.hit&&o.at-r.distance<15&&o.at>=r.distance){r.lane=(o.lane+1)%3;break}r.held=true;if(r.order.distance-r.distance<65){r.lane=r.stopLane;r.held=false}result=r.tick(dt);if(result==='event'){assert.ok(r.resolve(true));assert.equal(r.resolve(true),false)}if(result==='complete'||result==='failed')break}
 assert.equal(result,'complete');let receipt=C.settle(s,r.result(true));assert.ok(receipt.complete);assert.equal(receipt.eventId,'E01');assert.equal(C.settle(s,r.result(true)).id,receipt.id);assert.equal(C.stats(s).orders,1);
});
test('native event mini-games respond to control and have finite outcomes',()=>{const t=new EventMini('timing');for(let i=0;i<50&&!t.timingOK();i++)t.step(.05);assert.ok(t.timingOK());const b=new EventMini('balance');let r;for(let i=0;i<250;i++){b.held=b.value>.5;r=b.step(.05);if(r!==null)break}assert.equal(r,true);let bad=new EventMini('balance');for(let i=0;i<250;i++){bad.held=true;r=bad.step(.05);if(r!==null)break}assert.equal(r,false)});
test('creator start scene binds the native RiderEntry UUID and legacy event images plus seven imported comic atlases',()=>{
 const root=new URL('../',import.meta.url);let scene=JSON.parse(readFileSync(new URL('assets/scenes/Rider.scene',root),'utf8'));let entry=JSON.parse(readFileSync(new URL('assets/scripts/RiderEntry.ts.meta',root),'utf8'));let uuid=entry.uuid.replaceAll('-',''),alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',compressed=uuid.slice(0,5);for(let i=5;i<32;i+=3){let n=parseInt(uuid.slice(i,i+3),16);compressed+=alphabet[n>>6]+alphabet[n&63]};assert.equal(scene[3].__type__,compressed);assert.equal(scene[0].scene.__id__,1);assert.equal(scene[2]._components[0].__id__,3);
 let p=JSON.parse(readFileSync(new URL('package.json',root),'utf8'));assert.equal(p.creator.version,'3.8.8');const dir=new URL('assets/resources/events/',root),images=readdirSync(dir).filter(f=>f.endsWith('.jpg'));assert.equal(images.length,22);assert.ok(['PlotSetupA.jpg','PlotSetupB.jpg','PlotReveal.jpg','PlotTraffic.jpg','PlotTrafficEnd.jpg','PlotGate.jpg','PlotRoadFlash.jpg'].every(f=>images.includes(f)));
 for(const f of images){let m=JSON.parse(readFileSync(new URL(f+'.meta',dir),'utf8'));assert.equal(m.userData.redirect,m.uuid+'@6c48a');assert.equal(m.subMetas['6c48a'].userData.imageUuidOrDatabaseUri,m.uuid)}
})

test('Creator splash configuration and first-scene branding dependencies refer to actual PNG/JPEG assets',()=>{
 const root=new URL('../',import.meta.url),builder=JSON.parse(readFileSync(new URL('settings/v2/packages/builder.json',root),'utf8'));
 const s=builder['splash-setting'];assert.equal(s.logo.type,'custom');assert.equal(s.background.type,'custom');assert.equal(s.totalTime,500);
 const load=uri=>readFileSync(new URL(uri.replace('project://',''),root));
 assert.deepEqual(load(s.logo.image),load('project://assets/resources/branding/loading_logo.png'));
 assert.equal(load(s.logo.image).subarray(1,4).toString(),'PNG');assert.equal(load(s.background.image)[0],255);
 const scene=JSON.parse(readFileSync(new URL('assets/scenes/Rider.scene',root),'utf8')),entry=scene[3];
 for(const [field,name] of [['loadingLogo','loading_logo.png'],['loadingBackground','loading_bg.jpg']]){
  const m=JSON.parse(load('project://assets/resources/branding/'+name+'.meta').toString());
  assert.equal(entry[field].__uuid__,m.uuid+'@6c48a');assert.equal(entry[field].__expectedType__,'cc.Texture2D');
 }
});
