/** A complete, independent image composition: exported from a 2D canvas,
 * never a screenshot or a truncated view of the native statistics ScrollView.
 * The caller snapshots the same real ledger data already used by the page. */
import {GAME_TITLE} from './RiderBrand';
export type ShareRow={title:string,detail:string,value:string,bad?:boolean};
export type ShareGroup={label:string,complete:number,safe:number};
export type ReportArt={
 title:string,subtitle:string,income:string,penalty:string,orders:number,safe:number,refused:number,late?:number,
 distance:string,violations:number,exp:number,level:string,
 groups:ShareGroup[],rows:ShareRow[],pageLabel:string,kind:'day'|'career'
};
export const POSTER_WIDTH=740;
export function reportHeight(report:ReportArt){return 945+Math.max(1,report.rows.length)*80+92}
function rounded(ctx:any,x:number,y:number,w:number,h:number,r:number){
 r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);
 ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);
 ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);
 ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function card(ctx:any,x:number,y:number,w:number,h:number,r:number,top='#fffdf4',bottom='#f4e2bf',shadow='#98734127'){
 ctx.save();ctx.shadowColor=shadow;ctx.shadowBlur=18;ctx.shadowOffsetY=7;
 rounded(ctx,x,y,w,h,r);ctx.fillStyle=bottom;ctx.fill();ctx.restore();
 const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);
 rounded(ctx,x,y,w,h,r);ctx.fillStyle=g;ctx.fill();
 rounded(ctx,x+2,y+2,w-4,h-4,Math.max(1,r-2));ctx.strokeStyle='#ffffff80';ctx.lineWidth=2;ctx.stroke();
}
function text(ctx:any,str:string,x:number,y:number,max:number,size=27,color='#5d402c',bold=false,align:'left'|'center'|'right'='left'){
 // Mobile Canvas2D uses its platform's CJK fallback. Shrink a single line instead of overprinting.
 const face='"Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';ctx.font=(bold?'bold ':'')+size+'px '+face;
 const measured=ctx.measureText(str).width;if(measured>max&&measured>0)ctx.font=(bold?'bold ':'')+Math.max(12,Math.floor(size*max/measured))+'px '+face;
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(str,x,y,max);
}
function star(ctx:any,cx:number,cy:number,r:number,col='#ffe3a0'){
 ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,v=i%2?r*.43:r;if(i===0)ctx.moveTo(cx+Math.cos(a)*v,cy+Math.sin(a)*v);else ctx.lineTo(cx+Math.cos(a)*v,cy+Math.sin(a)*v)}ctx.closePath();ctx.fillStyle=col;ctx.fill();
}
function line(ctx:any,x:number,y:number,w:number){ctx.fillStyle='#b3977138';ctx.fillRect(x,y,w,2)}
function trophy(ctx:any,x:number,y:number){
 ctx.save();ctx.translate(x,y);ctx.shadowColor='#75461b55';ctx.shadowBlur=7;ctx.shadowOffsetY=5;
 card(ctx,-39,-56,78,58,19,'#ffde79','#dd9333');card(ctx,-10,0,20,35,5,'#ffdb80','#d19643');card(ctx,-38,31,76,18,7,'#ffe49b','#bd7b36');
 ctx.shadowBlur=0;ctx.lineWidth=9;ctx.strokeStyle='#ffe693';ctx.beginPath();ctx.arc(-42,-32,19,Math.PI*.45,Math.PI*1.48);ctx.stroke();ctx.beginPath();ctx.arc(42,-32,19,-Math.PI*.48,Math.PI*.55);ctx.stroke();
 star(ctx,0,-27,16,'#fff6c0');ctx.restore();
}
export function drawReport(ctx:any,report:ReportArt){
 const W=POSTER_WIDTH,H=reportHeight(report),career=report.kind==='career';
 const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#fff8e7');bg.addColorStop(.75,'#f4e7ca');bg.addColorStop(1,'#fff7e5');
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);card(ctx,18,18,704,H-36,36,'#fffdf4','#f8edda');
 // Playful print border and isolated masthead.
 card(ctx,45,45,650,86,23,'#fef3be','#f4cb77');
 star(ctx,78,87,18,'#c8863b');star(ctx,662,87,18,'#c8863b');
 text(ctx,GAME_TITLE,370,88,490,45,'#69411e',true,'center');
 text(ctx,report.title,370,174,640,41,'#513820',true,'center');
 text(ctx,report.subtitle,370,222,636,24,'#806544',false,'center');
 card(ctx,41,260,658,256,34,career?'#61bde5':'#ffcc78',career?'#3285c2':'#ee9450');
 text(ctx,'模拟净收入',75,306,470,32,career?'#ecfaff':'#694127',true);
 ctx.save();ctx.shadowColor='#80532d55';ctx.shadowBlur=3;ctx.shadowOffsetY=3;text(ctx,report.income,72,379,480,77,'#fffef4',true);ctx.restore();
 trophy(ctx,601,363);star(ctx,654,293,16);star(ctx,541,316,12,'#fff1c5');
 text(ctx,'扣减 '+report.penalty,76,449,278,29,career?'#eaf8ff':'#754521',true);
 text(ctx,report.level,666,449,306,25,career?'#eaf8ff':'#754521',true,'right');
 card(ctx,75,475,590,31,11,career?'#a4dff5':'#ffebb1',career?'#77b8df':'#ffc983','transparent');
 text(ctx,'完单 '+report.orders+'  ·  安全 '+report.safe+'  ·  超时 '+(report.late||0)+'  ·  拒接 '+report.refused,370,490,568,25,'#66472e',true,'center');
 card(ctx,41,536,658,322,29);
 text(ctx,career?'最近四个营业日':'当日跑单数据',66,576,390,30,'#513820',true);
 text(ctx,'完单 / 安全单',670,576,224,24,'#806544',false,'right');
 const max=Math.max(1,...report.groups.map(x=>x.complete)),base=728;
 line(ctx,67,base,606);report.groups.forEach((g,i)=>{
  const x=90+i*149,a=g.complete/max*104,b=g.safe/max*104;
  if(a>0){card(ctx,x,base-a,43,a,Math.min(10,a*.3),'#ffe591','#eca43a','transparent');text(ctx,String(g.complete),x+22,base-a-17,58,22,'#835825',true,'center')}
  if(b>0){card(ctx,x+51,base-b,43,b,Math.min(10,b*.3),'#98e2c4','#43a589','transparent');text(ctx,String(g.safe),x+73,base-b-17,58,22,'#397f69',true,'center')}
  text(ctx,g.label,x+47,752,132,22,'#746047',false,'center');
 });
 if(!report.groups.some(x=>x.complete))text(ctx,'完成配送后显示实际跑单数据',370,678,550,27,'#9a8973',true,'center');
 line(ctx,66,778,605);
 const values=[['配送里程',report.distance],['违规次数',String(report.violations)+' 次'],['累计经验',String(report.exp)+' EXP']];
 values.forEach(([l,v],i)=>{const x=154+i*216;text(ctx,l,x,804,205,23,'#826a48',false,'center');text(ctx,v,x,837,205,27,'#433121',true,'center')});
 text(ctx,'跑单明细',44,900,350,32,'#573921',true);text(ctx,report.pageLabel,695,900,285,24,'#82684c',false,'right');
 const rows:ShareRow[]=report.rows.length?report.rows:[{title:'暂无记录',detail:'跑完第一单后自动记录战绩',value:'—'}];
 rows.forEach((r,i)=>{
  const y=931+i*80;
  card(ctx,42,y,656,70,17,'#fffdf5','#fff2d9','#b79b5722');
  card(ctx,55,y+10,50,50,15,r.bad?'#f9b99d':'#b1e5c3',r.bad?'#df9169':'#7ec3a4','transparent');
  text(ctx,r.bad?'!':'✓',80,y+35,44,30,'#fffdf5',true,'center');
  text(ctx,r.title,120,y+23,385,26,'#513820',true);text(ctx,r.detail,120,y+50,385,22,'#8d7559');
  text(ctx,r.value,674,y+35,150,27,r.bad?'#bc664e':'#5c8b71',true,'right');
 });
 const fy=H-72;line(ctx,56,fy-22,628);text(ctx,'游戏内模拟数据 · 安全骑行，稳稳送达',370,fy+4,638,24,'#876846',false,'center');
}
export type Crop={x:number,y:number,width:number,height:number};
export const EQUIPMENT_CROP={x:100,y:347,width:540,height:432};
/** Creator design resolution SHOW_ALL: convert a logical 5:4 rectangle
 * into the screen canvas' physical pixel coordinates (letterboxing included). */
export function canvasCrop(canvas:{width:number,height:number},region:Crop,W=740,H=1334):Crop|null{
 const cw=canvas.width,ch=canvas.height;if(!(cw>0&&ch>0))return null;
 const s=Math.min(cw/W,ch/H),left=(cw-W*s)/2,top=(ch-H*s)/2;
 const x=Math.round(left+region.x*s),y=Math.round(top+region.y*s),
 width=Math.max(1,Math.round(region.width*s)),height=Math.max(1,Math.round(region.height*s));
 return x>=0&&y>=0&&x+width<=cw&&y+height<=ch?{x,y,width,height}:null;
}
