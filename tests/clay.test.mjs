import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';

registerHooks({
    resolve(spec, context, next) {
        if (spec === './ClayMesh' && context.parentURL?.includes('/assets/scripts/')) {
            return next(spec + '.ts', context);
        }
        return next(spec, context);
    }
});
const street = await import('../assets/scripts/Street.ts');
const courier = await import('../assets/scripts/Courier.ts');

function checkMesh(m) {
    const count = m.positions.length / 3;
    assert.ok(Number.isInteger(count) && count > 0 && count < 65536);
    assert.equal(m.normals.length, count * 3);
    assert.equal(m.colors.length, count * 4);
    assert.ok(m.positions.every(Number.isFinite));
    assert.ok(m.normals.every(Number.isFinite));
    assert.ok(m.colors.every(Number.isFinite));
    assert.ok(m.indices.length > 0 && m.indices.length % 3 === 0);
    assert.ok(m.indices.every(i => Number.isInteger(i) && i >= 0 && i < count));
}

test('scene carries a serialized reference to the clay effect', () => {
    const asset = name => JSON.parse(readFileSync(new URL('../assets/' + name, import.meta.url), 'utf8'));
    const ref = asset('scenes/Rider.scene')[3].clay;
    assert.equal(ref.__expectedType__, 'cc.EffectAsset');
    assert.equal(ref.__uuid__, asset('resources/ui/Clay.effect.meta').uuid);
});

test('four courier variants have complete indexed surfaces and grounded tyres', () => {
    for (let i = 0; i < 4; i++) checkMesh(courier.chassis(i));
    for (const variant of [false, true]) {
        for (const make of [courier.helmet, courier.sneaker, courier.leg]) checkMesh(make(variant));
        const wheel = courier.wheel(variant);
        checkMesh(wheel);
        const bottom = Math.min(...wheel.positions.filter((_, i) => i % 3 === 1));
        assert.ok(Math.abs(bottom + (variant ? .43 : .33)) < .001);
    }
    checkMesh(courier.glass());
    checkMesh(courier.jacket());
});

test('street meshes fit 16-bit indices and far blocks reduce triangle count', () => {
    for (let i = 0; i < street.BLOCKS; i++) {
        const near = street.block(i);
        const far = street.block(i, true);
        checkMesh(near.m);
        checkMesh(near.shade);
        checkMesh(far.m);
        assert.ok(far.m.indices.length < near.m.indices.length / 2);
    }
    for (const hazard of ['cone','water','goose','bump','box']) {
        const {m, shade} = street.obstacle(hazard);
        checkMesh(m);
        if (shade.indices.length) checkMesh(shade);
    }
    checkMesh(street.parking());
});

test('street boundaries match across detail switches and the loop, in world coordinates', () => {
    const {BLOCK, BLOCKS, route} = street;
    const span = BLOCK * BLOCKS;
    for (let i = 0; i < BLOCKS; i++) {
        const a = street.block(i, false).m.positions;
        const b = street.block((i + 1) % BLOCKS, true).m.positions;
        const edge = (i + .5) * BLOCK;
        const curve = route(edge);
        for (const x of [-9,-3.1125,-3.0175,-2.5,-2.38,2.38,2.5]) {
            const X = curve.x + x * curve.cos;
            const Z = -edge - x * curve.sin;
            for (const [positions, origin] of [[a, i*BLOCK], [b, (i+1)*BLOCK]]) {
                const found = positions.some((v,k) => k%3 === 0 && Math.abs(v-X)<1e-6 &&
                    Math.abs(positions[k+2]-origin-Z)<1e-6);
                assert.ok(found, 'mismatch at ' + edge + ' x=' + x);
            }
        }
    }
    for (let at = 0; at <= span*2; at += .25) {
        const center = route(at);
        assert.ok(Math.abs(center.x - route(at + span).x) < 1e-7);
        for (const lane of [-street.LANE, 0, street.LANE]) {
            const point = d => {
                const p=route(at+d);
                return [p.x+lane*p.cos,-d-lane*p.sin];
            };
            const front=point(.001), rear=point(-.001);
            const yaw=Math.atan2(rear[0]-front[0],rear[1]-front[1]);
            assert.ok(Math.abs(yaw-center.yaw)<1e-7);
        }
    }
});
