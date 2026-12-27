// Offline artwork for Creator. Run from project root with @napi-rs/canvas 1.2.1 installed.
// All measurements are in design points. Only the atlas and its frame table ship.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const {writeFileSync}=require('node:fs');
const sheets=[];
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,f)));
function rgb(hex){return hex.match(/[0-9a-f]{2}/gi).map(h=>parseInt(h,16))}
const white=rgb('ffffff'),umber=rgb('714323'),shadow=rgb('714024');
const palettes={
 refGold:['fff4ae','ffe16a','ffd64a','ffce3e','e8ad2b'],
 refTeal:['b2d4ce','8abbb8','73aaa9','6aa3a3','478586'],
 refBlue:['72cced','38b5df','219ad0','1a85bb','126b9e','8dd8ef','288cbe'],
 refHoney:['fff7cf','ffeab0','ffe190','ffd77b','e4aa43','fff7cd','efc04f'],
 refCoral:['ffc4a8','ffa182','f68b68','ee7c5a','dc6b4b'],
 gold:['fff590','ffdd43','ffab12','ff9014','e56908','fff9da','ffdca7'],
 coral:['ffc49e','ff9e6d','ff7759','fc644e','d74731','fffbe2','ffdbaf'],
 mint:['9cf5aa','5bdd82','27bf65','18ac58','0d854a','e5ffe4','9ee6b7'],
 blue:['89e8ff','4cc9ff','1da4ed','148ddd','0b6bb3','ecfbff','9cddff'],
 tab:['7bdaff','48c1fa','249de2','1e92d7','176fb8'],
 honey:['fff4ad','ffea90','ffdf74','ffd057','ee9228','fff5a5','ffb637'],
 greenBar:['a8f78b','76e87c','44ce65','30b451','209d4a'],
 progress:['fff79d','ffe572','ffbf39','ffac22','dc8323']
};
function ramp(stops,x){
 for(let i=1;i<stops.length;i++){
  const [a,c]=stops[i-1],[b,d]=stops[i];if(x<=b)return mix(c,d,(x-a)/(b-a));
 }
 return stops.at(-1)[1];
}
// Sample a rounded box at twice the design density. The two shadow lobes,
// bevel, recessed seam and coloured dome follow the same continuous contour.
function skin(name,h,r,pad,mode=name,pill=false){
 const w=2*r+12,ctx=createCanvas(1,1).getContext('2d');
 const bitmap=ctx.createImageData(2*(w+pad*2),2*(h+pad*2));
 const a=bitmap.width,b=bitmap.height,face=palettes[mode]?.map(rgb);
 const flat=mode==='flat',well=mode==='well'||mode==='track',card=mode==='card'||mode==='tile'||mode==='refCard'||mode==='refCream';
 const lip=face?.length>5?h*.081:0;
 const D=(x,y)=>{
  const dx=Math.abs(x-w/2)-(w/2-r),dy=Math.abs(y-h/2)-(h/2-r);
  return r-Math.hypot(Math.max(0,dx),Math.max(0,dy))-Math.min(0,Math.max(dx,dy));
 };
 const bump=(x,s)=>Math.exp(-.5*(x/s)**2);
 const softness=pad/3.9;
 for(let j=0;j<b;j++)for(let i=0;i<a;i++){
  const x=(i+.5)/2-pad,y=(j+.5)/2-pad,d=D(x,y),u=y/h;
  const nx=D(x+.5,y)-D(x-.5,y),ny=D(x,y+.5)-D(x,y-.5);
  const light=.36*nx+.93*ny;
  const bevel=(c,z,width,strength=1)=>{
   const q=Math.exp(-Math.max(z,0)/width);
   c=mix(c,umber,q*(.18-.35*light)*strength);
   return mix(c,white,q*(.23+.51*light)*strength);
  };
  let c=white;
  if(face){
   const [top,high,mid,low,bottom,edge,foot]=face;
   const t=(y-lip)/(h-2*lip),z=d-lip;
   c=ramp([[0,top],[.2,high],[.65,mid],[.91,low],[1,bottom]],t);
   const ref=mode.startsWith('ref');
   c=mix(c,bottom,(ref?.26:.55)*bump(z,h*.063));
   c=bevel(c,z,h*(ref?.065:.044),ref?.46:.68);
   c=mix(c,white,bump(z-h*.032,h*(ref?.026:.021))*((ref?.055:.065)+(ref?.27:.42)*Math.max(0,light)**4));
   // Concentrate the reflected light at the upper left. The central slice stays uniform.
   c=mix(c,white,.58*bump(z-h*.108,h*.02)*bump(nx-.61,.185)*Math.max(ny,0));
   if(lip){
    let rim=bevel(mix(edge,foot,u),d,h*.026,.68);
    rim=mix(rim,umber,.125*bump(z,h*.014));
    c=mix(rim,c,.5+z/1.6);
   }
  }else if(well){
   c=mode==='well'?rgb('fbefd9'):rgb('efdfc9');
   c=mix(c,umber,(.19+.14*ny)*Math.exp(-Math.max(d,0)/(mode==='well'?5:3)));
   c=mix(c,white,.7*bump(d,.85));
  }else if(!flat){
   c=mode==='stone'?rgb('e9e1d4'):mode==='refCard'?rgb('fffdf4'):mode==='refCream'?rgb('fffaf0'):mode==='card'?rgb('fcf6e7'):rgb('fffbef');
   if(!card)c=mix(c,mode==='stone'?rgb('cec2b4'):rgb('f5e5ce'),u**2);
   c=bevel(c,d,mode==='card'?6:3.7,mode==='stone' ? .41 : .55);
   c=mix(c,white,Math.max(0,ny)*.55*bump(d-2,1.3));
  }
  const near=D(x,y-softness*.63),far=D(x,y-softness*1.04);
  const ambient=flat||well||!pad?0:.158*bump(Math.min(far,0),softness)+.127*bump(Math.min(near,0),softness*.47);
  const alpha=Math.max(0,Math.min(1,d/(flat?1.25:1.45)+.5)),total=alpha+(1-alpha)*ambient;
  const col=flat||well?c:total?mix(shadow,c,alpha/total):white;
  bitmap.data.set([...col,Math.max(flat||well?1:0,255*total)],(i+j*a)*4);
 }
 const canvas=createCanvas(a,b);canvas.getContext('2d').putImageData(bitmap,0,0);
 sheets.push({name,canvas,border:[2*pad,2*(pad+r),!pill&&(card||flat||mode==='well'||mode.startsWith('ref'))?2*(pad+r):0]});
}
for(const c of ['gold','mint','blue','coral'])skin(c,96,48,20);
for(const c of ['mint','blue','honey'])skin(c+'Block',108,34,21,c);
skin('cream',58,29,16);
skin('stone',66,33,12);
skin('tab',58,29,16);
skin('card',96,40,25);
skin('tile',62,23,16);
skin('well',80,32,3);
skin('flat',72,28,3);
skin('track',44,22,2);
skin('progress',28,14,0);
skin('greenBar',50,25,0);
// Commerce surfaces have independently preserved corner pixels and soft highlights.
skin('refCard',88,32,20);
skin('refCream',70,29,16);
for(const name of ['refGold','refTeal','refBlue','refHoney','refCoral'])skin(name,76,30,16);
for(const name of ['refGold','refTeal','refBlue','refCoral','refCream'])skin(name+'Pill',70,35,16,name,true);

