import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gateIncidents,elderIncident,incidentResult} from '../assets/scripts/RoadIncidents.ts';

test('six entrance-only scenarios are distinct from the independent pedestrian incident',()=>{
    assert.equal(gateIncidents.length,6);
    assert.equal(new Set(gateIncidents.map(e=>e.kind)).size,6);
    assert(gateIncidents.some(e=>e.kind==='guard'));
    assert(!gateIncidents.some(e=>['ball','elder','tipsy'].includes(e.kind)));
    assert.equal(elderIncident.kind,'elder');
    assert.equal(elderIncident.choices.length,3);
    const [giveWay,signal,unsafe]=elderIncident.choices;
    for(const c of [giveWay,signal]){
        assert(c.seconds>=3&&c.seconds<=6);
        assert.equal(c.loss,0);
        assert.equal(c.violation,false);
    }
    assert(unsafe.seconds>Math.max(giveWay.seconds,signal.seconds));
    assert(unsafe.loss>0);
    assert(unsafe.violation);
    for(const e of gateIncidents)for(const c of e.choices){
        assert(c.seconds>=2&&c.seconds<=5);
        assert.equal(c.loss,0);
        assert.equal(c.violation,false);
    }
});

test('210 authored outcome texts are unique across all 15 choices, with tier expansion and deterministic IDs',()=>{
    const all=[...gateIncidents,elderIncident];
    const messages=all.flatMap(e=>e.choices.flatMap(c=>c.results));
    assert.equal(messages.length,210);
    assert.equal(new Set(messages).size,210);
    assert(messages.every(s=>s.length>=16));
    for(const e of all) for(const [index,option] of e.choices.entries()){
        assert.equal(option.results.length,14);
        for(let tier=0;tier<4;tier++){
            const encountered=new Set();
            for(let s=0;s<500;s++){
                const seed='test-seed-'+s;
                const r=incidentResult(e,index,tier,seed);
                assert(r);
                assert.deepEqual(r,incidentResult(e,index,tier,seed));
                assert.equal(r.seconds,option.seconds);
                assert.equal(r.loss,option.loss);
                assert.equal(r.violation,option.violation);
                const n=Number(r.id.split('-').at(-1));
                assert(n>=1&&n<=11+tier);
                assert.equal(r.text,option.results[n-1]);
                encountered.add(r.id);
            }
            assert.equal(encountered.size,11+tier);
        }
    }
    assert.equal(incidentResult(elderIncident,-1,0,'seed'),undefined);
    assert.equal(incidentResult(elderIncident,3,0,'seed'),undefined);
});
