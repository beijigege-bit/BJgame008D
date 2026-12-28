import {test} from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(spec,ctx,next){if(ctx.parentURL?.includes('/assets/scripts/')&&/^\.\/\w+$/.test(spec))return next(spec+'.ts',ctx);return next(spec,ctx)}});
const {default:C}=await import('../assets/scripts/RiderCore.ts');
const {RideRun}=await import('../assets/scripts/RideRun.ts');
const {beginOrderAd,completeOrderAd,cancelOrderAd,companyFineOffer,settlementAdOffer,RESCUE_SECONDS}=await import('../assets/scripts/RiderOrderAds.ts');
const {Ledger}=await import('../server/ledger.mjs');
const now=Date.UTC(2026,11,28,9);
function accepted(mode='normal'){
 const s=C.empty();if(mode==='pair'){s.xp=175;s.nextOrder=s.dispatch.cursor=3}
 const p=C.pick(s,now);assert.ok(C.accept(s,p.assignmentId,now,mode).ok);return {s,p:C.pick(s,now)};
}
function earn(s,kind,id,ticket='ok',rescueType){assert.ok(beginOrderAd(s,kind,id,ticket,now,rescueType).ok);const r=completeOrderAd(s,ticket,now);assert.ok(r.ok);return r}
const road=(id,loss)=>({id,kind:'driver',text:'test',seconds:2,loss,violation:true,cash:-5,safeChoice:false});
test('protected film is assignment-scoped and only halves first real damage, preserving time/violations/payout; pair checkpoint prevents second use',()=>{
 const {s,p}=accepted('pair');earn(s,'spill-film',p.assignmentId,'film-1');
 assert.ok(completeOrderAd(s,'film-1',now).duplicate);
 assert.equal(beginOrderAd(s,'spill-film',p.assignmentId,'film-2',now).ok,false);
 const run=new RideRun(C.pick(s,now),s.xp);assert.ok(run.filmAvailable);const time=run.time;
 run.applyRoadOutcome(road('r0',0));assert.ok(run.filmAvailable);assert.equal(run.quality,100);
 run.applyRoadOutcome(road('r1',20));assert.equal(run.quality,90);assert.ok(run.spillFilmUsed);assert.equal(run.violations,2);assert.equal(run.time,time-4);assert.equal(run.roadEvents[1].loss,20);
 run.applyRoadOutcome(road('r2',20));assert.equal(run.quality,70);assert.equal(run.time,time-6);assert.equal(run.violations,3);
 const handoff=C.confirmHandoff(s,p.assignmentId,{...run.result(false),eventId:p.event.id,distance:p.firstStop,rideSeconds:C.routePlan(p.order,p.index,C.gearFor(s.xp)).timing.fast},now);
 assert.ok(handoff.ok);assert.equal(handoff.checkpoint.spillFilmUsed,true);
 const restored=new RideRun(C.pick(C.restore(JSON.stringify(s)),now),s.xp);assert.equal(restored.filmAvailable,false);assert.equal(restored.spillFilmUsed,true);
 const quality=restored.quality;restored.applyRoadOutcome(road('r3',20));assert.equal(restored.quality,quality-20);
});
test('failure rescue can restore only actual failure and preserve original clock, late charges and traffic violations; no repeat or unearned extension',()=>{
 const {s,p}=accepted(),run=new RideRun(p,0);
 assert.equal(run.rescueAvailable,'');assert.equal(run.applyAdRescue('time'),false);
 run.quality=0;run.time=-run.timing.grace;run.rideSeconds=run.timing.deadline+run.timing.grace;run.finished=true;run.violations=1;run.rideViolations.motorLane=1;
 assert.equal(run.rescueAvailable,'both');const late=run.overtime;
 earn(s,'rescue',p.assignmentId,'resc-1','both');
 assert.ok(run.applyAdRescue('both'));assert.equal(run.quality,65);assert.equal(run.time,-run.timing.grace+RESCUE_SECONDS);assert.equal(run.overtime,late);assert.equal(run.violations,1);assert.ok(!run.expired);assert.equal(run.rescueAvailable,'');assert.equal(run.applyAdRescue('both'),false);
 assert.equal(beginOrderAd(s,'rescue',p.assignmentId,'resc-2',now,'both').ok,false);
 run.distance=p.order.distance;run.rideSeconds+=2;run.time-=2;
 const r=C.settle(s,{...run.result(true),eventId:p.event.id},now);
 assert.ok(r.complete);assert.equal(r.adRescue,'both');assert.ok(r.lateSeconds>=late);assert.equal(r.violations,1);assert.ok(r.latePenalty>0);
 const fake=accepted();const t=C.routePlan(fake.p.order,fake.p.index,0).timing;
 const bad=C.settle(fake.s,{id:fake.p.assignmentId,assignmentId:fake.p.assignmentId,orderId:fake.p.order.id,quality:65,complete:true,distance:fake.p.order.distance,violations:0,rescueApplied:true,timingVersion:5,rideSeconds:t.deadline+t.grace+2},now);
 assert.equal(bad.complete,false);assert.equal(bad.adRescue,undefined);
});
test('company only covers eligible delivery and simulated checkpoint fines, max 8; settlement extra uses canonical base only, no order count or other reward multiplication',()=>{
 const unsafe={penalty:99,deductions:[{id:'violation:motorLane',amount:30},{id:'damage',amount:10},{id:'cash:event',amount:55}]};assert.equal(companyFineOffer(unsafe),0);
 assert.equal(companyFineOffer({penalty:12,deductions:[{id:'late',amount:9},{id:'incomplete',amount:3}]}),8);
 assert.equal(companyFineOffer({penalty:17,deductions:[{id:'cash:motor-police-0:checked',amount:12},{id:'violation:motorLane',amount:5}]}),8);
 const l=new Ledger(':memory:',()=>now,{orderAdsEnabled:true}),a=l.create(),other=l.create();let n=0;
 const op=(action,payload,id)=>l.dispatch(a.token,{opId:id||'order-ad-op-'+(++n),action,...payload});
 const p=C.pick(a.state,now);assert.ok(op('accept',{assignmentId:p.assignmentId}).result.ok);
 let permit=op('order-ad-begin',{kind:'spill-film',targetId:p.assignmentId}).result;
 assert.ok(permit.ok);assert.equal(l.dispatch(other.token,{opId:'cross-account-test',action:'order-ad-complete',ticket:permit.ticket}).result.ok,false);
 assert.ok(op('order-ad-cancel',{ticket:permit.ticket}).result.ok);assert.equal(op('order-ad-complete',{ticket:permit.ticket}).result.ok,false);
 const timing=C.routePlan(p.order,p.index,0).timing,payload={id:p.assignmentId,orderId:p.order.id,assignmentId:p.assignmentId,quality:100,complete:true,good:true,violations:0,distance:p.order.distance,timingVersion:5,rideSeconds:timing.deadline+4};
 const initial=l.settle(a.token,payload).result,base=settlementAdOffer(initial),fine=companyFineOffer(initial);
 assert.ok(fine>0&&base.fare>0&&base.xp>0);
 permit=op('order-ad-begin',{kind:'company-fine',targetId:initial.id}).result;
 const redeemed=op('order-ad-complete',{ticket:permit.ticket,amount:999}).result;assert.equal(redeemed.amount,fine);
 assert.ok(op('order-ad-complete',{ticket:permit.ticket},'repeat-fine-claim').result.duplicate);
 let saved=l.settle(a.token,payload);assert.ok(saved.duplicate);assert.equal(saved.result.income,initial.income+fine);assert.equal(saved.result.penalty,initial.penalty);assert.deepEqual(saved.result.deductions,initial.deductions);
 assert.equal(op('order-ad-begin',{kind:'company-fine',targetId:initial.id}).result.ok,false);
 const xp=l.snapshot(a.token).state.xp;
 permit=op('order-ad-begin',{kind:'settlement-bonus',targetId:initial.id}).result;
 const bonus=op('order-ad-complete',{ticket:permit.ticket,fare:999,xp:999}).result;assert.deepEqual([bonus.amount,bonus.xp],[base.fare,base.xp]);
 assert.ok(op('order-ad-complete',{ticket:permit.ticket}).result.duplicate);
 saved=l.settle(a.token,payload);assert.equal(saved.result.gross,initial.gross+base.fare);assert.equal(saved.result.income,initial.income+fine+base.fare);assert.equal(saved.result.xp,initial.xp+base.xp);
 const snap=l.snapshot(a.token);assert.equal(snap.state.xp,xp+base.xp);assert.equal(snap.today.orders,1);assert.equal(snap.today.penalty,initial.penalty);assert.equal(snap.today.income,saved.result.income);assert.equal(snap.today.exp,saved.result.xp);
 assert.equal(op('order-ad-begin',{kind:'settlement-bonus',targetId:initial.id}).result.ok,false);l.close();
 const disabled=new Ledger(':memory:',()=>now),d=disabled.create();assert.equal(disabled.snapshot(d.token).orderAdsEnabled,false);assert.equal(disabled.dispatch(d.token,{opId:'disabled-fine',action:'order-ad-begin',kind:'company-fine',targetId:'id'}).result.ok,false);disabled.close();
});
test('paid rescue entitlement survives ordinary attempt restart, need not replay ad, and pair checkpoint preserves actual applied kind',()=>{
 const {s,p}=accepted('pair');earn(s,'rescue',p.assignmentId,'paid-both','both');
 const restored=C.restore(JSON.stringify(s)),run=new RideRun(C.pick(restored,now),s.xp);
 run.quality=0;run.finished=true;assert.equal(run.rescueAvailable,'quality');assert.ok(run.applyAdRescue('both'));assert.equal(run.rescueExtra,0);assert.equal(run.rescueKind,'quality');assert.equal(run.quality,65);
 const hand=C.confirmHandoff(restored,p.assignmentId,{...run.result(false),eventId:p.event.id,distance:p.firstStop,rideSeconds:C.routePlan(p.order,p.index,C.gearFor(s.xp)).timing.fast},now);
 assert.ok(hand.ok);assert.equal(hand.checkpoint.rescueKind,'quality');
 const resumed=new RideRun(C.pick(C.restore(JSON.stringify(restored)),now),s.xp);
 resumed.quality=0;assert.equal(resumed.rescueAvailable,'');assert.equal(resumed.applyAdRescue('both'),false);
});

