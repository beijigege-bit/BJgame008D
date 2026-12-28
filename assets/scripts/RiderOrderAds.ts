// Order-scoped ad placements. Native rewarded completion is checked in
// RiderService. Permits prevent repeat/cross-account claims; production
// SSV (ad provider's server verification) is not implemented by this dev API.
export type OrderAdKind='spill-film'|'company-fine'|'rescue'|'settlement-bonus';
export type RescueKind='quality'|'time'|'both';
export const COMPANY_FINE_CAP=8,RESCUE_SECONDS=15,RESCUE_QUALITY=65;
const TICKET_MS=60*60*1000;
const state=(s:any)=>{if(!s.orderAds||typeof s.orderAds!=='object')s.orderAds={ticket:null,claims:[]};if(!Array.isArray(s.orderAds.claims))s.orderAds.claims=[];return s.orderAds};
export function companyFineOffer(r:any) {
 if(!r||r.companyFineCredit||!Array.isArray(r.deductions))return 0;
 // Capped fictional company credit for delivery deductions and the canonical
 // checkpoint charge. The original violation/fine, rating, food damage, and
 // compensation are never erased; repeated/dangerous behavior still costs more.
 const sum=r.deductions.reduce((n:number,v:any)=>n+((v.id==='late'||v.id==='incomplete'||v.id==='cash:motor-police-0:checked')&&Number.isInteger(v.amount)&&v.amount>0?v.amount:0),0);
 return Math.min(COMPANY_FINE_CAP,Math.max(0,Math.round(Number(r.penalty)||0)),sum);
}
export function settlementAdOffer(r:any){
 const valid=r?.complete===true&&!r.adSettlementBonus&&r.violations===0
  &&Number.isInteger(r.adBonusBaseFare)&&r.adBonusBaseFare>0&&Number.isInteger(r.adBonusBaseXp)&&r.adBonusBaseXp>0;
 return valid?{fare:r.adBonusBaseFare as number,xp:r.adBonusBaseXp as number}:undefined;
}
const receipt=(s:any,id:string)=>(s.ledger||[]).find((v:any)=>v.id===id);
export function filmEntitled(s:any,id:string){return s.dispatch?.assigned?.id===id&&s.dispatch.assigned.spillFilm===true}
export function beginOrderAd(s:any,kind:OrderAdKind,targetId:string,ticketId:string,now=Date.now(),rescueType?:RescueKind){
 if(!['spill-film','company-fine','rescue','settlement-bonus'].includes(kind))return {ok:false,message:'无效广告用途'};
 if(typeof targetId!=='string'||!targetId||typeof ticketId!=='string'||!ticketId)return {ok:false,message:'奖励凭证失效'};
 const a=s.dispatch?.assigned,r=receipt(s,targetId);
 if(kind==='spill-film'&&(!a?.accepted||a.id!==targetId||a.spillFilm))return {ok:false,message:'当前订单不可再次领取防洒膜'};
 if(kind==='rescue'&&(!a?.accepted||a.id!==targetId||a.adRescue||!rescueType||!['quality','time','both'].includes(rescueType)))return {ok:false,message:'当前订单不可再次领取补救'};
 if(kind==='company-fine'&&(s.ledger.at(-1)?.id!==targetId||!companyFineOffer(r)))return {ok:false,message:'当前小票没有可报销扣款'};
 if(kind==='settlement-bonus'&&(s.ledger.at(-1)?.id!==targetId||!settlementAdOffer(r)))return {ok:false,message:'当前小票没有可领取加成'};
 const d=state(s),ticket=d.ticket;
 if(ticket&&ticket.expiresAt>=now){
  if(ticket.kind===kind&&ticket.targetId===targetId)return {ok:true,ticket:ticket.id};
  return {ok:false,message:'已有待处理的广告奖励'};
 }
 d.ticket={id:ticketId,kind,targetId,rescueType,expiresAt:now+TICKET_MS};
 return {ok:true,ticket:ticketId};
}
export function cancelOrderAd(s:any,ticketId:string){const d=state(s);if(d.ticket?.id===ticketId)d.ticket=null;return {ok:true};}
export function completeOrderAd(s:any,ticketId:string,now=Date.now()){
 if(typeof ticketId!=='string'||!ticketId)return {ok:false,message:'奖励凭证失效'};
 const d=state(s),old=d.claims.find((v:any)=>v.id===ticketId);
 if(old)return {ok:true,duplicate:true,kind:old.kind,targetId:old.targetId,amount:old.amount,xp:old.xp,rescueType:old.rescueType};
 const t=d.ticket;
 if(!t||t.id!==ticketId||t.expiresAt<now)return {ok:false,message:'奖励凭证失效'};
 const a=s.dispatch?.assigned,r=receipt(s,t.targetId);
 const bonus=t.kind==='settlement-bonus'?settlementAdOffer(r):undefined;
 const amount=t.kind==='company-fine'?companyFineOffer(r):bonus?.fare||0,xp=bonus?.xp||0;
 if((t.kind==='spill-film'||t.kind==='rescue')&&(!a?.accepted||a.id!==t.targetId||t.kind==='spill-film'&&a.spillFilm||t.kind==='rescue'&&a.adRescue)||t.kind==='company-fine'&&!amount||t.kind==='settlement-bonus'&&!bonus){
  d.ticket=null;return {ok:false,message:'奖励对应订单已结束或已领取'};
 }
 if(t.kind==='spill-film')a.spillFilm=true;
 else if(t.kind==='rescue')a.adRescue=t.rescueType;
 else if(t.kind==='company-fine'){
  r.companyFineCredit=amount;
  // Separate credit: never erase a violation, original deduction or rating.
  r.income+=amount;
 }else if(bonus){
  r.adSettlementBonus={fare:amount,xp};
  // Add only verified delivered base amounts once. Never double any other
  // subsidy or change the order count, original penalty or actual ride.
  r.gross+=amount;r.income+=amount;r.xp+=xp;s.xp+=xp;
 }
 d.ticket=null;d.claims.push({id:ticketId,kind:t.kind,targetId:t.targetId,amount,xp,rescueType:t.rescueType,at:now});
 return {ok:true,kind:t.kind,targetId:t.targetId,amount,xp,rescueType:t.rescueType};
}