// Draw original icon artwork in a 100-unit box, with rounded joins and soft contact shadows.
let g;
function art(name,size,fn,height=size,viewWidth=100,viewHeight=100){
 const canvas=createCanvas(size,height);g=canvas.getContext('2d');
 g.scale(size/viewWidth,height/viewHeight);g.lineJoin=g.lineCap='round';fn();
 sheets.push({name,canvas,border:[0,0,0]});
}
function gradient(gr,colors){
 colors.forEach((c,i)=>gr.addColorStop(i/(colors.length-1),c));return gr;
}
const V=(y,end,...colors)=>gradient(g.createLinearGradient(0,y,0,end),colors);
const X=(x,end,...colors)=>gradient(g.createLinearGradient(x,0,end,0),colors);
const R=(x,y,r,...colors)=>gradient(g.createRadialGradient(x,y,0,x,y,r),colors);
function paint(c,d,s,t=2){
 if(c){g.fillStyle=c;g.fill(d)}
 if(s){g.lineWidth=t;g.strokeStyle=s;g.stroke(d)}
}
function path(c,d,s,t){paint(c,new Path2D(d),s,t)}
function line(c,w,d){path(null,d,c,w)}
function oval(c,x,y,w,h=w,s,t){const p=new Path2D();p.ellipse(x,y,w,h,0,0,Math.PI*2);paint(c,p,s,t)}
function box(c,x,y,w,h,r,s,t){const p=new Path2D();p.roundRect(x,y,w,h,r);paint(c,p,s,t)}
function drop(fn,b=4,offset=3,color='#63351166'){
 g.save();const k=Math.abs(g.getTransform().a);g.shadowColor=color;g.shadowBlur=b*k;g.shadowOffsetY=offset*k;fn();g.restore();
}
function star(x,y,r,c,s,t=2,n=5){
 const p=new Path2D();for(let i=0;i<n*2;i++){
  const v=i*Math.PI/n,a=r*(i%2?n===4 ? .38 : .58:1);
  p[i?'lineTo':'moveTo'](x+Math.sin(v)*a,y-Math.cos(v)*a);
 }
 p.closePath();paint(c,p,s||c,t)
}
const cocoa='#845f42',lemon='#fff7b7',amber='#f7b22e';
const metal=(a,b)=>X(a,b,'#e09822','#fff08c','#ffd452','#f3ad28','#df871a');
art('cup',282,()=>{
 const handle='M26 25 Q3 17 11 39 Q16 54 34 55 M74 25 Q97 17 89 39 Q84 54 66 55';
 drop(()=>line('#c67b1a',7.4,handle),2,1);
 line(metal(6,94),6.4,handle);line('#fff89999',1.1,'M10 36 Q6 19 22 23 M78 23 Q94 19 90 36');
 box(metal(43,57),43,62,14,24,6);
 oval(metal(40,60),50,69,10,5);oval(metal(39,61),50,81,11,5);
 drop(()=>box(metal(29,71),29,83,42,10,5),2,2);
 oval(V(82,88,'#fff79a','#ffc942'),50,85,20,3);
 drop(()=>path(R(36,22,54,'#fff498','#ffda54','#f7b02d','#d37b15'),'M19 16 Q20 62 46 67 Q51 69 57 66 Q78 60 81 16Z'),2,1);
 line('#fffdae99',2,'M23 22 Q24 34 27 39');
 drop(()=>box(metal(17,83),17,9,66,10,5),2,1);oval(V(8,14,lemon,'#ffd54b'),50,11,31,3);
 drop(()=>star(50,40,14,V(26,54,'#ffffc2','#ffe169','#ffbe36'),'#ffe78d',3),2,2,'#b45818ab');
});
art('ribbon',850,()=>{
 const tail='M94 42 Q42 46 11 54 Q6 55 10 62 L26 84 L17 112 Q14 121 24 119 L86 111 Q97 111 97 100Z';
 for(let side=0;side<2;side++){
  g.save();if(side){g.translate(500,0);g.scale(-1,1)}
  drop(()=>path(X(8,95,'#50b8f1','#2a96de','#13539f','#247ac3'),tail),5,4);
  path(V(87,111,'#13487e','#296eb9'),'M51 97 Q56 115 89 110 Q105 109 92 85Z');
  g.restore();
 }
 const front='M55 25 Q250 -7 445 25 Q459 27 457 41 L449 95 Q448 105 437 102 Q250 69 63 102 Q52 105 51 95 L43 41 Q41 27 55 25Z';
 drop(()=>path(V(10,102,'#75d5ff','#42b3ed','#238fdb','#226bbc'),front),5,5);
 path(X(43,457,'#1053a478','#7ae5ff1a','#b3eaff0b','#7ae5ff16','#1053a492'),front);
 line('#c4f3ff8a',2.5,'M48 43 Q45 31 59 28 Q250 -3 441 28 Q455 31 452 43');
 line('#0c4d922e',3,'M54 94 Q55 102 64 99 Q250 66 436 99 Q445 102 446 94');
},224,500,132);
function coin(x=50,y=48,r=39){
 drop(()=>oval(V(y-r,y+r,'#ffda52','#db8a1c'),x,y+2,r,r),3,3);
 oval(R(x-r*.35,y-r*.65,r*1.6,lemon,'#ffdc4d',amber),x,y,r,r,'#edaa30',1.7);
 oval(V(y-r,y+r,'#f7ad21','#ffe370'),x,y,r*.76,r*.76,'#ffed7d',2.2);
 drop(()=>star(x,y+1,r*.59,V(y-r*.6,y+r*.6,lemon,'#ffd64c'),'#ffdf66',2),2,2,'#c56a20ba');
}
art('coin',122,()=>coin());
art('coins',128,()=>{
 for(const [x,y,n] of [[54,49,5],[24,74,3]])for(let i=0;i<n;i++){
  const cy=y-i*7;
  box(metal(x-20,x+20),x-20,cy,40,10,4,'#d58c24',1);
  oval('#ffde55',x,cy+6,20,8,'#d3861f',1);
  oval('#ffe676',x,cy,20,8,'#eda429',1.5);
  oval('#ffca3e',x,cy,13,5,'#ffc040',1);
 }
 coin(73,68,21);
});
art('parcel',164,()=>{
 drop(()=>path('#b77740','M9 29L50 9L91 29V75L50 94L9 74Z','#b77740',2),4,3);
 path(V(10,52,'#ffe4b4','#ebaf6d'),'M8 28L50 8L92 28L50 50Z');
 path(V(28,92,'#ffd9a0','#d99559'),'M8 28L50 49V94L8 73Z');
 path(X(50,92,'#c47c46','#edb578'),'M50 49L92 28V73L50 94Z');
 path('#fff0c7bd','M23 21L35 15L76 36V52L64 58V42Z M65 15L77 21L36 42L24 36Z');
 line('#925630',2.4,'M69 74L69 65M66 69L69 64L72 66 M80 69V60M77 64L80 59L83 61 M66 79L84 70');
});
function soup(){
 drop(()=>path(R(33,44,47,'#fffefa','#fff2d1','#d6a177'),'M8 48 Q13 90 50 90 Q87 90 92 48Z'),4,3);
 oval('#fffcec',50,47,42,20,'#dca886',1.3);
 oval(V(30,62,'#c04d24','#ff9453','#d74419'),50,47,37,16);
 for(const [x,y] of [[35,44],[23,51],[57,55],[66,43]])oval('#ffdc95',x,y,6,4);
 line('#ab7043',8,'M61 49Q68 33 87 13');line(V(9,45,'#ffe5ac','#d09a6c'),6.5,'M61 48Q68 32 87 12');
 oval('#83aa40',49,45,6,5);oval('#a8cd62',42,40,6,4);
 line('#fff9e2',3,'M19 66 Q25 77 34 79');
}
art('bowl',146,soup);
art('bubble',232,()=>{
 drop(()=>oval(V(6,93,'#fffdf0ab','#fff5e79b','#ffb087','#ed6948'),50,48,42,42,'#fffbef',1.65),4,4);
 oval(R(50,46,42,'#ffefd100','#ffdda100','#ef755349','#fffad3cf'),50,48,41);
 g.save();g.translate(9,9);g.scale(.82,.63);soup();g.restore();
 g.save();g.translate(31,19);g.rotate(-.65);oval('#ffffffca',0,0,9,4);g.restore();
 oval('#ffffffbb',20,31,2.3);line('#fffff5b8',1.7,'M84 60 Q82 68 77 73');
});

