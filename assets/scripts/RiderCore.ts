// @ts-nocheck
'use strict';
const GEAR=[
 {name:'新手骑手',model:'共享单车',bag:'方便袋',color:'#f4bd3d',xp:0,steady:0,risk:1,bonus:1},
 {name:'熟练骑手',model:'小电驴',bag:'保温箱',color:'#f59d3b',xp:65,steady:.18,risk:1.35,bonus:1.18},
 {name:'资深骑手',model:'青绿电动车',bag:'防震恒温箱',color:'#6cc6ad',xp:175,steady:.34,risk:1.8,bonus:1.35},
 {name:'城市传奇',model:'熊猫战车',bag:'传奇保温箱',color:'#f5ead8',xp:360,steady:.48,risk:2.3,bonus:1.6}
];
const foods=['满杯奶茶','招牌麻辣烫','小笼包','冰镇柠檬茶','双人米饭','巨无霸汉堡','手工水饺','网红蛋糕','豆浆油条','热乎面条'];
const shops=['阿姨的早点铺','小城奶茶铺','巷口面馆','街角便当','不烧心小馆','金牌烘焙'];
const places=['阳光小区','春风公寓','星光写字楼','幸福社区','梧桐巷','城南广场','城市书房','锦绣花园','邻里中心','蓝天大厦'];
const remark=['请放门口，辛苦啦','汤要稳稳送到哦','到了先发消息','请确认楼栋','谢谢骑手，安全第一','今天就想吃顿热的'];
const orders=Array.from({length:30},(_,i)=>({id:'O'+String(i+1).padStart(2,'0'),food:foods[i%10],shop:shops[i%6],place:places[(i*3+1)%10],note:remark[i%6],distance:380+(i%5)*40+(i>19?55:0),fare:12+(i%6)*2,exp:15+(i%4)*3,fragility:[1.25,1.18,.65,1.1,.7,.6,.65,1.05,.85,1.15][i%10],district:'城南街区'}));
const events=[
 {id:'E01',title:'手搓导航',icon:'🗺️',kind:'choice',hook:'顾客：你往右边那棵长得特别左的树走！',prompt:'小区有三棵歪脖子树，怎么办？',options:['按顾客说的猜','停车核对门牌','一路鸣铃找人'],correct:1,good:'顾客：我画了3版地图，最后还是门牌救了我！',bad:'这张地图连绘制者都看不懂。重新核对地址！',tag:'手搓导航大师',prop:'map'},
 {id:'E02',title:'电梯成精',icon:'🛗',kind:'timing',hook:'电梯：本梯今日兼职做观光车。',prompt:'门完全打开时点击「进梯」，别抢关门！',good:'电梯终于直达了！里面全是抱着外卖的人。',bad:'没赶上没关系，等下一趟更安全。',tag:'电梯有它自己的想法',prop:'elevator'},
 {id:'E03',title:'不烧心挑战',icon:'🍲',kind:'balance',hook:'顾客：这碗汤要是能原封不动到，我叫你师傅。',prompt:'长按稳住，松开校正。让指针在绿色区坚持3秒！',good:'顾客当场给汤拍了开箱视频：一滴都没少！',bad:'汤晃了，顾客还是感谢你安全送达。',tag:'不烧心配送',prop:'soup'},
 {id:'E04',title:'AI替我点外卖',icon:'🤖',kind:'choice',hook:'AI：正在为您生成一份符合战略规划的早餐。',prompt:'AI追加了18条矛盾备注，怎么办？',options:['全部照做','核实最终有效需求','请AI自己骑车'],correct:1,good:'顾客：我只是想吃个包子，AI给我写了董事会方案。',bad:'需求冲突了，重新确认再配送。',tag:'人类客服战胜AI',prop:'robot'},
 {id:'E05',title:'门禁不认人',icon:'🚧',kind:'timing',hook:'保安：这位骑手，今天门禁只认通行码。',prompt:'在绿色「通行确认」区点击确认，等待抬杆完全打开。',good:'保安一抬杆：你比业主还熟悉流程！',bad:'确认没通过，按规定登记再进。',tag:'文明通行第一名',prop:'gate'},
 {id:'E06',title:'鹅厂的鹅',icon:'🪿',kind:'choice',hook:'一只大白鹅在道边举起翅膀：先等等！',prompt:'它正慢悠悠横穿小路。怎么做？',options:['停下来让它过','按喇叭追它','从危险缝隙穿过去'],correct:0,good:'鹅走到另一边，还对你点了个头。',bad:'鹅被吓到了，停下等它安全离开。',tag:'大白鹅五星好评',prop:'goose'},
 {id:'E07',title:'全公司的大结果',icon:'🎉',kind:'choice',hook:'顾客：麻烦别敲门，我们开会还没结束。',prompt:'餐品到了，按备注怎么交付？',options:['使劲敲门','静音消息确认放门口','直接进入会议室'],correct:1,good:'会议室全员鼓掌：今天唯一准时到的！',bad:'打扰开会了，重新温柔确认交接。',tag:'全公司唯一准时到的人',prop:'office'},
 {id:'E08',title:'红灯的神反转',icon:'🚦',kind:'choice',hook:'订单倒计时紧，路口亮起红灯。',prompt:'安全时钟已经暂停，等还是抢？',options:['等待绿灯','抢行','逆向绕过去'],correct:0,good:'顾客主动发来消息：别急，安全第一！',bad:'违规意图被安全系统拦停，完成规范引导。',tag:'安全到家大结果',prop:'signal'},
 {id:'E09',title:'猫经理查岗',icon:'🐱',kind:'timing',hook:'门口橘猫趴在收餐垫上，拒不让路。',prompt:'等它抬腿离开垫子，绿条出现时点击交付。',good:'橘猫径直走进屋里，原来它是来接主人的。',bad:'再等等，别碰它，安全交付。',tag:'猫经理通过',prop:'cat'},
 {id:'E10',title:'奶茶的地震测试',icon:'🥤',kind:'balance',hook:'备注：去冰、少糖、满杯，必须像地球一样稳定。',prompt:'维持3秒稳定区，别让满杯奶茶晃出。',good:'顾客拿水平仪来验收，居然通过了！',bad:'有些晃动，以平稳为先。',tag:'手持水平仪',prop:'tea'},
 {id:'E11',title:'一人公司',icon:'💼',kind:'choice',hook:'顾客：请交给行政、财务、老板。三个名字是同一个人。',prompt:'核对收餐人，怎么处理？',options:['分三份放置','向本人确认并一次交付','让他本人签三次'],correct:1,good:'对方换了三副眼镜：三部门一致同意五星好评！',bad:'重复交付不行，确认是同一份订单。',tag:'跨部门协作专家',prop:'office'},
 {id:'E12',title:'减速带交响乐',icon:'🎵',kind:'balance',hook:'前方减速带一个接一个，像在给奶茶打节拍。',prompt:'保持平稳，三次绿色提示时松开加速！',good:'路过咖啡店：你是今天唯一没把汤变泡沫的。',bad:'带一点晃动也没关系，低速稳稳通过。',tag:'稳汤艺术家',prop:'bump'},
 {id:'E13',title:'门牌密码学',icon:'🔎',kind:'choice',hook:'101、101A、101甲，三个门牌正好并排。',prompt:'顾客给出线索：蓝色门框＋门牌甲。',options:['101白门','101A黑门','101甲蓝门'],correct:2,good:'顾客：恭喜解锁本小区最高级密码！',bad:'不擅自放下，重新核对门牌。',tag:'门牌侦探',prop:'map'},
 {id:'E14',title:'雨天开箱',icon:'☔',kind:'timing',hook:'雨越下越大，顾客举着超大伞来接餐。',prompt:'等伞完全撑开，在绿色区域点击交接。',good:'雨伞像个小屋，顾客送你一个超响的感谢。',bad:'先遮好餐品，再安全交接。',tag:'雨天友好型骑手',prop:'umbrella'},
 {id:'E15',title:'生日反向惊喜',icon:'🎂',kind:'choice',hook:'备注：偷偷送来蛋糕，不要叫名字。',prompt:'发现顾客就在楼下，怎么处理？',options:['大喊生日快乐','按备注私下确认交付','拿蛋糕自拍后送'],correct:1,good:'全家从窗边探出头：骑手也收获了一块祝福！',bad:'先保持惊喜，核实收餐人。',tag:'惊喜保密员',prop:'cake'}
];
function dayKey(ms=Date.now()){return new Date(ms+3*3600000).toISOString().slice(0,10)}
function gearFor(xp){let g=0;for(let i=0;i<GEAR.length;i++)if(xp>=GEAR[i].xp)g=i;return g}
const DEFAULT_PREFS={distance:'any',food:'any',reward:'any'};
const PREFS={distance:['any','near','far'],food:['any','stable','liquid'],reward:['any','high']};
const LIMITS=[0,1,2,3];
function blankDispatch(cursor=0){return {cursor:cursor%orders.length,serial:0,assigned:null,settings:{...DEFAULT_PREFS},refusals:[]}}
function empty(){return {version:1,player:'local-'+Math.random().toString(36).slice(2,12),xp:0,ledger:[],bestStreak:0,streak:0,nextOrder:0,recording:true,dispatch:blankDispatch()}}
function dispatchState(s){
 if(!s.dispatch||typeof s.dispatch!=='object')s.dispatch=blankDispatch(Math.max(0,Math.floor(s.nextOrder||0)));
 const d=s.dispatch;d.cursor=Math.max(0,Math.floor(d.cursor||0))%orders.length;d.serial=Math.max(0,Math.floor(d.serial||0));
 if(!Array.isArray(d.refusals))d.refusals=[];
 d.settings={...DEFAULT_PREFS,...d.settings};
 const level=gearFor(s.xp);
 for(const [i,k] of Object.keys(PREFS).entries())if(i>=level||!PREFS[k].includes(d.settings[k]))d.settings[k]='any';
 if(!d.assigned||!orders.some(o=>o.id===d.assigned.orderId)||!events.some(e=>e.id===d.assigned.eventId)||typeof d.assigned.id!=='string')d.assigned=null;
 if(d.assigned&&d.assigned.accepted&&!MODES.includes(d.assigned.mode))d.assigned.mode='normal';
 return d;
}
function restore(raw){try{const s=JSON.parse(raw);if(s&&s.version===1&&Array.isArray(s.ledger)&&Number.isFinite(s.xp)){const result={...empty(),...s};if(!s.dispatch)result.dispatch=blankDispatch(Math.max(0,Math.floor(s.nextOrder||0)));dispatchState(result);return result}}catch{}return empty()}
function matches(o,p){return (p.distance==='any'||(p.distance==='near'?o.distance<=460:o.distance>460))&&(p.food==='any'||(p.food==='stable'?o.fragility<1:o.fragility>=1))&&(p.reward==='any'||o.fare>=18)}
function preferenceCount(p){return orders.filter(o=>matches(o,p)).length}
function setPreferences(s,p){
 const d=dispatchState(s),level=gearFor(s.xp),next={...DEFAULT_PREFS,...p};
 for(const [i,k] of Object.keys(PREFS).entries()){if(!PREFS[k].includes(next[k]))return {ok:false,message:'无效接单条件'};if(i>=level&&next[k]!=='any')return {ok:false,message:'当前等级尚未解锁该条件'}}
 if(!preferenceCount(next))return {ok:false,message:'没有符合全部条件的订单，请放宽一项条件'};
 // A pending order is already assigned: filters affect only the next dispatch.
 d.settings=Object.fromEntries(Object.keys(PREFS).map(k=>[k,next[k]]));return {ok:true};
}
function assign(s,now=Date.now(),exclude=''){
 const d=dispatchState(s);if(d.assigned)return d.assigned;
 const pool=orders.map((o,i)=>({o,i})).filter(v=>matches(v.o,d.settings)&&v.o.id!==exclude);
 if(!pool.length)return null;
 let found=null;for(let j=0;j<orders.length;j++){const i=(d.cursor+j)%orders.length;found=pool.find(v=>v.i===i);if(found)break}
 if(!found)return null;
 d.assigned={id:'dispatch-'+(++d.serial),orderId:found.o.id,orderIndex:found.i,eventId:events[(s.nextOrder||0)%events.length].id,accepted:false,assignedAt:now};return d.assigned;
}
const MODES=['normal','urgent','pair'];
function modeUnlocked(s,mode){return mode==='normal'||(s.nextOrder>=3&&gearFor(s.xp)>=(mode==='urgent'?1:2))}
function nextTemplate(a,settings,exclude=''){
 for(let i=1;i<=orders.length;i++){
  const o=orders[(a.orderIndex+i)%orders.length];
  if(o.id!==a.orderId&&o.id!==exclude&&matches(o,settings))return o;
 }
 return null;
}
function buildOffer(a,index,mode,settings){
 const base=orders.find(o=>o.id===a.orderId),event=events.find(e=>e.id===a.eventId);
 let order=base,secondary=null,bonus=0,saved=0,firstStop=0;
 if(mode==='urgent'){
  bonus=base.fare>=18?8:6;
  order={...base,mode,fragility:base.fragility*1.12};
 }else if(mode==='pair'){
  // Pair is deterministic and uses compatible destinations in the same simulation district.
  secondary=orders.find(o=>o.id===a.secondaryId)||orders.map((_,j)=>orders[(a.orderIndex+j+1)%orders.length]).find(o=>o.id!==base.id&&o.shop!==base.shop&&o.place!==base.place&&o.district===base.district&&matches(o,settings));
  if(!secondary)return null;
  const pickupExtra=60,tail=160+(a.orderIndex%3)*20;
  firstStop=base.distance+pickupExtra;
  const distance=firstStop+tail;
  saved=base.distance+secondary.distance-distance;bonus=5;
  order={...base,mode,food:base.food+' + '+secondary.food,place:secondary.place,distance,fragility:Math.max(base.fragility,secondary.fragility)*1.08};
 }
 return {order,event,index,assignmentId:a.id,accepted:!!a.accepted,mode,base,secondary,bonus,saved,firstStop,checkpoint:a.checkpoint||null,routeFit:secondary?Math.max(0,Math.round((1-(order.distance-base.distance)/secondary.distance)*100)):0};
}
function pick(s,now=Date.now()){
 const a=assign(s,now);if(!a)throw Error('no matching order');
 const mode=MODES.includes(a.mode)&&a.accepted?a.mode:'normal';
 return buildOffer(a,s.nextOrder||0,mode,dispatchState(s).settings)||buildOffer(a,s.nextOrder||0,'normal',dispatchState(s).settings);
}
function modeOffer(s,mode='normal',now=Date.now()){
 const a=assign(s,now),d=dispatchState(s);if(!MODES.includes(mode))return null;
 const offer=buildOffer(a,s.nextOrder||0,mode,d.settings);
 if(!offer)return {mode,available:false,reason:'当前条件暂无兼容的顺路订单'};
 const unlocked=modeUnlocked(s,mode),same=!a.accepted||(a.mode||'normal')===mode;
 return {...offer,available:unlocked&&same,reason:!same?'已接单，请返回对应页签继续':!unlocked?(s.nextOrder<3?'完成前三单后开放':mode==='urgent'?'熟练骑手解锁':'资深骑手解锁'):''};
}
function previewOffer(s,mode='normal',now=Date.now()){
 const a=assign(s,now),d=dispatchState(s),current=modeOffer(s,'pair',now);
 const tail=(a.mode==='pair'||mode==='pair')?current?.secondary:null;
 const cursor=tail?{orderIndex:orders.indexOf(tail),orderId:tail.id}:a;
 const o=nextTemplate(cursor,d.settings);if(!o)return null;
 const n={id:'preview',orderId:o.id,orderIndex:orders.indexOf(o),eventId:events[((s.nextOrder||0)+1)%events.length].id,accepted:false};
 return buildOffer(n,(s.nextOrder||0)+1,mode,d.settings);
}
function refusalInfo(s,now=Date.now()){const d=dispatchState(s),limit=LIMITS[gearFor(s.xp)],used=d.refusals.filter(x=>x.day===dayKey(now)).length;return {limit,used,remaining:Math.max(0,limit-used)}}
function accept(s,id,now=Date.now(),mode='normal'){
 const d=dispatchState(s),a=d.assigned;
 if(!a||a.id!==id)return {ok:false,message:'当前订单已更新'};
 if(!MODES.includes(mode))return {ok:false,message:'无效接单类型'};
 if(a.accepted)return (a.mode||'normal')===mode?{ok:true}:{ok:false,message:'本单已接，不能更换派单类型'};
 const offer=modeOffer(s,mode,now);if(!offer?.available)return {ok:false,message:offer?.reason||'暂不可接单'};
 a.mode=mode;if(offer.secondary)a.secondaryId=offer.secondary.id;
 a.accepted=true;a.acceptedAt=now;return {ok:true};
}
function confirmHandoff(s,id,payload,now=Date.now()){
 const d=dispatchState(s),a=d.assigned,p=pick(s,now);
 if(!a||a.id!==id||!a.accepted||p.mode!=='pair')return {ok:false,message:'不是当前已接的顺路拼单'};
 if(a.checkpoint)return {ok:true,checkpoint:a.checkpoint};
 if(!payload||!Number.isFinite(payload.distance)||Math.abs(payload.distance-p.firstStop)>1||!Number.isFinite(payload.quality)||payload.quality<=0||payload.eventId!==p.event.id)return {ok:false,message:'尚未完成第一站交付'};
 const plan=routePlan(p.order,p.index,gearFor(s.xp)),bound=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:min));
 const quality=Math.round(bound(payload.quality,1,100)),valid=new Set(plan.pickups.filter(x=>x.at<=p.firstStop).map(x=>x.id));
 const ids=Array.isArray(payload.experienceIds)?[...new Set(payload.experienceIds.filter(x=>valid.has(x)))]:[];
 const used=bound(payload.rideSeconds,plan.pilot.fast*p.firstStop/p.order.distance,plan.pilot.deadline-1);
 a.checkpoint={distance:p.firstStop,quality,violations:Math.floor(bound(payload.violations,0,5)),good:!!payload.good,experienceIds:ids,rideSeconds:used,remaining:plan.pilot.deadline-used};
 return {ok:true,checkpoint:a.checkpoint};
}
function refuse(s,id,now=Date.now()){
 const d=dispatchState(s),a=d.assigned,info=refusalInfo(s,now);
 if(!a||id!==a.id)return {ok:false,message:'当前订单已更新'};
 if(a.accepted)return {ok:false,message:'已经接单，无法拒接'};
 if(info.remaining<=0)return {ok:false,message:info.limit?'今日拒接次数已用完':'新手只能接单'};
 if(!orders.some(o=>o.id!==a.orderId&&matches(o,d.settings)))return {ok:false,message:'暂无其他符合条件的订单，本次不扣拒接次数'};
 const o=orders.find(o=>o.id===a.orderId);
 d.refusals.push({id:a.id,day:dayKey(now),at:now,orderId:o.id,food:o.food,place:o.place});
 d.cursor=(a.orderIndex+1)%orders.length;d.assigned=null;
 assign(s,now,o.id);return {ok:true,remaining:refusalInfo(s,now).remaining};
}
function stats(s, day=null){const l=day?s.ledger.filter(r=>r.day===day):s.ledger;const d=dispatchState(s);return l.reduce((a,r)=>{a.orders+=r.deliveredCount??(r.complete?1:0);a.attempts+=r.mode==='pair'?2:1;a.income+=r.income;a.penalty+=r.penalty;a.distance+=r.distance;a.good+=r.good?1:0;a.events+=r.eventId?1:0;a.violations+=r.violations||0;a.exp+=r.xp;return a},{orders:0,attempts:0,income:0,penalty:0,distance:0,good:0,events:0,violations:0,exp:0,refused:d.refusals.filter(r=>!day||r.day===day).length})}
/** First three settled-order slots only. Use authored, time-normalized beats so
 * a changed system-assigned distance does not change the intended pacing.
 * Times below are reference seconds at full legal acceleration, not a speed reward.
 * A complete safe route is always marked in green; slow gates span all lanes. */
