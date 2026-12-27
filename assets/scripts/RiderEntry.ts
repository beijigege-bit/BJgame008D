import {_decorator,EffectAsset,Camera,Canvas,Color,Component,EventTouch,EventKeyboard,Game,game,Graphics,Input,input,KeyCode,Label,Layers,Node,ResolutionPolicy,Sprite,SpriteFrame,UITransform,view} from 'cc';
import C from './RiderCore';
import {gloss,drawIcon,mould} from './ClayUI';
import type {Tone,Icon} from './ClayUI';
import {RideRun,EventMini} from './RideRun';
import {RiderWorld} from './RiderWorld';
import {DouyinRecorder} from './DouyinRecorder';
import type {RecordResult} from './DouyinRecorder';
import {RiderService} from './RiderService';
const {ccclass}=_decorator;
const W=740,H=1334,UI=Layers.Enum.UI_2D,INK='#5b3a27',CREAM='#fff8e8',GREEN='#378d79',BLUE='#437f9d',YELLOW='#f6bb43';
const TONE_INK:Record<Tone,string>={gold:'#583019',mint:'#104b2e',blue:'#0c3c52',coral:'#602d21',cream:INK,stone:'#655d50'};
type Page='loading'|'lobby'|'run'|'pause'|'event'|'reveal'|'settle'|'settings'|'history'|'gear';
@ccclass('RiderEntry')
export class RiderEntry extends Component {
 @_decorator.property(EffectAsset)
 private clay:EffectAsset|null=null;
 private canvas!:Node;private content!:Node;private modal!:Node;private world!:RiderWorld;
 private service=new RiderService();private recorder!:DouyinRecorder;private page:Page='loading';private run?:RideRun;private mini?:EventMini;private attempt='';private busy=false;private hidden=false;
 private hud?:Label;private clock?:Label;private speed?:Label;private tip?:Label;private bar?:Graphics;private meter?:Label;private pointer?:Graphics;private progressText?:Label;private shareLabel?:Label;private shareShadow?:Label;private shareButton?:Node;private recordLabel?:Label;private down?:{id:number,x:number};private eventFrame?:SpriteFrame;
 private lastDay='';private settlingInput:any;private lastResult:any;
 private get s(){return this.service.state}
 private color(hex:string){return new Color().fromHEX(hex)}
 private nodeAt(p:Node,name:string,x:number,y:number,w:number,h:number){const n=new Node(name);n.layer=UI;p.addChild(n);n.addComponent(UITransform).setContentSize(w,h);n.setPosition(x-W/2,H/2-y,0);return n}
 private panel(p:Node,x:number,y:number,w:number,h:number,fill:string=CREAM,r=28,stroke:string='#fffdf8'){const n=this.nodeAt(p,'Panel',x+w/2,y+h/2,w,h),g=n.addComponent(Graphics);
  g.fillColor=this.color(fill);g.roundRect(-w/2,-h/2,w,h,r);g.fill();if(stroke){g.strokeColor=this.color(stroke);g.lineWidth=3;g.roundRect(-w/2+1.5,-h/2+1.5,w-3,h-3,r);g.stroke()}return n}
 private text(p:Node,str:string,x:number,y:number,w:number,h:number,size=29,hex=INK,bold=false,align=Label.HorizontalAlign.CENTER){const n=this.nodeAt(p,'Text',x+w/2,y+h/2,w,h);const l=n.addComponent(Label);l.string=str;l.fontSize=size;l.lineHeight=Math.round(size*1.25);l.color=this.color(hex);l.isBold=bold;l.horizontalAlign=align;l.verticalAlign=Label.VerticalAlign.CENTER;l.overflow=Label.Overflow.SHRINK;l.enableWrapText=true;return l}
 private shell(p:Node,x:number,y:number,w:number,h:number,style:'outer'|'well'='outer',r=42){
  const n=this.nodeAt(p,style==='outer'?'ClayCard':'ClayWell',x+w/2,y+h/2,w,h);
  mould(n.addComponent(Graphics),w,h,r,style);return n;
 }
 private localLabel(p:Node,txt:string,x:number,y:number,w:number,h:number,size:number,color:string,bold=true){
  const n=new Node('ButtonLabel');n.layer=UI;p.addChild(n);n.addComponent(UITransform).setContentSize(w,h);n.setPosition(x,y,0);
  const l=n.addComponent(Label);l.string=txt;l.fontSize=size;l.lineHeight=Math.round(size*1.15);l.color=this.color(color);l.isBold=bold;
  l.horizontalAlign=Label.HorizontalAlign.CENTER;l.verticalAlign=Label.VerticalAlign.CENTER;l.overflow=Label.Overflow.SHRINK;l.enableWrapText=true;return l;
 }
 // A button moves as one piece including its lettering, and all hit regions
 // share the rendered size. Never stretch an existing bitmap to fit.
 private clayButton(p:Node,txt:string,x:number,y:number,w:number,h:number,tone:Tone,fn?:()=>void,icon?:Icon,size=Math.min(36,h*.43),radius=Math.min(h/2,36)){
  const n=this.nodeAt(p,'ClayAction',x+w/2,y+h/2,w,h);gloss(n.addComponent(Graphics),w,h,tone,radius);
  const shift=icon?22:0,inset=icon?64:18;
  if(icon){const d=new Node('ActionIcon');d.layer=UI;n.addChild(d);d.addComponent(UITransform).setContentSize(50,50);d.setPosition(-w/2+43,1,0);d.setScale(.84,.84,1);drawIcon(d.addComponent(Graphics),icon)}
  const shadow=this.localLabel(n,txt,shift,-1,w-inset,h-12,size,'#fff8d8a5');
  const l=this.localLabel(n,txt,shift,2,w-inset,h-12,size,TONE_INK[tone]);
  if(fn){this.press(n,fn);n.on(Node.EventType.TOUCH_START,()=>n.setScale(.975,.975,1));n.on(Node.EventType.TOUCH_CANCEL,()=>n.setScale(1,1,1));n.on(Node.EventType.TOUCH_END,()=>n.setScale(1,1,1))}
  return {n,l,shadow};
 }
 private box(p:Node,txt:string,x:number,y:number,w:number,h:number,fill:string,fn?:()=>void,white=false){
  const tone:Tone=fill===YELLOW?'gold':fill===BLUE?'blue':white?'mint':fill==='#b7dfba'?'mint':fill==='#eee7d5'?'stone':'cream';
  return this.clayButton(p,txt,x,y,w,h,tone,fn,undefined,Math.min(34,h*.46),h/2)
 }
 private titleCard(txt:string,tone:Tone,y:number,w=430,size=40){
  const x=(W-w)/2;this.candy(this.modal,tone,x,y,w,98,undefined,36);
  this.raised(this.modal,txt,x+14,y+12,w-28,70,size,'#fff8d8a5',TONE_INK[tone]);
 }
 private infoPill(p:Node,txt:string,x:number,y:number,w:number,h:number,hex='#f4dfbb',c=INK,size=23){
  this.panel(p,x,y,w,h,hex,h/2,'#fff8e8');this.text(p,txt,x+8,y+2,w-16,h-4,size,c,true)
 }
  private clear(){this.content.active=true;this.content.destroyAllChildren();this.modal.destroyAllChildren();this.hud=undefined;this.clock=undefined;this.speed=undefined;this.tip=undefined;this.bar=undefined;this.meter=undefined;this.pointer=undefined;this.progressText=undefined;this.shareLabel=undefined;this.shareShadow=undefined;this.shareButton=undefined;this.recordLabel=undefined;}
 private shade(){this.shareButton=undefined;this.shareLabel=undefined;this.shareShadow=undefined;this.recordLabel=undefined;this.modal.destroyAllChildren();this.content.active=false;this.world.hidePreview();const n=this.panel(this.modal,-W,-H,W*3,H*3,'#25202065',0,'');n.on(Node.EventType.TOUCH_START,(e:EventTouch)=>e.propagationStopped=true)}
 private async action(fn:()=>Promise<void>){if(this.busy)return;this.busy=true;try{await fn()}catch(e){this.notice(String((e as Error)?.message||e))}finally{this.busy=false}}
 private notice(msg:string){const n=this.panel(this.modal,48,110,644,88,INK,26,'');const l=this.text(this.modal,msg,62,117,616,74,26,'#ffffff');this.scheduleOnce(()=>{if(n.isValid)n.destroy();if(l.node.isValid)l.node.destroy()},2.5)}
 onLoad(){
  // SHOW_ALL keeps design coordinates consistent across portrait devices; 3D covers additional visible space.
  view.setDesignResolutionSize(W,H,ResolutionPolicy.SHOW_ALL);
  this.world=new RiderWorld(this.node,this.clay);
  this.canvas=new Node('RiderCanvas');this.canvas.layer=UI;this.node.addChild(this.canvas);this.canvas.addComponent(UITransform).setContentSize(W,H);
  const cameraNode=new Node('UICamera');cameraNode.layer=UI;this.canvas.addChild(cameraNode);cameraNode.setPosition(0,0,1000);const cam=cameraNode.addComponent(Camera);cam.projection=Camera.ProjectionType.ORTHO;cam.orthoHeight=H/2;cam.priority=10;cam.visibility=UI;cam.clearFlags=Camera.ClearFlag.DEPTH_ONLY;cam.near=1;cam.far=2000;const canvas=this.canvas.addComponent(Canvas);canvas.cameraComponent=cam;
  this.content=new Node('Content');this.modal=new Node('Modal');for(let n of [this.content,this.modal]){n.layer=UI;this.canvas.addChild(n);n.addComponent(UITransform).setContentSize(W,H)}
  view.on('canvas-resize',this.reframe,this);
  this.recorder=new DouyinRecorder(undefined,(r)=>this.refreshRecording(r));
  input.on(Input.EventType.TOUCH_START,this.touchStart,this);input.on(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.on(Input.EventType.TOUCH_END,this.touchEnd,this);input.on(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);input.on(Input.EventType.KEY_DOWN,this.keyDown,this);input.on(Input.EventType.KEY_UP,this.keyUp,this);
  game.on(Game.EVENT_HIDE,this.onHide,this);game.on(Game.EVENT_SHOW,this.onShow,this);
  this.loading();void this.action(async()=>{await this.service.init();this.lobby()});
 }
 private reframe(){this.world.frame(!!this.run)}
 onDestroy(){view.off('canvas-resize',this.reframe,this);input.off(Input.EventType.TOUCH_START,this.touchStart,this);input.off(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.off(Input.EventType.TOUCH_END,this.touchEnd,this);input.off(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);input.off(Input.EventType.KEY_DOWN,this.keyDown,this);input.off(Input.EventType.KEY_UP,this.keyUp,this);game.off(Game.EVENT_HIDE,this.onHide,this);game.off(Game.EVENT_SHOW,this.onShow,this);this.recorder.dispose();this.studioFrame?.destroy();this.eventFrame?.destroy();this.world.destroy()}
 private onHide(){this.hidden=true;if(this.run)this.run.held=false;if(this.mini)this.mini.held=false;this.down=undefined;this.recorder.hide()}
 private onShow(){this.hidden=false;this.recorder.show();if(this.page==='lobby')this.lobby()}
 private touchStart(e:EventTouch){if(this.page==='run')this.down={id:e.getID(),x:e.getUILocation().x}}
 private touchMove(e:EventTouch){if(this.page!=='run'||!this.down||e.getID()!==this.down.id)return;const d=e.getUILocation().x-this.down.x;if(Math.abs(d)>34){this.run?.shift(d>0?1:-1);this.down.x=e.getUILocation().x}}
 private touchEnd(e:EventTouch){if(this.down?.id===e.getID())this.down=undefined;if(this.run)this.run.held=false;if(this.mini)this.mini.held=false}
 private keyDown(e:EventKeyboard){if(this.page==='run'){if(e.keyCode===KeyCode.ARROW_LEFT||e.keyCode===KeyCode.KEY_A)this.run?.shift(-1);if(e.keyCode===KeyCode.ARROW_RIGHT||e.keyCode===KeyCode.KEY_D)this.run?.shift(1);if(e.keyCode===KeyCode.SPACE&&this.run)this.run.held=true}else if(this.page==='event'&&this.mini&&e.keyCode===KeyCode.SPACE)this.mini.held=true}
 private keyUp(e:EventKeyboard){if(e.keyCode===KeyCode.SPACE){if(this.run)this.run.held=false;if(this.mini)this.mini.held=false}}
 private loading(){
  this.clear();this.page='loading';const p=this.content;
  this.shell(p,64,401,612,510);
  this.icon(p,'bike',370,464,98);
  this.text(p,'今天我是外卖骑手',85,524,570,84,49,INK,true);
  this.shell(p,111,628,518,88,'well',28);
  this.text(p,'正在连接骑手系统…',126,639,488,65,29,'#8d6b4c',true);
  this.clayButton(p,'重试连接',145,779,450,88,'gold',()=>void this.action(async()=>{await this.service.init();this.lobby()}),undefined,32);
 }
 private icon(p:Node,kind:Icon,x:number,y:number,size:number){
  const n=this.nodeAt(p,kind,x,y,50,50);
  n.setScale(size/50,size/50,1);
  drawIcon(n.addComponent(Graphics),kind);
  return n;
 }
 private press(n:Node,fn:()=>void){
  n.on(Node.EventType.TOUCH_START,(e:EventTouch)=>{e.propagationStopped=true});
  n.on(Node.EventType.TOUCH_END,(e:EventTouch)=>{e.propagationStopped=true;fn()});
 }
 private candy(p:Node,tone:Tone,x:number,y:number,w:number,h:number,fn?:()=>void,r=h/2){
  const n=this.nodeAt(p,'Button',x+w/2,y+h/2,w,h);
  gloss(n.addComponent(Graphics),w,h,tone,r);
  if(fn)this.press(n,fn);
  return n;
 }
 private raised(p:Node,txt:string,x:number,y:number,w:number,h:number,size:number,shade='#76432770',color='#fffdf0'){
  this.text(p,txt,x,y+3,w,h,size,shade,true);
  return this.text(p,txt,x,y,w,h,size,color,true);
 }
 private closeCard(y:number){
  this.clayButton(this.modal,'×',606,y,56,56,'cream',()=>this.lobby(),undefined,37,28);
 }
 private lobby(){
  this.clear();this.page='lobby';
  const level=C.gearFor(this.s.xp),p=this.service.pick(),today=C.dayKey(this.service.now());
  this.lastDay=today;this.world.showLobby(level);
  const root=this.content;
  this.press(this.badge(34,63,204,58,23),()=>this.history(today));
  this.icon(root,'calendar',63,92,33);
  this.text(root,'今日 ¥'+C.stats(this.s,today).income,84,67,140,49,25,'#906846',true);
  this.press(this.badge(253,63,57,58),()=>this.settings());
  this.icon(root,'gear',281,92,31);
  this.press(this.badge(325,63,57,58),()=>{
   this.service.recording(!this.s.recording);this.lobby();
   this.notice(this.s.recording?'已开启录屏设置':'已关闭录屏设置');
  });
  this.icon(root,'camera',354,92,31);
  if(!this.s.recording)this.panel(root,340,90,28,4,'#ff6742',2,'').setRotationFromEuler(0,0,45);
  this.candy(root,'gold',164,957,412,132,()=>this.dispatch());
  this.icon(root,'bike',257,1024,78);
  this.raised(root,p.accepted?'继续本单':'开始跑单',302,980,220,80,46);
  this.candy(root,'mint',78,1133,280,132,()=>this.gear(),43);
  this.icon(root,'arrow',143,1198,62);
  this.raised(root,'Lv.'+(level+1),171,1150,152,50,34);
  this.raised(root,'装备成长',170,1197,154,47,27);
  this.candy(root,'blue',382,1133,280,132,()=>this.career(),43);
  this.icon(root,'cup',444,1198,64);
  this.raised(root,'¥'+C.stats(this.s).income,481,1150,148,50,34);
  this.raised(root,'总战绩',478,1197,154,47,27);
 }
 private dispatch(){
  const p=this.service.pick(),info=C.refusalInfo(this.s,this.service.now());
  if(p.accepted){void this.acceptOrder();return}
  this.shade();const root=this.modal;
  this.shell(root,45,340,650,660);this.titleCard('系统派单','gold',294,398,40);this.closeCard(365);
  this.icon(root,'parcel',129,469,86);
  this.text(root,p.order.food,192,420,380,65,43,INK,true,Label.HorizontalAlign.LEFT);
  this.text(root,'订单酬劳',193,483,207,39,24,'#a07c56',true,Label.HorizontalAlign.LEFT);
  this.text(root,'¥'+p.order.fare,444,476,183,50,38,GREEN,true,Label.HorizontalAlign.RIGHT);
  this.shell(root,77,546,586,157,'well',28);
  this.icon(root,'pin',119,582,36);this.icon(root,'pin',119,663,36);
  this.panel(root,117,604,4,34,'#bea27e',2,'');
  this.text(root,p.order.shop,152,557,472,50,29,INK,true,Label.HorizontalAlign.LEFT);
  this.text(root,p.order.place,152,638,472,50,29,INK,true,Label.HorizontalAlign.LEFT);
  this.infoPill(root,p.order.distance+' 米',77,724,162,46,'#dcebd1','#397b56',24);
  this.text(root,p.order.note,254,715,390,64,26,'#886b52',false,Label.HorizontalAlign.LEFT);
  const refuse=C.gearFor(this.s.xp)>0;
  this.clayButton(root,'接单出发',refuse?78:112,808,refuse?374:516,95,'gold',()=>void this.acceptOrder(),'bike',37);
  if(refuse)this.clayButton(root,'拒接 '+info.remaining,470,819,190,74,info.remaining?'cream':'stone',info.remaining?()=>void this.action(async()=>{
   const r=await this.service.command('reject',{assignmentId:p.assignmentId});this.lobby();if(!r.ok)this.notice(r.message)
  }):undefined,undefined,28);
  this.text(root,refuse?'今日剩余拒接 '+info.remaining+' / '+info.limit:'新手骑手 · 完单积累经验解锁拒接条件',88,930,564,45,22,'#947653',true);
 }
 private async acceptOrder(){await this.action(async()=>{if(this.page!=='lobby')return;let p=this.service.pick();if(!p.accepted){const r=await this.service.command('accept',{assignmentId:p.assignmentId});if(!r.ok){this.notice(r.message);return}}
  p=this.service.pick();if(!p.accepted)return;this.run=new RideRun(p,this.s.xp);this.attempt=p.assignmentId+'-'+Date.now();this.world.start(this.run);this.showRun();this.recorder.begin(this.attempt,this.s.recording)})}
 private badge(x:number,y:number,w:number,h:number,r=h/2){
  for(let i=3;i>0;i--){
   this.panel(this.content,x-i,y+i*2,w+i*2,h+i*2,'#60371417',r+i,'');
  }
  return this.panel(this.content,x,y,w,h,CREAM,r,'#fffdf2');
 }
 private symbol(kind:'clock'|'bolt'|'fire',x:number,y:number){
  const g=this.nodeAt(this.content,kind,x,y,50,50).addComponent(Graphics);
  const disk=(c:string,a:number,b:number,r:number)=>{g.fillColor=this.color(c);g.circle(a,b,r);g.fill()};
  const line=(c:string,width:number,...points:number[])=>{
   g.strokeColor=this.color(c);g.lineWidth=width;g.moveTo(points[0],points[1]);
   for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.stroke();
  };
  const poly=(c:string,...points:number[])=>{
   g.fillColor=this.color(c);g.moveTo(points[0],points[1]);
   for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.close();g.fill();
  };
  if(kind==='clock'){
   disk('#718499',0,-1,15);disk('#fffef6',0,-1,12);line('#718499',3,0,8,0,-1,7,-3);
   line('#718499',4,-4,16,4,16);
  }else if(kind==='bolt'){
   poly('#db8324',4,18,-12,-3,-2,-3,-6,-18,13,5,3,5);
   poly('#ffc530',3,16,-10,-2,0,-2,-4,-14,11,4,2,4);
  }else{
   disk('#e9531e',0,-5,18);
   poly('#e9531e',-18,-5,-15,10,-9,5,-3,26,10,10,13,3,16,9,18,-5);
   disk('#ffb529',0,-6,14);
   poly('#ffb529',-14,-6,-12,4,-8,1,-3,19,6,8,10,-1,13,3,14,-6);
   disk('#fff3a5',0,-10,8);poly('#fff3a5',-8,-10,2,4,8,-10);
  }
 }
 private showRun(){
  this.clear();this.world.hidePreview();this.page='run';
  const root=this.content;
  this.press(this.badge(34,60,57,57),()=>this.pause(true));
  this.icon(root,'home',62,88,31);
  this.box(root,'',107,60,57,57,CREAM,()=>this.pause());
  for(const x of [125,139])this.panel(root,x,77,7,22,'#906645',3,'');
  this.recordLabel=this.text(root,'',181,69,305,40,20,INK,true,Label.HorizontalAlign.LEFT);
  this.badge(33,154,105,105);
  this.panel(root,39,160,93,93,'#ff9260',46,'#ffddae');
  this.icon(root,'bowl',86,191,55);
  this.hud=this.text(root,'',43,208,86,38,24,'#fffcf1',true);
  this.meter=this.text(root,'',151,147,208,42,29,INK,true,Label.HorizontalAlign.LEFT);
  this.icon(root,'bike',381,168,45);
  this.badge(151,193,308,20,10);
  this.bar=this.nodeAt(root,'Progress',305,203,302,15).addComponent(Graphics);
  this.badge(151,226,102,39);this.symbol('clock',172,246);
  this.clock=this.text(root,'',189,227,61,37,19,INK,true);
  this.badge(263,226,80,39);this.icon(root,'coin',282,246,24);
  this.text(root,'¥'+this.run!.order.fare,294,227,45,37,19,INK,true);
  this.badge(353,226,114,39);this.symbol('bolt',372,245);
  this.speed=this.text(root,'',386,227,77,37,18,INK,true);
  this.badge(382,306,323,54,19);
  this.icon(root,'star',411,333,28);
  this.tip=this.text(root,'左右滑动切道 · 松手稳餐',428,307,267,51,22,INK,true);
  this.box(root,'‹',47,1162,80,80,CREAM,()=>this.run?.shift(-1));
  this.box(root,'›',613,1162,80,80,CREAM,()=>this.run?.shift(1));
  const b=this.candy(root,'coral',188,1144,364,116);
  this.symbol('fire',264,1200);
  this.raised(root,'按住加速',285,1167,196,66,37);
  b.on(Node.EventType.TOUCH_START,(e:EventTouch)=>{if(this.run)this.run.held=true;this.touchStart(e)});
  b.on(Node.EventType.TOUCH_MOVE,this.touchMove,this);b.on(Node.EventType.TOUCH_END,this.touchEnd,this);b.on(Node.EventType.TOUCH_CANCEL,this.touchEnd,this);
  this.text(this.content,'游戏模拟 · 遵守现实交通规则',30,1280,680,32,20,'#fff8e8',true);
  this.refreshHUD();this.refreshRecording(this.recorder.state());
 }
 private refreshHUD(){
  const r=this.run;if(!r||!this.hud||!this.bar||!this.meter||!this.clock||!this.speed)return;
  this.hud.string=Math.round(r.quality)+'%';
  this.clock.string=Math.max(0,r.time).toFixed(1)+'s';
  this.speed.string=Math.round(r.speed)+' km/h';
  this.meter.string=Math.floor(r.distance)+' / '+r.order.distance+' m';
  const g=this.bar;g.clear();g.fillColor=this.color('#ebddc6');g.roundRect(-151,-7,302,14,7);g.fill();
  const width=302*r.distance/r.order.distance;
  if(width>0){
   g.fillColor=this.color('#f5a32a');g.roundRect(-151,-7,width,14,Math.min(7,width/2));g.fill();
   g.fillColor=this.color('#ffd765');g.roundRect(-151,-3,width,10,Math.min(5,width/2));g.fill();
  }
  if(this.tip){
   const ahead=r.obstacles.find(o=>!o.hit&&o.lane===r.lane&&o.at>r.distance&&o.at-r.distance<38);
   this.tip.string=ahead?(ahead.type==='bump'?'前方减速带 · 松手慢行':'前方有障碍 · 滑动切道'):r.message||'左右滑动切道 · 松手稳餐';
  }
 }
 private pause(home=false){
  if(!this.run)return;this.run.held=false;this.page='pause';this.shade();const p=this.modal;
  this.shell(p,48,385,644,592);this.titleCard(home?'返回大厅？':'配送暂停','gold',341,416,40);
  this.icon(p,home?'home':'pause',370,485,88);
  this.shell(p,86,542,568,105,'well',25);
  this.text(p,this.run.order.food+' · '+this.run.order.place,100,550,540,47,29,INK,true);
  this.text(p,'已配送 '+Math.floor(this.run.distance)+' / '+this.run.order.distance+' 米',100,597,540,38,24,GREEN,true);
  this.text(p,'返回大厅仍会保留当前订单。',85,672,570,56,27,'#8e7054');
  this.clayButton(p,'继续配送',100,751,540,89,home?'cream':'gold',()=>this.showRun(),'bike',33);
  this.clayButton(p,'返回大厅',100,864,540,76,home?'gold':'cream',()=>{this.recorder.finish(this.attempt);this.run=undefined;this.lobby()},'home',30);
 }
 // Real event prop studio renders the same rounded clay materials as the city;
 // no face-forward legacy illustrations are displayed.
 private eventStage(e:any,x:number,y:number,w:number,reveal=false){
  const h=w*480/832;this.shell(this.modal,x-7,y-7,w+14,h+14,'well',34);
  this.panel(this.modal,x,y,w,h,'#f7e4c8',29,'#fffdf0');
  const n=this.nodeAt(this.modal,'EventStudio',x+w/2,y+h/2,w,h),sp=n.addComponent(Sprite);sp.sizeMode=Sprite.SizeMode.CUSTOM;
  const texture=this.world.inspectEvent(e.id,reveal);
  if(!this.eventFrame){this.eventFrame=new SpriteFrame();this.eventFrame.texture=texture}
  else if(this.eventFrame.texture!==texture)this.eventFrame.texture=texture;
  sp.spriteFrame=this.eventFrame;n.getComponent(UITransform)!.setContentSize(w,h);
 }
 private event(){
  if(!this.run)return;this.page='event';this.run.held=false;this.shade();const e=this.run.event,p=this.modal;
  this.shell(p,38,173,664,1048);this.titleCard(e.title,'gold',124,480,41);
  this.icon(p,'spark',115,173,48);this.icon(p,'spark',625,173,39);
  const mode=e.kind==='choice'?'选择应对':e.kind==='timing'?'时机挑战':'平稳挑战';
  this.infoPill(p,'本单奇遇 · '+mode,180,230,380,46,'#f3ddb3','#956837',23);
  this.eventStage(e,77,293,586);
  this.shell(p,72,648,596,104,'well',28);
  this.icon(p,'message',108,700,45);
  this.text(p,e.hook,145,657,504,85,29,INK,true,Label.HorizontalAlign.LEFT);
  this.text(p,e.prompt,78,770,584,75,27,'#8f6c4d',true);
  if(e.kind==='choice'){
   e.options.forEach((o:string,i:number)=>{
    const y=853+i*104;
    this.clayButton(p,o,83,y,574,83,'cream',()=>this.resolve(i===e.correct),undefined,31,29);
    this.infoPill(p,String(i+1),95,y+18,48,48,'#f5c97b','#85522f',23);
   });
  }else{
   this.mini=new EventMini(e.kind);
   this.shell(p,75,861,590,72,'well',26);
   this.pointer=this.nodeAt(p,'Timing',370,897,554,42).addComponent(Graphics);
   this.progressText=this.text(p,'',78,944,584,65,28);
   const btn=this.clayButton(p,e.kind==='timing'?'安全确认':'长按校正 · 松手回弹',83,1025,574,92,'mint',e.kind==='timing'?()=>this.resolve(!!this.mini?.timingOK()):undefined,e.kind==='timing'?'check':'bowl',34);
   if(e.kind==='balance'){
    btn.n.on(Node.EventType.TOUCH_START,(ev:EventTouch)=>{ev.propagationStopped=true;btn.n.setScale(.98,.98,1);if(this.mini)this.mini.held=true});
    const up=()=>{btn.n.setScale(1,1,1);if(this.mini)this.mini.held=false};btn.n.on(Node.EventType.TOUCH_END,up);btn.n.on(Node.EventType.TOUCH_CANCEL,up);
   }
  }
  this.text(p,'安全送达，才是真正的快！',95,1170,550,36,22,'#9e7c56',true);
 }
 private resolve(ok:boolean){
  if(this.page!=='event'||!this.run?.resolve(ok))return;this.page='reveal';this.mini=undefined;this.pointer=undefined;this.progressText=undefined;this.recorder.mark(this.attempt);this.shade();const e=this.run.event,p=this.modal;
  this.shell(p,39,180,662,1007);this.titleCard(ok?'神反转！':'稳住 · 安全第一',ok?'mint':'coral',132,508,39);
  this.icon(p,ok?'star':'warning',103,181,59);if(ok)this.icon(p,'spark',632,170,47);
  this.text(p,e.title,70,248,600,65,42,INK,true);
  this.eventStage(e,77,325,586,true);
  this.shell(p,72,684,596,155,'well',30);this.icon(p,ok?'check':'warning',114,761,57);
  this.text(p,ok?e.good:e.bad,151,697,493,128,32,INK,true,Label.HorizontalAlign.LEFT);
  if(ok){
   this.panel(p,77,869,586,79,'#e3eed3',29,'#fffdf2');this.icon(p,'cup',118,909,48);
   this.text(p,'获得称号 · '+e.tag,151,877,490,64,27,'#3b8759',true,Label.HorizontalAlign.LEFT);
  }else{
   this.infoPill(p,'调整状态，继续完成本单',95,880,550,61,'#f1dfbc','#8d6b4c',27);
  }
  this.clayButton(p,'继续配送',85,1002,570,104,'gold',()=>this.showRun(),'bike',39);
  this.text(p,'下一段路也要平安出发',95,1120,550,43,22,'#9e7c56',true);
 }
 private finish(complete:boolean){
  if(this.page!=='run'||!this.run)return;this.page='settle';this.run.held=false;this.settlingInput=this.run.result(complete);this.shade();const p=this.modal;
  this.shell(p,60,449,620,415);this.titleCard('结算中','blue',404,360,40);
  this.icon(p,'list',370,561,85);this.text(p,'正在生成配送小票',82,623,576,75,35,INK,true);
  this.clayButton(p,'重试结算',110,741,520,85,'gold',()=>void this.finishRequest(),undefined,32);void this.finishRequest();
 }
 private async finishRequest(){await this.action(async()=>{const old=C.gearFor(this.s.xp);const result=await this.service.settle(this.settlingInput);this.lastResult=result;this.receipt(result,C.gearFor(this.s.xp)>old);const attempt=this.attempt;this.scheduleOnce(()=>this.recorder.finish(attempt),1.1)})}
 private receipt(r:any,unlocked:boolean){
  this.page='settle';this.shade();const p=this.modal;
  this.shell(p,38,174,664,1050);this.titleCard('骑手配送小票','blue',124,486,39);
  this.icon(p,r.complete?'check':'warning',120,270,70);
  this.text(p,r.complete?'送达成功！':'本单已结束',168,238,484,63,47,INK,true,Label.HorizontalAlign.LEFT);
  this.text(p,r.food+' · '+r.place,169,303,470,52,26,'#946f50',false,Label.HorizontalAlign.LEFT);
  this.panel(p,71,375,598,184,'#ead4ac',32,'#fffcee');
  this.panel(p,78,382,584,170,'#fff4d9',29,'#fffdf3');
  this.icon(p,'coin',150,469,96);
  this.text(p,'本单模拟净收入',217,392,400,48,26,'#9a723e',true,Label.HorizontalAlign.LEFT);
  this.text(p,'¥ '+r.income,211,437,412,97,74,r.income>=0?GREEN:'#c46440',true,Label.HorizontalAlign.LEFT);
  const data=[
   ['coin','配送收入','¥ '+r.gross,'#a97731'],
   ['warning','模拟扣减','-¥ '+r.penalty,'#c46d4e'],
   ['star','骑手经验','+'+r.xp+' EXP','#398965'],
   ['bowl','餐品完整',r.quality+'%','#438cb0'],
  ];
  data.forEach(([icon,caption,val,color],i)=>{const x=71+i%2*303,y=577+Math.floor(i/2)*102;
   this.shell(p,x,y,295,92,'well',23);this.icon(p,icon as Icon,x+43,y+46,51);
   this.text(p,caption,x+80,y+7,206,34,23,'#967456',true,Label.HorizontalAlign.LEFT);
   this.text(p,val,x+80,y+39,206,44,32,color,true,Label.HorizontalAlign.LEFT);
  });
  const summary=unlocked?'装备升级 · '+C.GEAR[C.gearFor(this.s.xp)].name:r.tag||'安全送达比什么都重要';
  this.infoPill(p,summary,75,795,590,58,unlocked?'#d3ebc8':'#f4dfbb',unlocked?'#397f57':'#89613e',27);
  this.text(p,'今日累计完成 '+C.stats(this.s,C.dayKey(this.service.now())).orders+' 单',76,862,588,42,25,'#88694f',true);
  const sh=this.clayButton(p,'发布本单视频',84,916,572,88,'blue',()=>{if(this.recorder.state().state==='ready')this.recorder.share(this.attempt,'今天我是外卖骑手 · '+(r.eventTitle||'今日骑手'))},'camera',32);
  this.shareButton=sh.n;this.shareLabel=sh.l;this.shareShadow=sh.shadow;
  this.recordLabel=this.text(p,'',82,1011,576,50,22,'#98744e',true);
  this.clayButton(p,'再跑一单',84,1082,572,101,'gold',()=>{this.recorder.finish(this.attempt);this.run=undefined;this.lobby()},'bike',42);
  this.refreshRecording(this.recorder.state());
 }
 private refreshRecording(r:RecordResult){
  const valid=r.roundId===this.attempt,ready=valid&&r.state==='ready';
  if(this.shareLabel&&this.page==='settle'){
   const title=ready?'发布本单视频':r.state==='unsupported'?'抖音录屏分享':r.state==='error'?'本单录屏不可用':r.state==='short'?'本单录屏过短':'正在等待有效录屏';
   this.shareLabel.string=title;if(this.shareShadow)this.shareShadow.string=title;
   this.shareButton?.setScale(ready?1:.98,ready?1:.98,1);
  }
  if(this.recordLabel)this.recordLabel.string=r.state==='unsupported'?(this.page==='run'?'':'当前环境非抖音录屏端'):valid?(r.message||({recording:'正在录屏',starting:'正在启动录屏',ready:'录屏就绪 · 由你主动发布',stopping:'正在保存',processing:'正在剪辑高光',sharing:'发布器已打开',short:'本次录制时间太短',error:'本单未取得有效视频'} as any)[r.state]||''):'本单未录制';
 }
 private settings(){
  this.page='settings';this.shade();const p=this.modal,level=C.gearFor(this.s.xp),info=C.refusalInfo(this.s,this.service.now()),draft={...C.dispatchState(this.s).settings};
  this.shell(p,40,214,660,985);this.titleCard('接单条件','mint',164,440,40);this.closeCard(242);
  this.shell(p,72,299,596,108,'well',30);
  this.icon(p,'gear',120,353,52);
  this.text(p,'系统自动派单',166,308,314,47,30,INK,true,Label.HorizontalAlign.LEFT);
  this.text(p,'每日可拒接',166,357,227,41,24,'#94724f',false,Label.HorizontalAlign.LEFT);
  this.infoPill(p,info.remaining+' / '+info.limit,480,326,164,54,'#d8ebcf','#43865a',28);
  const specs=[
   ['distance','配送距离',['不限','短途','长途'],['any','near','far'],'pin'],
   ['food','餐品类型',['不限','稳妥餐品','汤饮'],['any','stable','liquid'],'bowl'],
   ['reward','订单酬劳',['不限','高酬'],['any','high'],'coin']
  ] as const;
  specs.forEach(([key,name,labels,values,icon],i)=>{
   const y=425+i*180,locked=i>=level;
   this.shell(p,72,y,596,163,'well',26);
   this.icon(p,icon,106,y+35,37);
   this.text(p,name,132,y+9,209,49,28,INK,true,Label.HorizontalAlign.LEFT);
   if(locked){
    this.icon(p,'lock',415,y+35,29);
    this.text(p,C.GEAR[i+1].name+' 解锁',437,y+10,212,48,23,'#a48c73',true,Label.HorizontalAlign.RIGHT);
   }else this.infoPill(p,'已解锁',515,y+12,130,42,'#d9edcf','#448959',22);
   const gap=10,ox=88,bw=(564-gap*(labels.length-1))/labels.length;
   labels.forEach((label,j)=>{
    const selected=draft[key]===values[j];
    this.clayButton(p,label,ox+j*(bw+gap),y+75,bw,69,locked?'stone':selected?'mint':'cream',
     locked?undefined:()=>void this.action(async()=>{draft[key]=values[j];const r=await this.service.command('preferences',{preferences:draft});this.settings();if(!r.ok)this.notice(r.message)}),undefined,26,23);
   });
  });
  this.text(p,'条件只影响下一单 · 凌晨5点刷新拒接次数',75,986,590,60,24,'#907153',true);
  this.clayButton(p,'完成设置',91,1080,558,91,'gold',()=>this.lobby(),'check',35);
 }
 private studioFrame?:SpriteFrame;
 private gear(selected=C.gearFor(this.s.xp)){
  this.page='gear';this.shade();
  const root=this.modal,level=C.gearFor(this.s.xp),g=C.GEAR[selected],next=C.GEAR[level+1];
  this.shell(root,58,256,624,938,'outer',48);
  this.candy(root,'mint',186,177,368,143,undefined,43);
  this.raised(root,'装备成长 · Lv.'+(selected+1),200,193,340,45,31,'#256c40','#fff4ad');
  this.raised(root,g.name,195,235,350,65,46,'#256c40','#ffe98b');
  this.icon(root,'star',173,251,58);this.icon(root,'star',565,209,38);
  this.closeCard(276);
  this.shell(root,100,347,540,318,'well',36);
  this.panel(root,111,355,518,302,'#ffefd1',34,'');
  const preview=this.nodeAt(root,'Studio',370,491,505,292);
  const sp=preview.addComponent(Sprite);
  sp.sizeMode=Sprite.SizeMode.CUSTOM;
  const texture=this.world.inspect(selected);
  if(!this.studioFrame){
   this.studioFrame=new SpriteFrame();
   this.studioFrame.texture=texture;
  }
  sp.spriteFrame=this.studioFrame;
  preview.getComponent(UITransform)!.setContentSize(505,292);
  if(selected>0)this.box(root,'‹',115,462,57,60,CREAM,()=>this.gear(selected-1));
  if(selected<C.GEAR.length-1)this.box(root,'›',568,462,57,60,CREAM,()=>this.gear(selected+1));
  this.panel(root,132,626,476,56,'#fffaf0',28,'#f4e1bf');
  this.text(root,g.model+' · '+g.bag+(selected>level?'  '+g.xp+' XP 解锁':selected===level?'  已装备':'  已解锁'),140,629,460,48,23,INK,true);
  const xp=this.s.xp,target=next?.xp;
  this.panel(root,109,710,522,65,'#e8d3af',32,'#fffefa');
  const width=508*(target?xp/target:1);
  if(width>0)this.panel(root,116,717,width,51,'#50c572',Math.min(25,width/2),'');
  this.text(root,target?'经验 '+xp+' / '+target+' · 下一级 '+next.name:'经验 '+xp+' · 已满级',116,714,508,55,24,INK,true);
  for(let i=0;i<2;i++){
   const x=106+272*i,c=i?'#ea8655':'#43b473';
   this.panel(root,x,801,251,209,c,33,'');
   this.panel(root,x+8,808,235,191,'#fffaf0',28);
   this.icon(root,i?'coin':'parcel',x+126,850,69);
   this.text(root,i?'扣减倍率':'餐损减免',x+9,889,233,42,26,INK,true);
   this.text(root,i?g.risk+'×':Math.round(g.steady*100)+'%',x+8,931,235,56,43,c,true);
  }
  this.candy(root,'mint',167,1051,406,98,()=>this.lobby());
  this.raised(root,'返回大厅',175,1065,390,65,35);
  this.text(root,next?'经验达标后自动升级换装':'已解锁全部装备',128,1152,484,32,20,'#85644c');
 }
 private career(tab=0){
  this.page='history';this.shade();
  const root=this.modal,stats=C.stats(this.s);
  this.shell(root,52,331,636,896,'outer',47);
  this.icon(root,'cup',370,211,148);
  this.icon(root,'star',269,207,42);this.icon(root,'star',479,223,35);
  this.candy(root,'blue',145,275,450,108,undefined,34);
  this.raised(root,'生涯总战绩',158,293,424,67,40);
  this.closeCard(353);
  this.panel(root,89,419,562,176,'#fffdf6',26,'#f2dfbe');
  const values=['¥'+stats.income,stats.orders+'单',(this.s.bestStreak||0)+'连单'];
  for(let i=0;i<3;i++){
   const x=91+i*186;
   if(i)this.panel(root,x,443,2,125,'#eadac1',1,'');
   this.icon(root,(['coin','parcel','bowl'] as const)[i],x+92,457,57);
   this.text(root,['总战绩','累计完单','最长零洒'][i],x,489,184,41,23,'#936f4e',true);
   this.text(root,values[i],x+3,526,179,53,32,INK,true);
  }
  const tabs=['单笔收入','送餐最稳','最远配送'];
  tabs.forEach((t,i)=>{
   const x=88+i*192;
   if(tab===i){this.candy(root,'blue',x,627,179,67);this.raised(root,t,x,637,179,45,24)}
   else this.box(root,t,x,629,179,60,CREAM,()=>this.career(i));
  });
  const key=['income','quality','distance'][tab];
  const rows=this.s.ledger.filter((r:any)=>r.complete).sort((a:any,b:any)=>b[key]-a[key]||b.at-a.at).slice(0,3);
  if(!rows.length){
   this.icon(root,'parcel',370,811,100);
   this.text(root,'完成第一单，留下你的配送纪录',102,885,536,64,27,'#946d49',true);
  }
  rows.forEach((r:any,i:number)=>{
   const y=723+i*106;
   this.panel(root,90,y,560,91,'#fffdf5',24,'#f3dfbf');
   this.panel(root,110,y+17,55,55,['#ffca4f','#c8d3dd','#eaaa73'][i],27,'#ffefd6');
   this.text(root,String(i+1),112,y+19,51,50,29,INK,true);
   this.text(root,r.food,184,y+6,300,46,26,INK,true,Label.HorizontalAlign.LEFT);
   this.text(root,r.day,185,y+48,296,34,20,'#9b785b',false,Label.HorizontalAlign.LEFT);
   this.text(root,['¥'+r.income,r.quality+'%',r.distance+'m'][tab],480,y+12,148,67,28,INK,true,Label.HorizontalAlign.RIGHT);
  });
  this.candy(root,'gold',95,1062,550,106,()=>this.history());
  this.raised(root,'骑手日志   ›',107,1080,526,65,33);
 }
 private history(day:string|null=C.dayKey(this.service.now()),index=0){
  this.page='history';this.shade();const p=this.modal;
  const today=C.dayKey(this.service.now());
  const days=[...new Set([today,...this.s.ledger.map((r:any)=>r.day),...C.dispatchState(this.s).refusals.map((r:any)=>r.day)])].sort().reverse(),st=C.stats(this.s,day);
  this.shell(p,38,160,664,1066);this.titleCard('骑手日志','blue',111,436,42);
  this.icon(p,'list',109,174,55);this.closeCard(186);
  this.clayButton(p,'按日记录',70,256,292,72,day?'blue':'cream',()=>this.history(today),'calendar',28,27);
  this.clayButton(p,'全部记录',378,256,292,72,day?'cream':'blue',()=>this.history(null),'list',28,27);
  this.shell(p,72,346,596,66,'well',27);
  this.text(p,day===today?'今日 · '+today:day||'全部日期',155,352,430,53,28,INK,true);
  if(day){
   const i=days.indexOf(day);this.clayButton(p,'‹',78,352,58,54,i<days.length-1?'cream':'stone',i<days.length-1?()=>this.history(days[i+1] as string):undefined,undefined,34,27);
   this.clayButton(p,'›',604,352,58,54,i>0?'cream':'stone',i>0?()=>this.history(days[i-1] as string):undefined,undefined,34,27);
  }
  this.panel(p,72,431,596,196,'#ead4ab',31,'#fffdf1');this.panel(p,79,439,582,180,'#fff5dc',28,'');
  this.icon(p,'coin',118,480,66);
  this.text(p,'模拟净收入',166,449,280,43,25,'#96714d',true,Label.HorizontalAlign.LEFT);
  this.text(p,'¥ '+st.income,166,486,470,70,49,st.income>=0?GREEN:'#c46d4e',true,Label.HorizontalAlign.LEFT);
  const vals=[st.orders+' 单',st.distance+'m',st.exp+' EXP'];
  vals.forEach((v,i)=>{const x=84+i*190;if(i)this.panel(p,x,568,2,34,'#d9bd94',1,'');this.text(p,v,x+3,565,184,40,26,INK,true)});
  this.text(p,'模拟扣减 ¥'+st.penalty+'   ·   拒接 '+st.refused+' 次',78,642,584,43,25,'#946e4b',true);
  const rows=[...this.s.ledger.map((r:any)=>({...r,kind:'settle'})),...C.dispatchState(this.s).refusals.map((r:any)=>({...r,kind:'reject'}))].filter(r=>!day||r.day===day).sort((a,b)=>b.at-a.at);
  const maxPage=Math.max(0,Math.ceil(rows.length/4)-1);index=Math.min(index,maxPage);
  const page=rows.slice(index*4,index*4+4);
  if(!page.length){
   this.shell(p,72,698,596,292,'well',27);
   this.icon(p,'parcel',370,787,95);this.text(p,'暂无记录',100,850,540,58,35,INK,true);
   this.text(p,'跑完第一单，就能在这里看到战绩。',101,916,538,51,25,'#947452');
  }
  page.forEach((r,i)=>{
   const y=699+i*75;
   this.shell(p,72,y,596,69,'well',19);
   this.icon(p,r.kind==='reject'?'warning':r.complete?'check':'list',105,y+34,34);
   this.text(p,r.food,134,y+3,300,36,25,INK,true,Label.HorizontalAlign.LEFT);
   this.text(p,day?r.place:r.day+' · '+r.place,135,y+38,306,27,19,'#9a7a5a',false,Label.HorizontalAlign.LEFT);
   const status=r.kind==='reject'?'拒接':r.complete?'¥'+r.income:'未完成';
   this.text(p,status,470,y+8,178,55,27,r.kind==='reject'||!r.complete?'#b47950':GREEN,true,Label.HorizontalAlign.RIGHT);
  });
  this.clayButton(p,'上一页',72,1015,185,64,index>0?'cream':'stone',index>0?()=>this.history(day,index-1):undefined,undefined,25,24);
  this.text(p,(index+1)+' / '+(maxPage+1),267,1018,206,59,25,'#9b7854',true);
  this.clayButton(p,'下一页',483,1015,185,64,index<maxPage?'cream':'stone',index<maxPage?()=>this.history(day,index+1):undefined,undefined,25,24);
  this.clayButton(p,'返回大厅',84,1102,572,88,'gold',()=>this.lobby(),'home',34);
 }
 update(dt:number){if(this.hidden)return;this.world.animate(dt,this.run);if(this.page==='lobby'&&!this.busy&&this.lastDay!==C.dayKey(this.service.now()))this.lobby();
  if(this.page==='run'&&this.run){const k=this.run.tick(dt);this.world.update(this.run);this.refreshHUD();if(k==='event')this.event();else if(k==='complete'||k==='failed')this.finish(k==='complete')}
  else if(this.page==='event'&&this.mini&&this.pointer){const v=this.mini,m=v.step(Math.min(.1,dt)),g=this.pointer;g.clear();g.fillColor=this.color('#c8a77e');g.roundRect(-277,-21,554,42,21);g.fill();g.fillColor=this.color('#e4d2b4');g.roundRect(-273,-17,546,34,17);g.fill();const span=v.kind==='timing' ? .24 : .42;g.fillColor=this.color('#42b874');g.roundRect(-273*span,-17,546*span,34,12);g.fill();g.fillColor=this.color('#99e4aa');g.roundRect(-273*span+3,7,546*span-6,7,3.5);g.fill();const needle=-265+530*v.value;g.fillColor=this.color('#a96d37');g.circle(needle,-2,17);g.fill();g.fillColor=this.color('#ffc64d');g.circle(needle,1,15);g.fill();g.fillColor=this.color('#fff2ac');g.circle(needle-4,6,5);g.fill();if(this.progressText)this.progressText.string=v.kind==='timing'?'绿色区域内安全确认':'稳定时间 '+v.stable.toFixed(1)+' / 3 秒';if(m!==null)this.resolve(m)}
 }
}
