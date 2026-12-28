/** Single-player virtual income reference: stable by business day and clock,
 * never populated with actual people or adjusted to manufacture a rank. */
export type RankRow={id:string,name:string,income:number,orders:number,self:boolean,rank:number};
const DAY=86400000,STEP=600000,OFFSET=3*3600000; // 05:00 China business-day boundary
const FRONT=['顺路的','风里的','巷口','小城','骑着蓝车的','不慌的','奶茶','早班','月亮','稳稳','有饭的','橘色','今天','晚班','小巷','戴头盔的','门铃','阿','加油','路过','微风','青桔','阳光','小满','雨天','平安','骑行','春风','一碗','开心'];
const BACK=['小铃铛','阿杰','骑手','小饭团','小周','小陈','小橙','白菜','小路','保温箱','阿彤','小林','小鱼','小豆','小城','米饭','包子','小松','小许','小虎','骑士','小雨','小顾','柠檬','小马','小星','小禾','糯米','阿南','小姚'];
function hash(s:string){let h=2166136261;for(const ch of s){h=Math.imul(h^ch.charCodeAt(0),16777619)}h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return (h^(h>>>16))>>>0}
function random(seed:string){return hash(seed)/4294967296}
function stablePick<T>(a:T[], seed:string){return a[Math.floor(random(seed)*a.length)]}
const shiftTypes=[{start:0.5,span:7.5},{start:1.5,span:10},{start:3.5,span:8},{start:5,span:10.5},{start:8,span:9},{start:11,span:9.5},{start:14,span:8},{start:18,span:6},{start:6,span:4},{start:12,span:4.5}];
const bounded=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
function businessDay(now:number){
 const adjusted=now+OFFSET;
 return {date:new Date(adjusted).toISOString().slice(0,10),slots:bounded(Math.floor((((adjusted%DAY)+DAY)%DAY)/STEP),0,143)};
}
function session(day:string,i:number,slots:number){
 const key=day+'|rider|'+i,shift=stablePick(shiftTypes,key+'shift');
 const begin=Math.round(bounded(shift.start+(random(key+'start')-.5)*1.6,0,22)*6);
 const end=Math.min(144,begin+Math.round((shift.span+(random(key+'end')-.5)*1.4)*6));
 const efficiency=.35+random(key+'speed')*.31,unit=13+random(key+'fare')*7;
 let income=0,orders=0;
 for(let t=begin;t<Math.min(end,slots);t++){
  const hour=(5+t/6)%24;
  const peak=(hour>=11&&hour<14||hour>=17&&hour<21)?1.26:(hour>=6.5&&hour<9)?1.07:hour<5||hour>=23?.64:.83;
  // One natural meal break, plus a few scattered idle intervals.
  if(t>=begin+24&&t<begin+27)continue;
  if(random(key+'order'+t)>efficiency*peak)continue;
  orders++;
  const gross=Math.round(unit+(random(key+'price'+t)-.5)*8);
  // Small deterministic irregularities keep net income plausible. Rare
  // higher-loss events are spread among riders and never target the player.
  const risk=random(key+'incident'+t),deduction=risk<.018?Math.round(12+random(key+'fine'+t)*14):risk<.09?Math.round(2+random(key+'loss'+t)*8):0;
  income+=gross-deduction;
 }
 return {income,orders};
}
export function dailyIncomeRank(now:number,selfIncome:number,selfName:string,selfOrders=0){
 const {date,slots}=businessDay(now);
 const names: string[]=[];const entries:Omit<RankRow,'rank'>[]=[];
 for(let i=0;i<60;i++){
  const key=date+'|name|'+i;let name='';
  for(let j=0;j<900;j++){name=stablePick(FRONT,key+'f'+j)+stablePick(BACK,key+'b'+j);if(!names.includes(name))break}
  names.push(name);
  entries.push({id:'virtual-'+i,name,...session(date,i,slots),self:false});
 }
 const score=Number.isFinite(selfIncome)?Math.round(selfIncome):0;
 const name=Array.from(String(selfName||'我的骑手').trim()).slice(0,16).join('')||'我的骑手';
 entries.push({id:'me',name,income:score,orders:Math.max(0,Math.floor(selfOrders||0)),self:true});
 const ranked=entries.sort((a,b)=>b.income-a.income||b.orders-a.orders||a.id.localeCompare(b.id)).map((v,i)=>({...v,rank:i+1}));
 return {day:date,slot:slots,top:ranked.slice(0,10),self:ranked.find(r=>r.self)!,count:ranked.length};
}
export const FRIEND_INCOME_KEY='rider_sim_income_total_v1';
export const FRIEND_RANK_SCOPE='scope.WxFriendInteraction';
export const FRIEND_RANK_WIDTH=600,FRIEND_RANK_HEIGHT=722;