test('combined storm and daily settlement bonuses are not duplicated by company credit or optional base reward',()=>{
 const s=C.empty(),day=C.dayKey(now);s.nextOrder=s.dispatch.cursor=3;
 for(let i=0;i<4;i++)s.ledger.push({id:'old-good-'+i,day,at:now,complete:true,quality:100,good:true,violations:0,distance:400,gross:15,income:15,penalty:0,xp:10});
 const offer=C.pick(s,now);assert.ok(C.accept(s,offer.assignmentId,now).ok);const p=C.pick(s,now),timing=C.timingFor(p.order,p.index,0);
 const rec=C.settle(s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,quality:95,complete:true,good:true,violations:0,distance:p.order.distance,timingVersion:5,rideSeconds:timing.deadline+4},now);
 assert.equal(rec.weather,'storm');assert.equal(rec.weatherBonus,6);assert.equal(rec.dailyRewardBonus,8);assert.equal(C.stats(s,day).orders,5);
 const before={income:rec.income,gross:rec.gross,penalty:rec.penalty,xp:rec.xp},base=settlementAdOffer(rec),credit=companyFineOffer(rec);
 assert.ok(credit>0&&base.fare>0);
 earn(s,'company-fine',rec.id,'weather-fine');earn(s,'settlement-bonus',rec.id,'weather-extra');
 assert.equal(rec.gross,before.gross+base.fare);assert.equal(rec.penalty,before.penalty);assert.equal(rec.income,before.income+credit+base.fare);
 assert.equal(rec.income,rec.gross-rec.penalty+rec.companyFineCredit);assert.equal(rec.xp,before.xp+base.xp);
 assert.equal(rec.dailyRewardBonus,8);assert.equal(rec.weatherBonus,6);
 assert.equal(C.stats(s,day).orders,5);assert.equal(C.stats(s,day).dailyRewardBonus,8);assert.equal(C.stats(s,day).weatherBonus,6);
});
test('combined pair handoff preserves modal cadence with a consumed ad film and paid rescue, plus canonical weather on resume',()=>{
 const {s,p}=accepted('pair');earn(s,'spill-film',p.assignmentId,'pair-film');earn(s,'rescue',p.assignmentId,'pair-rescue','quality');
 const run=new RideRun(C.pick(s,now),s.xp);run.applyRoadOutcome(road('pair-hazard',20));assert.ok(run.spillFilmUsed);
 run.quality=0;assert.ok(run.applyAdRescue('quality'));run.liveSeconds=32;run.lastUnexpectedAt=29;run.distance=p.firstStop;
 run.rideSeconds=C.timingFor(p.order,p.index,C.gearFor(s.xp)).fast;
 const hand=C.confirmHandoff(s,p.assignmentId,{...run.result(false),eventId:p.event.id},now);assert.ok(hand.ok);
 const restored=new RideRun(C.pick(C.restore(JSON.stringify(s)),now),s.xp);
 assert.equal(restored.liveSeconds,32);assert.equal(restored.lastUnexpectedAt,29);assert.equal(restored.canShowUnexpected,false);assert.equal(restored.spillFilmUsed,true);assert.equal(restored.rescueApplied,true);assert.equal(restored.quality,65);
});

