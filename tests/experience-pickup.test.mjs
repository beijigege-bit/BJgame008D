import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(c.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(s))return n(s+'.ts',c);return n(s,c)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {experienceStar}=await import('../assets/scripts/Street.ts');
const {Ledger}=await import('../server/ledger.mjs');

test('all 27 redesigned routes have more safe collectible ribbons with persistent IDs',()=>{
 for(const order of C.orders)for(let idx=3;idx<30;idx++)for(let level=0;level<4;level++){
  const p=C.routePlan(order,idx,level);
  assert.ok(p.pickups.length>=30&&p.pickups.length<=40);assert.equal(new Set(p.pickups.map(x=>x.id)).size,p.pickups.length);
  for(const x of p.pickups){
   assert.ok(x.lane>=0&&x.lane<3&&x.at>0&&x.at<p.pilot.parkingAt);
   assert.ok(Math.abs(x.at-p.pilot.eventAt)*p.pilot.worldScale>=20);
   assert.ok(p.obstacles.every(o=>o.lane!==x.lane||Math.abs(x.at-o.at)*p.pilot.worldScale>=4));
  }
  for(let g=0;g<p.pickups.length/5;g++){const row=p.pickups.slice(g*5,g*5+5);assert.ok(row.every(v=>v.lane===row[0].lane));assert.ok((row[4].at-row[0].at)*p.pilot.worldScale >=(g<4?12:8.99));assert.deepEqual(row.map(v=>v.id.split('-').at(-1)),['0','3','1','4','2']);assert.ok(row.every((v,i)=>!i||(v.at-row[i-1].at)*p.pilot.worldScale>=2.15-1e-8));}
 }
 assert.ok(C.routePlan(C.orders[0],0,0).pickups.slice(0,5).every(p=>p.lane===1));
});
test('experience star is a valid non-circular 3D mesh with embossed arrow and mint colors',()=>{
 const m=experienceStar(),n=m.positions.length/3;
 assert.ok(n>100&&n<2000);assert.equal(m.normals.length,n*3);assert.equal(m.colors.length,n*4);
 assert.ok([...m.positions,...m.normals,...m.colors].every(Number.isFinite));assert.ok(m.indices.every(i=>i>=0&&i<n&&Number.isInteger(i)));
 assert.ok(m.colors.some((v,i)=>i%4===1&&v>.7));
});
test('collect only on physical lane crossing; no duplicate or missed-star pickup; pause/restored attempts cannot farm XP',()=>{
 const s=C.empty(),p=C.pick(s);C.accept(s,p.assignmentId);const run=new RideRun(p,0),v=run.pickups[0];
 run.distance=v.at-.1;run.x=0;run.lane=1;
 run.tick(.02);assert.ok(v.passed&&v.collected);assert.equal(run.experience,1);assert.equal(run.pickedThisFrame.length,1);
 run.tick(.02);assert.equal(run.experience,1);assert.equal(run.pickedThisFrame.length,0);assert.equal(s.xp,0);
 const next=run.pickups[1];run.distance=next.at-.1;run.x=2.25;run.lane=1;run.tick(.02);
 assert.equal(next.passed,true);assert.equal(next.collected,false,'target lane cannot collect until physical lane reaches star');
 const restarted=new RideRun(p,0);assert.equal(restarted.experience,0);assert.equal(s.xp,0);
 assert.deepEqual(run.result(true).experienceIds,[v.id]);
});
test('settlement grants base XP plus valid unique pickup XP only on successful delivery, leaves all income data unchanged',()=>{
 const s=C.empty(),p=C.pick(s),plan=C.routePlan(p.order,p.index,0);C.accept(s,p.assignmentId);
 const base={id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,quality:100,complete:true,good:true,violations:0,distance:p.order.distance};
 const plain=C.restore(JSON.stringify(s));const normal=C.settle(plain,base);
 const r=C.settle(s,{...base,experienceIds:[plan.pickups[0].id,plan.pickups[0].id,plan.pickups[1].id,'fake',{},99]});
 assert.equal(r.xpPickup,2);assert.equal(r.xpBase,normal.xp);assert.equal(r.xp,normal.xp+2);assert.equal(r.income,normal.income);assert.equal(r.gross,normal.gross);assert.equal(r.penalty,normal.penalty);
 assert.equal(C.settle(s,{...base,experienceIds:plan.pickups.map(p=>p.id)}).xp,r.xp);assert.equal(s.xp,r.xp);
 const fail=C.empty(),q=C.pick(fail);C.accept(fail,q.assignmentId);
 const f=C.settle(fail,{...base,id:q.assignmentId,assignmentId:q.assignmentId,orderId:q.order.id,complete:false,experienceIds:plan.pickups.map(p=>p.id)});
 assert.equal(f.xp,0);assert.equal(f.xpPickup,0);
 const restored=C.restore(JSON.stringify(s));assert.equal(C.stats(restored).exp,r.xp);assert.equal(restored.ledger[0].xpPickup,2);
});
test('SQLite settlement checks the same route, caps XP, deduplicates receipts and preserves old clients',()=>{
 const ledger=new Ledger(':memory:'),a=ledger.create(),p=C.pick(a.state);ledger.dispatch(a.token,{opId:'accept-xp',action:'accept',assignmentId:p.assignmentId});
 const keys=C.routePlan(p.order,p.index,0).pickups.map(x=>x.id);
 const payload={id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,eventId:p.event.id,quality:100,complete:true,good:true,violations:0,distance:p.order.distance,experienceIds:[...keys,...keys,...Array(25).fill('fake')]};
 const r=ledger.settle(a.token,payload);assert.equal(r.result.xpPickup,keys.length);assert.equal(r.result.xp,r.result.xpBase+keys.length);const duplicate=ledger.settle(a.token,payload);assert.ok(duplicate.duplicate);assert.equal(duplicate.snapshot.state.xp,r.result.xp);
 const next=C.pick(ledger.snapshot(a.token).state);ledger.dispatch(a.token,{opId:'accept-legacy-xp',action:'accept',assignmentId:next.assignmentId});const legacy=ledger.settle(a.token,{...payload,id:next.assignmentId,assignmentId:next.assignmentId,orderId:next.order.id,eventId:next.event.id,distance:next.order.distance,experienceIds:undefined});assert.equal(legacy.result.xpPickup,0);
 ledger.close();
});