const PILOT_ROUTES=[
 {name:'初次跑单',fast:25,coast:31,event:13,park:22,
  gates:[[3.6,2,'single','cone'],[6.8,0,'double','box'],[9.3,1,'double','cone'],[11,1,'slow','bump'],
   [15.5,2,'double','barrier'],[18.7,0,'double','cart'],[21,1,'double','water']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.35,2],[5.2,1],[6.1,0]],[[16.25,2],[17.05,1],[17.9,0]],[[19.35,0],[20.15,1],[21.35,1]]]},
 {name:'施工绕行',fast:31,coast:38,event:15.5,park:28,
  gates:[[3.7,2,'single','cone'],[6.4,0,'double','barrier'],[9,1,'double','cart'],[11.6,1,'slow','bump'],[13.6,2,'double','box'],
   [18,0,'double','cart'],[20.5,1,'double','barrier'],[22.9,2,'double','box'],[25,1,'slow','bump'],[27,0,'double','cone']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.35,2],[5.15,1],[5.9,0]],[[18.7,0],[19.55,1],[20.85,1]],[[23.5,2],[24.3,1],[26.1,0]]]},
 {name:'雨后街巷',fast:35,coast:43,event:17.7,park:32.6,
  gates:[[3.7,2,'single','water'],[6.3,0,'double','water'],[8.7,1,'double','barrier'],[11.1,1,'slow','bump'],[13.7,2,'double','water'],[15.7,1,'double','cart'],
   [20.1,0,'double','water'],[22.5,2,'double','cart'],[25,1,'double','water'],[27.2,1,'slow','bump'],[29.4,0,'double','water'],[31.4,1,'double','barrier']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.4,2],[5.2,1],[5.9,0]],[[20.75,0],[21.55,1],[23.15,2]],[[28,1],[29.85,0],[31.9,1]]]}
];
function pilotRoute(order,index){
 const mode=order.mode||'normal';
 if(mode==='normal'&&(!Number.isInteger(index)||index<0||index>=PILOT_ROUTES.length))return null;
 const base=PILOT_ROUTES[2];
 // Urgent is denser with a fair legal coast margin. Pair has an intermediate real handoff.
 let design=mode==='urgent'?{...base,name:'高价急单',fast:31,coast:38,event:15.7,park:28.2,
  gates:[[3.4,2,'single','cone'],[5.9,0,'double','cart'],[8.4,1,'double','barrier'],[10.8,1,'slow','bump'],[13.2,2,'double','box'],[18,0,'double','cart'],[20.4,1,'double','water'],[22.9,2,'double','barrier'],[25.1,1,'slow','bump'],[27.4,0,'double','cone']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.0,2],[4.8,1],[5.4,0]],[[18.7,0],[19.5,1],[21.1,1]],[[23.5,2],[24.3,1],[26.1,0]]]}:
 mode==='pair'?{name:'顺路拼单',fast:45,coast:56,event:16,park:42,
  gates:[[3.7,2,'single','cone'],[6.8,0,'double','box'],[9.6,1,'double','barrier'],[12,1,'slow','bump'],[14.1,2,'double','cart'],[19,0,'double','water'],[21.8,1,'double','barrier'],[24.6,2,'double','cart'],[27.4,1,'slow','bump'],[37,2,'double','water'],[39.2,1,'double','cone'],[41,0,'double','barrier']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.4,2],[5.2,1],[6,0]],[[19.8,0],[20.6,1],[23,1]],[[38,2],[38.6,1],[40,1]]]}:PILOT_ROUTES[index];
 if(mode==='urgent'){const k=28/31;design={...design,fast:28,coast:35,event:design.event*k,park:design.park*k,gates:design.gates.map(([t,...g])=>[t*k,...g]),stars:design.stars.map(row=>row.map(([t,lane])=>[t*k,lane]))}}
 const distance=order.distance,at=t=>distance*t/design.fast;
 const gates=design.gates.map(([t,lane,kind,type],i)=>({id:'gate-'+i,at:at(t),lane,kind,type}));
 const obstacles=[];
 for(const gate of gates){
  const lanes=gate.kind==='slow'?[0,1,2]:gate.kind==='single'?[1]:[0,1,2].filter(lane=>lane!==gate.lane);
  for(let i=0;i<lanes.length;i++){
   // Alternate the paired prop without moving the collision lane. Puddles and bumps
   // retain their coherent across-lane appearance.
   let type=gate.type;
   if(i&&type==='cart')type='barrier';
   if(i&&type==='box')type='cone';
   obstacles.push({at:gate.at,lane:lanes[i],type,hit:false,gateId:gate.id});
  }
 }
 const pickups=design.stars.flatMap((row,g)=>row.map(([t,lane],i)=>({id:'xp-'+g+'-'+i,at:at(t),lane})));
 return {obstacles,pickups,pilot:{stage:mode==='normal'?index+1:3,name:design.name,fast:design.fast,coast:design.coast,
  deadline:mode==='urgent'?Math.ceil(design.coast*1.18):mode==='pair'?Math.ceil(design.coast*1.17):Math.ceil(design.coast*1.25),eventAt:at(design.event),parkingAt:at(design.park),
  // Preserve the established visual peak speed (~14.4 world units/s) while keeping
  // the distance and pricing data intact. Each route uses one internally unified scale.
  worldScale:14.7*design.fast/distance,gates}};
}
/** One shared route definition for the 3D run and settlement validation. */
function routePlan(order,index,gearLevel){
 const pilot=pilotRoute(order,index);if(pilot)return pilot;
 const obstacles=[],distance=order.distance,eventAt=distance*.57;
 const types=['cone','bump','water','goose','box'],count=8+gearLevel*2;
 for(let n=0;n<count;n++){
  const at=50+n*(distance-110)/count;
  if(Math.abs(at-eventAt)<28)continue;
  obstacles.push({at,lane:(index+n*2+1)%3,type:types[(index+n)%types.length],hit:false})
 }
 const pickups=[],centers=[27,Math.round(distance*.30),Math.round(distance*.70),Math.round(distance*.79)];
 let previousLane=1;
 for(let g=0;g<centers.length;g++){
  const preferred=g===0?1:(index+g*2+1)%3;
  const lanes=[preferred,(preferred+1)%3,(preferred+2)%3];
  if(g>0)lanes.sort((a,b)=>Number(a===previousLane)-Number(b===previousLane));
  // A row is chosen as a whole. No XP is placed next to a hazard, event or parking zone.
  let row=null;
  for(const shift of [0,-4,4,-8,8,-12,12]){
   const dates=[centers[g]+shift-7,centers[g]+shift,centers[g]+shift+7];
   if(dates.some(at=>at<15||at>distance-68||Math.abs(at-eventAt)<32||pickups.some(p=>Math.abs(p.at-at)<12)))continue;
   const lane=lanes.find(l=>dates.every(at=>obstacles.every(o=>o.lane!==l||Math.abs(o.at-at)>=15)));
   if(lane===undefined)continue;
   row=dates.map((at,i)=>({id:'xp-'+g+'-'+i,at,lane}));previousLane=lane;break;
  }
  if(row)pickups.push(...row)
 }
 return {obstacles,pickups};
}
function pickupXP(input,p,gearLevel){
 if(!Array.isArray(input.experienceIds)||!Number.isFinite(input.distance))return 0;
 const valid=new Set(routePlan(p.order,p.index,gearLevel).pickups.filter(x=>x.at<=input.distance+1e-6).map(x=>x.id));
 return [...new Set(input.experienceIds.slice(0,64))].filter(id=>valid.has(id)).length;
}
function settle(s,input,now=Date.now()){
 if(s.ledger.some(v=>v.id===input.id))return s.ledger.find(v=>v.id===input.id)
 const d=dispatchState(s),p=pick(s,now);
 // Legacy v0.1 offline settlements lack an assignment ID; only the one system-matched order is eligible.
 if(input.orderId!==p.order.id||input.assignmentId&&input.assignmentId!==p.assignmentId||input.eventId&&input.eventId!==p.event.id)throw Error('wrong dispatched order')
 if(input.assignmentId&&!p.accepted)throw Error('order not accepted');
 if(!p.accepted)accept(s,p.assignmentId,now);
 const g=GEAR[gearFor(s.xp)],o=p.order
 const quality=Math.max(0,Math.min(100,Math.round(input.quality))),completed=!!input.complete&&quality>0&&(p.mode==='normal'||input.distance>=o.distance-1);
 const pair=p.mode==='pair',firstDelivered=pair&&!!p.checkpoint;
 if(firstDelivered&&input.distance<p.firstStop-1)throw Error('result precedes saved handoff');
 if(pair&&completed&&!firstDelivered)throw Error('first handoff not completed');
 const firstQuality=firstDelivered?Math.max(1,Math.min(100,Math.round(p.checkpoint.quality))):0;
 const deliveredCount=pair?(completed?2:firstDelivered?1:0):completed?1:0;
 const violations=Math.max(0,Math.min(5,Math.floor(Math.max(input.violations||0,p.checkpoint?.violations||0))))
 const deduction=Math.round((Math.ceil((100-quality)/20)*2+violations*8+(completed?0:6))*g.risk)
 const qualifies=completed&&quality>=90&&violations===0&&(!pair||firstQuality>=90);
 const baseFare=pair?(firstDelivered?p.base.fare:0)+(completed?p.secondary.fare:0):completed?o.fare:0;
 const gross=deliveredCount?Math.round(baseFare*g.bonus+(input.good?4:0)+((pair?firstQuality:quality)>=90?3:0))+(qualifies?p.bonus:0):0;
 const baseExp=pair?(firstDelivered?p.base.exp:0)+(completed?p.secondary.exp:0):completed?o.exp:0;
 const xpBase=deliveredCount?Math.max(1,Math.round(baseExp+(input.good?9:1)+(quality>=90?5:0)-violations*8)):0;
 const xpPickup=deliveredCount?pickupXP(input,p,gearFor(s.xp)):0;
 const xp=xpBase+xpPickup;
 const r={id:input.id,assignmentId:p.assignmentId,day:dayKey(now),at:now,orderId:o.id,eventId:input.eventId||'',eventTitle:input.eventTitle||'',food:o.food,place:o.place,complete:completed,
 quality,good:!!input.good&&completed,violations,penalty:deduction,gross,income:gross-deduction,distance:Math.round(Math.max(0,Math.min(o.distance,input.distance||0))),xp,xpBase,xpPickup,tag:String(input.tag||'')};
 // Optional new receipt fields are display/QA metadata, never additional XP or income.
 if(p.mode!=='normal'){
  r.mode=p.mode;r.deliveredCount=deliveredCount;r.modeBonus=qualifies?p.bonus:0;r.offeredBonus=p.bonus;
  if(pair){r.secondaryId=p.secondary.id;r.firstDelivered=firstDelivered;r.firstQuality=firstQuality;r.firstFood=p.base.food;r.secondFood=p.secondary.food;r.firstPlace=p.base.place;r.secondPlace=p.secondary.place;r.saved=p.saved;
   r.safeDeliveredCount=violations===0?(firstDelivered&&firstQuality===100?1:0)+(completed&&quality===100?1:0):0;
  }
 }
 const pilot=p.mode==='normal'?pilotRoute(o,p.index)?.pilot:null;
 if(pilot&&input.pilotStage===pilot.stage){
  const bound=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
  r.pilotStage=pilot.stage;r.bestCombo=bound(input.bestCombo,pilot.gates.length+2);
  r.safeGates=bound(input.safeGates,pilot.gates.length);r.gateCount=pilot.gates.length;
  r.rideSeconds=Number.isFinite(input.rideSeconds)?Math.round(Math.max(0,Math.min(pilot.deadline,input.rideSeconds))*10)/10:0;
  r.eventSeconds=Number.isFinite(input.eventSeconds)?Math.round(Math.max(0,Math.min(600,input.eventSeconds))*10)/10:0;
 }
 s.ledger.push(r);s.xp+=xp;s.nextOrder++;d.cursor=(pair?orders.findIndex(v=>v.id===p.secondary.id)+1:d.assigned.orderIndex+1)%orders.length;d.assigned=null;
 s.streak=completed&&quality===100&&violations===0?s.streak+1:0;s.bestStreak=Math.max(s.bestStreak,s.streak)
 return r
}
const RiderCore={GEAR,orders,events,dayKey,gearFor,empty,restore,stats,pick,settle,dispatchState,refusalInfo,setPreferences,preferenceCount,accept,refuse,DEFAULT_PREFS,routePlan,modeUnlocked,modeOffer,previewOffer,confirmHandoff}
export default RiderCore;