test('company can partially reimburse the simulated checkpoint charge while actual police record, lower rating and XP penalty remain',()=>{
 const {s,p}=accepted();const t=C.timingFor(p.order,p.index,0);
 const r=C.settle(s,{id:p.assignmentId,assignmentId:p.assignmentId,orderId:p.order.id,quality:100,complete:true,distance:p.order.distance,violations:2,rideViolations:{motorLane:1},timingVersion:5,rideSeconds:t.deadline-1,roadEvents:[{id:'motor-police-0:checked',kind:'police',plotTitle:'交警请你靠边',text:'模拟临检',visual:'',cash:-12,violation:true,loss:0,seconds:6,safeChoice:false}]},now);
 const initial={income:r.income,penalty:r.penalty,deductions:JSON.stringify(r.deductions),rating:r.rating,xp:r.xp};
 assert.equal(companyFineOffer(r),8);assert.ok(r.penalty>=17&&r.rating<5);assert.equal(settlementAdOffer(r),undefined);
 assert.equal(earn(s,'company-fine',r.id,'checkpoint-credit').amount,8);
 assert.equal(r.income,initial.income+8);assert.equal(r.penalty,initial.penalty);assert.equal(JSON.stringify(r.deductions),initial.deductions);assert.equal(r.rating,initial.rating);assert.equal(r.xp,initial.xp);assert.equal(r.violations,2);assert.equal(companyFineOffer(r),0);
});