art('bike',164,()=>{
 for(const x of [25,78]){
  drop(()=>oval('#49382e',x,74,13,13),2,2);oval(V(65,82,'#fffbe9','#958477'),x,74,8);oval('#615044',x,74,4);
 }
 line('#744721',10,'M22 69H54Q66 69 67 52L71 36L78 74');
 line('#ffc039',6,'M22 68H54Q65 68 66 52L71 36L78 73');
 drop(()=>box(V(45,71,'#ffe87c','#ffc336','#ef8e0b'),6,47,46,24,11,'#a3611c',2),2,2);
 box(V(36,47,'#8a6550','#493023'),22,36,30,10,5);
 box(V(13,39,'#ffe375','#ffb62c'),5,12,30,27,5,'#9b591e',2);
 line('#a45f22',2,'M6 21H34');line('#fff8b7',2,'M10 15H29 M13 55Q20 49 31 51');
 line('#704a32',3,'M60 11L69 33H57');oval('#8b6b4d',60,12,4,6);
 oval('#ffc031',73,31,8,7,'#976028',2);oval('#ffffe7',78,30,3,5);
 path(V(56,68,'#ffe68b','#f29414'),'M63 67Q74 49 92 63Q94 66 89 66Z','#ab5b22',2);
});
art('fire',108,()=>{
 const d='M50 92C17 92 6 62 29 33Q27 48 37 47Q47 33 42 6Q64 16 68 43L76 31C96 58 88 92 50 92Z';
 drop(()=>path(V(8,92,'#f64a1c','#ff8720','#ffca23'),d,'#f25820',3),5,3,'#952c1e9a');
 path(R(51,74,31,'#fffcea','#ffeb62','#ffaf0a'),'M49 88Q21 85 38 58Q43 65 48 64Q58 51 54 38Q87 80 49 88');
 line('#fff5b6',3,'M31 70Q31 79 40 83');
});
art('bolt',90,()=>drop(()=>path(V(8,92,'#fff8a6','#ffdb46','#ffa613'),'M61 6L15 56H45L39 94L84 40H55Z','#de9427',4),2,2));
art('clock',92,()=>{
 box('#63708a',37,4,26,10,4);box('#78849e',44,10,12,10,3);
 oval(R(37,39,52,'#fff','#e2e5f2'),50,55,35,35,'#7885a2',7);
 line('#606c89',6,'M50 32V55L64 58 M74 24L80 17');
});
art('calendar',90,()=>{
 drop(()=>box(V(13,91,'#fff','#faebce'),9,17,82,73,13,'#c19c79',2));
 box(V(13,41,'#ffbc83','#ed6853'),9,15,82,27,8);
 for(const x of [29,71])line('#946d50',8,'M'+x+' 8v17');
 for(const x of [28,50,72])for(const y of [55,73])oval('#cfb497',x,y,6);
});
art('star',110,()=>drop(()=>star(50,49,41,V(7,89,lemon,'#ffde56','#f5a227'),'#ffc349',5),4,3));
art('spark',94,()=>{drop(()=>star(35,51,35,V(10,88,lemon,'#ffcf43','#f0ae22'),'#ffdb62',2,4));star(77,34,20,'#ffe27c','#f7c74d',1,4)});
art('arrow',112,()=>{
 drop(()=>path(V(8,98,'#efffd2','#90faab'),'M23 38L47 10Q50 7 53 10L77 38Q82 44 75 44H62V65Q62 68 58 68H42Q38 68 38 65V44H25Q18 44 23 38Z'),4,4,'#136829a1');
 for(const y of [73,85])drop(()=>box('#aaf6ba',38,y,24,7,3),3,2);
});
for(const [name,base,shine,dark,ribbon] of [
 ['first','#f6be39','#fff4a8','#c77d15','#dc5243'],
 ['second','#b1bac6','#fff','#757886','#88909f'],
 ['third','#df9569','#ffe5bd','#a05533','#c77449']]){
 art(name,128,()=>{
  drop(()=>path(ribbon,'M27 58L12 90L30 86L40 98L52 67L65 98L74 86L90 90L74 58Z'),2,2);
  drop(()=>oval(V(6,77,shine,base,dark),50,41,36,36,dark,1.4),3,2);
  oval(V(14,69,dark,base,shine),50,41,28,28,shine,2);
  oval(R(39,23,47,shine,base,dark),50,42,25);
  line(shine,2,'M25 23Q34 10 50 10');
 });
}
const tint=()=>V(4,92,'#b9926d','#775337');
for(const [name,d] of Object.entries({
 home:'M8 46L50 10L92 46M17 40V82Q17 89 24 89H38V59H62V89H76Q83 89 83 82V40',
 pause:'M34 22V78M66 22V78',
 speaker:'M60 31Q81 50 60 69M74 17Q109 49 74 83',
 muted:'M63 32L91 67M63 67L91 32',
 list:'M26 10H74Q84 10 84 20V89H16V20Q16 10 26 10M33 33H67M33 50H67M33 67H57',
 camera:'M14 21H53Q63 21 63 31V67Q63 78 53 78H14Q7 78 7 69V30Q7 21 14 21M64 41L91 24V76L64 58',
 lock:'M25 46V32C25 -1 75 -1 75 32V46',
})){
 art(name,102,()=>{
  if(name==='speaker'||name==='muted')path(tint(),'M8 37Q8 33 12 33H23L43 14Q49 10 49 18V82Q49 90 43 86L23 67H12Q8 67 8 63Z');
  line(tint(),name==='pause'?16:name==='home'?8:9,d);
  if(name==='lock'){box(tint(),11,41,78,52,10);line('#fff8e8',9,'M50 59V74')}
 });
}
art('gear',110,()=>{
 for(let i=0;i<8;i++){g.save();g.translate(50,50);g.rotate(Math.PI*i/4);box(cocoa,-10,-46,20,19,5);g.restore()}
 oval(tint(),50,50,38);oval('#fffcf2',50,50,17);
});
art('warning',128,()=>{
 drop(()=>path(V(12,90,'#fff198','#ffbf2a','#f49518'),'M42 15Q50 2 58 15L93 77Q99 90 85 90H15Q1 90 7 77Z','#df8a26',2));
 line('#fffcef',9,'M50 36V58M50 73V74');
});
art('check',128,()=>{
 drop(()=>oval(R(34,20,75,'#b2ef92','#6acc55','#3f9c48'),50,48,41,41,'#78b751',1));
 line('white',10,'M28 49L43 64L74 34');
});
art('pin',90,()=>{
 drop(()=>path(V(5,90,'#ffb175','#f16447'),'M50 95C-50 -20 150 -20 50 95Z','#cf6843',2));
 oval('#fffbeb',50,40,15);
});
art('message',104,()=>{
 drop(()=>path(V(15,80,'#8ee3ff','#47a3d4'),'M20 14H80Q95 14 95 30V60Q95 75 80 75H50L25 91L29 75H20Q5 75 5 60V29Q5 14 20 14'));
 for(const x of [28,50,72])oval('#fff',x,45,6);
});
art('talk',582,()=>{
 drop(()=>path(V(7,70,'#fffdf1','#fff6e5'),'M30 7H298Q318 7 318 27V44Q318 64 298 64H164L146 78Q141 81 142 75L144 64H30Q10 64 10 44V27Q10 7 30 7Z'),6,4);
},156,328,88);

