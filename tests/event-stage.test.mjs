import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
registerHooks({
  resolve(spec,ctx,next) {
    if(spec==='./ClayMesh' && ctx.parentURL?.includes('/assets/scripts/')) return next(spec+'.ts',ctx);
    return next(spec,ctx);
  }
});
const {buildEventStage,EVENT_STAGE_IDS}=await import('../assets/scripts/EventStage.ts');
const C=(await import('../assets/scripts/RiderCore.ts')).default;
const geometrySignature=m=>createHash('sha1').update(JSON.stringify([m.positions,m.colors,m.indices])).digest('hex');
function verifyMesh(m){
    const n=m.positions.length/3;
    assert.ok(Number.isInteger(n)&&n>0&&n<65536);
    assert.equal(m.normals.length,n*3);assert.equal(m.colors.length,n*4);
    assert.ok(m.positions.every(Number.isFinite)&&m.normals.every(Number.isFinite)&&m.colors.every(Number.isFinite));
    assert.ok(m.indices.length>0&&m.indices.length%3===0);
    assert.ok(m.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));
    return n;
}
test('all 15 current encounter IDs have unique native stage geometry in both phases',()=>{
    assert.deepEqual(EVENT_STAGE_IDS,C.events.map(v=>v.id));
    const unique=new Set();
    for(const id of EVENT_STAGE_IDS){
        for(const reveal of [false,true]){
            const stage=buildEventStage(id,reveal);
            const sig=geometrySignature(stage.base)+stage.actors.map(a=>a.key+geometrySignature(a.mesh)+a.x+a.y+a.z+a.motion+a.amplitude).join('|');
            assert.ok(!unique.has(sig),id+' duplicate stage phase');unique.add(sig);
            assert.ok(stage.actors.length>=2 && stage.actors.length<=12);
            assert.equal(stage.actors.length,new Set(stage.actors.map(v=>v.key)).size);
        }
    }
    assert.equal(unique.size,30);
    assert.throws(()=>buildEventStage('E99',false));
});
test('encounters have finite, bounded indexed clay geometry and animated actors',()=>{
    for(const id of EVENT_STAGE_IDS)for(const reveal of [false,true]){
        const stage=buildEventStage(id,reveal);
        let total=verifyMesh(stage.base);
        for(const a of stage.actors){
            total+=verifyMesh(a.mesh);
            assert.ok(['spin','bob','sway','slide'].includes(a.motion));
            assert.ok([a.x,a.y,a.z,a.amplitude,a.speed,a.phase??0,a.yaw??0].every(Number.isFinite));
            assert.ok(a.amplitude>0&&a.speed>0);
            assert.ok(Math.abs(a.x)<2.3&&Math.abs(a.z)<1.8&&a.y<3.1);
            if(a.axis!==undefined)assert.ok(['x','y','z'].includes(a.axis));
        }
        assert.ok(total<28000,id+' vertex budget: '+total);
    }
});
test('models are registered as Cocos TypeScript asset and encounter interactions include moving mechanisms',()=>{
    const meta=JSON.parse(readFileSync(new URL('../assets/scripts/EventStage.ts.meta',import.meta.url),'utf8'));
    assert.equal(meta.importer,'typescript');assert.match(meta.uuid,/^[\da-f-]{36}$/);
    const elevator=buildEventStage('E02',false),opened=buildEventStage('E02',true);
    const doors=elevator.actors.filter(a=>a.key.startsWith('door'));
    assert.equal(doors.length,2);assert.notEqual(doors[0].phase,doors[1].phase);
    assert.ok(opened.actors.find(a=>a.key==='door1').x>doors[1].x);
    const gate=buildEventStage('E05',false).actors.find(a=>a.key==='barrier');
    assert.equal(gate.motion,'sway');assert.equal(gate.axis,'z');
    assert.equal(buildEventStage('E06',false).actors.find(a=>a.key==='goose').motion,'slide');
    assert.equal(buildEventStage('E15',true).actors.find(a=>a.key==='cake').motion,'spin');
});

test('box and duck collision previews have distinct animated, valid native geometry for opening and reveal',()=>{
 for(const id of ['COLLISION_BOX','COLLISION_DUCK']){
  const a=buildEventStage(id,false),b=buildEventStage(id,true);
  for(const stage of [a,b]){let n=verifyMesh(stage.base);for(const actor of stage.actors)n+=verifyMesh(actor.mesh);assert.ok(n<28000)}
  assert.ok(a.actors.some(v=>v.key===(id==='COLLISION_BOX'?'carton':'duck')));
  assert.notEqual(geometrySignature(a.base)+a.actors.map(v=>v.x+':'+v.z+':'+geometrySignature(v.mesh)).join(),geometrySignature(b.base)+b.actors.map(v=>v.x+':'+v.z+':'+geometrySignature(v.mesh)).join());
 }
});
