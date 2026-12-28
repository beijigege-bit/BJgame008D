// Real WeChat friend data is used only inside this open data context.
// No identity, profile, relation list, or image bytes are sent to main.
'use strict';
const KEY='rider_sim_income_total_v1',canvas=wx.getSharedCanvas(),ctx=canvas.getContext('2d');
let visible=false,revision=0;
const live=id=>visible&&id===revision;
const scoreOf=v=>{const x=Array.isArray(v)?v.find(r=>r&&r.key===KEY):null;if(!x||typeof x.value!=='string'||!x.value.trim())return null;const n=Number(x.value);return Number.isFinite(n)?Math.max(-1e9,Math.min(1e9,Math.round(n))):null};
function box(x,y,w,h,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.fill();
}
function text(value,x,y,size,color,align='left',max=1000){
 let s=String(value);ctx.font='bold '+size+'px sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
 if(ctx.measureText(s).width>max){let a=Array.from(s);while(a.length&&ctx.measureText(a.join('')+'…').width>max)a.pop();s=a.join('')+'…'}
 ctx.fillText(s,x,y);
}
const money=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
function render(items,my,rank,note,id){
 if(!live(id))return;ctx.clearRect(0,0,canvas.width,canvas.height);
 const first=items.slice(0,10),tones=['#f5cf75','#d8e5e7','#edc3a5'];
 for(let i=0;i<10;i++){
  const item=first[i],y=4+i*56;box(4,y,592,50,13,item?.self?'#dcebd6':i%2?'#f2ead9':'#fff6e5');
  if(!item){text('—',28,y+25,22,'#b4a18a','center');text('待上榜',64,y+25,23,'#a18e76');continue;}
  box(13,y+6,38,38,10,tones[i]||'#e9d8be');text(i+1,32,y+25,22,'#71513a','center');
  text(item.self?'我 · '+item.name:item.name,68,y+25,24,'#5f432f','left',303);
  text(money(item.score),576,y+25,25,item.score<0?'#b75a48':'#457e63','right',188);
 }
 box(3,572,594,83,19,'#d6e9d1');box(13,584,50,58,12,'#91bda4');
 text(rank||'—',38,613,25,'#fffdf2','center',47);text('我的位置',78,596,20,'#547c65');text(my.name||'我',78,625,25,'#3b694f','left',285);
 text(money(my.score),575,614,29,my.score<0?'#b75a48':'#39795a','right',200);
 if(note)text(note,300,688,21,'#987456','center',580);
}
function profile(done){
 if(typeof wx.getUserInfo!=='function')return done({name:'我',id:''});
 wx.getUserInfo({openIdList:['selfOpenId'],lang:'zh_CN',success:r=>{const v=r?.data?.[0]||{};done({name:v.nickName||'我',id:v.openId||v.openid||''})},fail:()=>done({name:'我',id:''})});
}
function request(id,local){
 profile(me=>{
  if(!live(id))return;
  const my={name:me.name,id:me.id,score:local,self:true};
  if(typeof wx.getFriendCloudStorage!=='function')return render([],my,null,'好友接口暂不可用',id);
  wx.getFriendCloudStorage({keyList:[KEY],success:r=>{
   if(!live(id))return;const list=[],seen=new Set();
   for(const friend of Array.isArray(r?.data)?r.data:[]){
    const fid=friend.openid||friend.openId||'',score=scoreOf(friend.KVDataList);
    if(!fid||score===null||seen.has(fid))continue;seen.add(fid);
    if(me.id&&fid===me.id)continue;
    list.push({id:fid,name:friend.nickname||'微信好友',score,self:false});
   }
   // Without verified self identity, do not duplicate a possible self friend.
   if(me.id)list.push(my);
   list.sort((a,b)=>b.score-a.score||String(a.id).localeCompare(String(b.id)));
   const rank=list.findIndex(x=>x.self)+1;
   render(list,my,rank||null,!me.id?'个人名次暂不可核对':list.length<=1?'暂无其他好友上榜':'微信好友 · 累计模拟净收入',id);
  },fail:()=>render([],my,null,'好友数据暂不可用，请稍后刷新',id)});
 });
}
wx.onMessage(msg=>{
 if(!msg||typeof msg!=='object')return;
 if(msg.type==='riderShowIncomeRank'){
  visible=true;const id=++revision;canvas.width=600;canvas.height=722;
  const local=Number.isFinite(msg.myIncome)?Math.round(msg.myIncome):0;
  render([],{name:'我',score:local},null,'正在读取好友收入…',id);request(id,local);
 }else if(msg.type==='riderHideIncomeRank'){visible=false;revision++;ctx.clearRect(0,0,canvas.width,canvas.height)}
});