art('chevrons',158,()=>{
 for(const [x,alpha] of [[11,.24],[39,.52],[67,.92]]){
  g.globalAlpha=alpha;
  drop(()=>line(V(8,52,'#ffffff','#fff5df'),10,'M'+x+' 11l19 19 -19 19'),3,2,'#43312e7d');
 }
},96,100,60);
art('slipstream',14,()=>{
 path(V(0,100,'#fffdf000','#fffaf495','#ffffffea','#ffffff00'),'M48 0Q-22 74 47 100Q116 74 48 0');
},164);

// Hero plate: fixed native aspect, horizontal warm gradient, soft bevel at
// all four corners. No stretched image or embedded text.
{
 const scale=1.5,W=700,H=266,w=680,h=242,r=32,pad=10;
 const canvas=createCanvas(Math.round(W*scale),Math.round(H*scale)),c=canvas.getContext('2d'),buf=c.createImageData(canvas.width,canvas.height);
 const sdf=(x,y)=>{const dx=Math.abs(x-W/2)-(w/2-r),dy=Math.abs(y-(H-4)/2)-(h/2-r);return r-Math.hypot(Math.max(dx,0),Math.max(dy,0))-Math.min(0,Math.max(dx,dy))};
 for(let j=0;j<canvas.height;j++)for(let i=0;i<canvas.width;i++){
  const x=(i+.5)/scale,y=(j+.5)/scale,d=sdf(x,y),a=Math.max(0,Math.min(1,d*scale+.5)),u=Math.max(0,Math.min(1,(x-10)/680));
  const shadowAlpha=.24*Math.exp(-.5*(Math.min(0,sdf(x,y-5))/4.3)**2),alpha=a+(1-a)*shadowAlpha;
  const v=Math.max(0,Math.min(1,y/H)),nx=sdf(x+.5,y)-sdf(x-.5,y),ny=sdf(x,y+.5)-sdf(x,y-.5);
  let col=ramp([[0,rgb('ffd761')],[.48,rgb('ffb253')],[1,rgb('f3835f')]],u);
  col=mix(col,rgb('ffffff'),.11*(1-v)**2);
  const q=Math.exp(-Math.max(0,d)/3.7),light=.31*nx+.95*ny;
  col=mix(col,light>0?white:rgb('b45e36'),q*(.11+.3*Math.abs(light)));
  col=mix(col,white,.28*Math.exp(-.5*((d-4)/1.8)**2)*Math.max(0,light));
  const color=alpha?mix(rgb('9b6b44'),col,a/alpha):white;
  buf.data.set([...color,Math.round(alpha*255)],(j*canvas.width+i)*4);
 }
 c.putImageData(buf,0,0);sheets.push({name:'refSunset',canvas,border:[0,0,0]});
}
art('refBike',172,()=>{
 const rubber=V(59,95,'#75716c','#3c3a39','#292b2c');
 for(const x of [24,79]){
  drop(()=>oval(rubber,x,78,13,13),3,2,'#594b4070');
  oval(V(64,85,'#e8e7dc','#9faaa9','#616867'),x,78,7.5);
  oval('#475152',x,78,3.5);
 }
 // The body is a smooth, thick side silhouette with no thin black contour.
 drop(()=>path(R(35,48,55,'#fff2ab','#ffce55','#e9a332','#cd8530'),'M9 54Q14 43 30 43H47Q58 43 62 51Q66 60 61 68L54 76H25Q11 74 9 65Z'),3,2);
 path(V(53,77,'#ffe478','#e6a039'),'M39 66H64Q72 66 76 55L82 58Q78 77 65 78H40Z');
 path(R(71,36,45,'#fff3ab','#ffd158','#e6a033'),'M67 29Q73 24 82 32L85 46Q76 50 72 61L65 59Q65 42 67 29Z');
 drop(()=>path(V(59,74,'#ffe698','#f5bc44','#d89835'),'M66 68Q77 55 90 67Q95 72 89 73H69Z'),2,1);
 drop(()=>box(V(34,45,'#77716a','#3d3e3e'),24,33,32,12,6),2,1);
 line('#8c7760',5,'M75 31L69 16H57');oval('#555a5a',58,15,6,3.5);
 oval(R(79,32,10,'#fffef3','#ffe49a','#e4ac42'),83,38,7,6);
 drop(()=>box(V(13,38,'#ffe38d','#f3bb48','#d89c35'),8,10,33,27,6),3,2);
 path(null,'M11 20H39','#ca8f31',2);line('#fff3cf9a',2,'M13 14H35 M13 50Q20 46 38 48');
});
art('chart',160,()=>{
 const bars=[[11,47,20,43,'#f99a79','#d86b50'],[40,29,20,61,'#ffdf77','#dfad32'],[69,10,20,80,'#8ec1bd','#4d9190']];
 for(const [x,y,w,h,a,b] of bars){
  drop(()=>box(V(y,y+h,a,b),x,y,w,h,5,b,1.3),2,2,'#61452752');
  line('#ffffff63',2,'M'+(x+3)+' '+(y+5)+'V'+(y+h-5));
 }
 line('#997e65',3,'M5 94H95');
});
art('helmet',172,()=>{
 // Opaque visor, three-quarter side/rear helmet; no human face.
 drop(()=>oval('#cb9652',49,91,29,5),3,2);
 drop(()=>path(R(38,24,65,'#fff2a2','#ffd554','#efad29','#b77520'),'M10 57Q8 14 44 9Q82 2 90 43L88 70Q84 83 65 85H37Q9 81 10 57Z','#d49b33',2),4,3);
 path(V(26,78,'#637a80','#364b52','#293538'),'M48 28Q81 17 87 43L89 64Q72 78 44 68L39 49Q37 34 48 28Z','#ad761f',2);
 path(null,'M46 36Q61 25 77 30','#d8eef063',4);
 path(V(10,61,'#fff9d1','#f5cc78'),'M19 42Q22 24 35 19L39 23Q27 28 25 46Z');
 box(V(70,88,'#ecb63a','#d28b26'),21,73,47,11,5);
});
art('tea',160,()=>{
 drop(()=>path(V(23,88,'#fff0c9','#e4ad77','#c78b55'),'M19 25H81L73 85Q70 92 51 92Q30 92 27 85Z','#c19768',2),3,2);
 path(V(43,79,'#e3a970','#bc7a48'),'M25 47H75L70 83Q51 90 30 83Z');
 for(const [x,y] of [[40,70],[55,72],[65,67],[46,82],[60,83],[35,81]])oval('#754e42',x,y,4);
 drop(()=>box(V(15,30,'#fffcf5','#e0d4bd'),15,18,70,12,5),2,1);
 line('#efb19a',7,'M64 5L54 23');line('#fff3da99',2,'M61 7L53 21');
 line('#fff7da99',3,'M29 38L34 67');
});
art('routeSafe',158,()=>{
 drop(()=>path(V(6,90,'#b9e6b6','#5ba978','#39885e'),'M50 6L90 17V48Q87 75 50 94Q13 75 10 48V17Z','#438c65',2),3,2);
 line('#fffdf4',9,'M27 49L44 66L74 33');
});
// Pack with gutters so the linear and mip filters never reach an adjacent frame.
const atlas=createCanvas(2048,2048),ctx=atlas.getContext('2d'),frames={};
const skyline=new Uint16Array(2048);
for(const {name,canvas,border} of sheets.sort((a,b)=>b.canvas.height-a.canvas.height)){
 const {width:w,height:h}=canvas;
 let x=0,y=Infinity;
 for(let col=0;col<=2048-w-12;col+=2){
  const bottom=Math.max(...skyline.subarray(col,col+w+12));
  if(bottom<y){x=col;y=bottom}
 }
 skyline.fill(y+h+12,x,x+w+12);
 frames[name]=[x+6,y+6,w,h,...border];ctx.drawImage(canvas,x+6,y+6);
}
const used=Math.max(...skyline);
if(used>atlas.height)throw Error('Atlas overflow: '+used);
console.log(Object.keys(frames).length,'frames, used height',used);
writeFileSync('assets/resources/ui/Clay.png',atlas.toBuffer('image/png'));
writeFileSync('assets/scripts/ClayFrames.ts','// Generated by tools/bake-clay.cjs. Pixel rect, margin and slice insets.\nexport const frames={\n'+Object.entries(frames).map(([name,s])=>'    '+name+':['+s+'],').join('\n')+'\n} as const;\n');
