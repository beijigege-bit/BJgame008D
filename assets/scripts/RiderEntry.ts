import {_decorator,EffectAsset,Camera,Canvas,Color,Component,EventTouch,EventKeyboard,Game,game,Graphics,Input,input,KeyCode,Label,Layers,Node,resources,ResolutionPolicy,Sprite,SpriteFrame,Texture2D,UITransform,Vec3,view} from 'cc';
import C from './RiderCore';
import {gloss,drawIcon} from './ClayUI';
import type {Tone,Icon} from './ClayUI';
import {RideRun,EventMini} from './RideRun';
import {RiderWorld} from './RiderWorld';
import {DouyinRecorder} from './DouyinRecorder';
import type {RecordResult} from './DouyinRecorder';
import {RiderService} from './RiderService';
const {ccclass}=_decorator;
const W=740,H=1334,UI=Layers.Enum.UI_2D,INK='#5b3a27',CREAM='#fff8e8',GREEN='#378d79',BLUE='#437f9d',YELLOW='#f6bb43';
type Page='loading'|'lobby'|'run'|'pause'|'event'|'reveal'|'settle'|'settings'|'history'|'gear';
@ccclass('RiderEntry')
export class RiderEntry extends Component {
 @_decorator.property(EffectAsset)
 private clay:EffectAsset|null=null;
 private canvas!:Node;private content!:Node;private modal!:Node;private world!:RiderWorld;
 private service=new RiderService();private recorder!:DouyinRecorder;private page:Page='loading';private run?:RideRun;private mini?:EventMini;private attempt='';private busy=false;private hidden=false;
 private hud?:Label;private clock?:Label;private speed?:Label;private tip?:Label;private bar?:Graphics;private meter?:Label;private pointer?:Graphics;private progressText?:Label;private shareLabel?:Label;private shareButton?:Node;private recordLabel?:Label;private down?:{id:number,x:number};private frames=new Map<string,SpriteFrame>();
 private lastDay='';private settlingInput:any;private lastResult:any;
 private get s(){return this.service.state}
 private color(hex:string){return new Color().fromHEX(hex)}
 private nodeAt(p:Node,name:string,x:number,y:number,w:number,h:number){const n=new Node(name);n.layer=UI;p.addChild(n);n.addComponent(UITransform).setContentSize(w,h);n.setPosition(x-W/2,H/2-y,0);return n}
 private panel(p:Node,x:number,y:number,w:number,h:number,fill:string=CREAM,r=28,stroke:string='#fffdf8'){const n=this.nodeAt(p,'Panel',x+w/2,y+h/2,w,h),g=n.addComponent(Graphics);
  g.fillColor=this.color(fill);g.roundRect(-w/2,-h/2,w,h,r);g.fill();if(stroke){g.strokeColor=this.color(stroke);g.lineWidth=3;g.roundRect(-w/2+1.5,-h/2+1.5,w-3,h-3,r);g.stroke()}return n}
 private text(p:Node,str:string,x:number,y:number,w:number,h:number,size=29,hex=INK,bold=false,align=Label.HorizontalAlign.CENTER){const n=this.nodeAt(p,'Text',x+w/2,y+h/2,w,h);const l=n.addComponent(Label);l.string=str;l.fontSize=size;l.lineHeight=Math.round(size*1.25);l.color=this.color(hex);l.isBold=bold;l.horizontalAlign=align;l.verticalAlign=Label.VerticalAlign.CENTER;l.overflow=Label.Overflow.SHRINK;l.enableWrapText=true;return l}
 private box(p:Node,txt:string,x:number,y:number,w:number,h:number,fill:string,fn?:()=>void,white=false){
  this.panel(p,x,y+6,w,h,'#a98655',h/2,'');const n=this.panel(p,x,y,w,h,fill,h/2,'#fff5d9');const l=this.text(p,txt,x+12,y+4,w-24,h-8,Math.min(34,h*.46),white?'#fffdf4':INK,true);
  if(fn){n.on(Node.EventType.TOUCH_END,(e:EventTouch)=>{e.propagationStopped=true;fn()});n.on(Node.EventType.TOUCH_START,(e:EventTouch)=>{e.propagationStopped=true;n.setScale(.975,.975,1)});n.on(Node.EventType.TOUCH_CANCEL,()=>n.setScale(1,1,1));n.on(Node.EventType.TOUCH_END,()=>n.setScale(1,1,1))}
  return {n,l}
 }
  private clear(){this.content.active=true;this.content.destroyAllChildren();this.modal.destroyAllChildren();this.hud=undefined;this.clock=undefined;this.speed=undefined;this.tip=undefined;this.bar=undefined;this.meter=undefined;this.pointer=undefined;this.progressText=undefined;this.shareLabel=undefined;this.shareButton=undefined;this.recordLabel=undefined;}
 private shade(){this.shareButton=undefined;this.shareLabel=undefined;this.recordLabel=undefined;this.modal.destroyAllChildren();this.content.active=false;const n=this.panel(this.modal,-W,-H,W*3,H*3,'#25202065',0,'');n.on(Node.EventType.TOUCH_START,(e:EventTouch)=>e.propagationStopped=true)}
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
 onDestroy(){view.off('canvas-resize',this.reframe,this);input.off(Input.EventType.TOUCH_START,this.touchStart,this);input.off(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.off(Input.EventType.TOUCH_END,this.touchEnd,this);input.off(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);input.off(Input.EventType.KEY_DOWN,this.keyDown,this);input.off(Input.EventType.KEY_UP,this.keyUp,this);game.off(Game.EVENT_HIDE,this.onHide,this);game.off(Game.EVENT_SHOW,this.onShow,this);this.recorder.dispose();this.studioFrame?.destroy();this.world.destroy()}
 private onHide(){this.hidden=true;if(this.run)this.run.held=false;if(this.mini)this.mini.held=false;this.down=undefined;this.recorder.hide()}
 private onShow(){this.hidden=false;this.recorder.show();if(this.page==='lobby')this.lobby()}
 private touchStart(e:EventTouch){if(this.page==='run')this.down={id:e.getID(),x:e.getUILocation().x}}
 private touchMove(e:EventTouch){if(this.page!=='run'||!this.down||e.getID()!==this.down.id)return;const d=e.getUILocation().x-this.down.x;if(Math.abs(d)>34){this.run?.shift(d>0?1:-1);this.down.x=e.getUILocation().x}}
 private touchEnd(e:EventTouch){if(this.down?.id===e.getID())this.down=undefined;if(this.run)this.run.held=false;if(this.mini)this.mini.held=false}
 private keyDown(e:EventKeyboard){if(this.page==='run'){if(e.keyCode===KeyCode.ARROW_LEFT||e.keyCode===KeyCode.KEY_A)this.run?.shift(-1);if(e.keyCode===KeyCode.ARROW_RIGHT||e.keyCode===KeyCode.KEY_D)this.run?.shift(1);if(e.keyCode===KeyCode.SPACE&&this.run)this.run.held=true}else if(this.page==='event'&&this.mini&&e.keyCode===KeyCode.SPACE)this.mini.held=true}
 private keyUp(e:EventKeyboard){if(e.keyCode===KeyCode.SPACE){if(this.run)this.run.held=false;if(this.mini)this.mini.held=false}}
 private loading(){this.clear();this.page='loading';this.panel(this.content,65,485,610,340);this.text(this.content,'我送外卖很快',85,515,570,90,51,INK,true);this.text(this.content,'正在连接骑手系统',85,617,570,70,30);this.box(this.content,'重试',170,716,400,78,YELLOW,()=>void this.action(async()=>{await this.service.init();this.lobby()}))}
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
  this.box(this.modal,'×',594,y,56,56,CREAM,()=>this.lobby());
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
  this.shade();
  const root=this.modal;
  this.panel(root,57,414,626,508,CREAM,42);
  this.candy(root,'gold',207,367,326,95);
  this.raised(root,'系统派单',222,380,296,65,36);
  this.closeCard(439);
  this.text(root,p.order.food,89,480,560,65,41,INK,true);
  this.text(root,p.order.shop+'  →  '+p.order.place,85,548,570,55,29,INK,true);
  this.text(root,p.order.note,85,609,570,54,25,'#856349');
  this.text(root,p.order.distance+' 米    ·    ¥'+p.order.fare,90,676,560,58,34,GREEN,true);
  const refuse=C.gearFor(this.s.xp)>0;
  this.candy(root,'gold',refuse?106:171,770,refuse?340:398,103,()=>void this.acceptOrder());
  this.raised(root,'接单出发',refuse?106:171,786,refuse?340:398,65,35);
  if(refuse)this.box(root,'拒接 '+info.remaining,470,783,162,74,CREAM,info.remaining?()=>void this.action(async()=>{
   const r=await this.service.command('reject',{assignmentId:p.assignmentId});this.lobby();if(!r.ok)this.notice(r.message);
  }):undefined);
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
  this.clear();this.page='run';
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
 private pause(home=false){if(!this.run)return;this.run.held=false;this.page='pause';this.shade();this.panel(this.modal,55,439,630,430);this.text(this.modal,home?'返回大厅？':'配送暂停',77,472,586,75,47,INK,true);this.text(this.modal,'返回大厅也会保留当前接单。',85,560,570,66,30);
  this.box(this.modal,'继续配送',105,666,530,83,home?CREAM:YELLOW,()=>this.showRun());this.box(this.modal,'返回大厅',105,774,530,67,home?YELLOW:CREAM,()=>{this.recorder.finish(this.attempt);this.run=undefined;this.lobby()});}
 private art(e:any,x:number,y:number,w:number,h:number){
  const n=this.nodeAt(this.modal,'EventIllustration',x+w/2,y+h/2,w,h),sp=n.addComponent(Sprite);sp.sizeMode=Sprite.SizeMode.CUSTOM;
  const apply=(f:SpriteFrame)=>{if(n.isValid){sp.spriteFrame=f;n.getComponent(UITransform)!.setContentSize(w,h)}};const cached=this.frames.get(e.id);if(cached)apply(cached);else resources.load('events/'+e.id+'/texture',Texture2D,(err,tex)=>{if(!err&&tex){const f=new SpriteFrame();f.texture=tex;this.frames.set(e.id,f);apply(f)}})
 }
 private event(){if(!this.run)return;this.page='event';this.run.held=false;this.shade();const e=this.run.event;this.panel(this.modal,38,130,664,1065);this.text(this.modal,'本单奇遇 · '+e.id,65,151,610,44,26,GREEN,true);this.text(this.modal,e.title,63,199,614,74,47,INK,true);
  this.art(e,190,283,360,360);this.text(this.modal,e.hook,70,655,600,97,32,INK,true);this.text(this.modal,e.prompt,70,758,600,85,26);
  if(e.kind==='choice'){e.options.forEach((o:string,i:number)=>this.box(this.modal,o,74,860+i*94,592,78,'#e8ead2',()=>this.resolve(i===e.correct)))}
  else{this.mini=new EventMini(e.kind);this.pointer=this.nodeAt(this.modal,'Timing',370,915,560,42).addComponent(Graphics);this.progressText=this.text(this.modal,'',74,961,592,66,28);
   const btn=this.box(this.modal,e.kind==='timing'?'安全确认':'长按校正 · 松手回弹',74,1060,592,86,YELLOW,e.kind==='timing'?()=>this.resolve(!!this.mini?.timingOK()):undefined);
   if(e.kind==='balance'){btn.n.on(Node.EventType.TOUCH_START,()=>{if(this.mini)this.mini.held=true});btn.n.on(Node.EventType.TOUCH_END,()=>{if(this.mini)this.mini.held=false});btn.n.on(Node.EventType.TOUCH_CANCEL,()=>{if(this.mini)this.mini.held=false})}
  }
 }
 private resolve(ok:boolean){if(this.page!=='event'||!this.run?.resolve(ok))return;this.page='reveal';this.mini=undefined;this.pointer=undefined;this.progressText=undefined;this.recorder.mark(this.attempt);this.shade();const e=this.run.event;
  this.panel(this.modal,44,184,652,972);this.text(this.modal,ok?'神反转！':'稳住 · 安全第一',65,208,610,71,46,ok?GREEN:INK,true);this.text(this.modal,e.title,65,282,610,58,36,INK,true);this.art(e,160,352,420,420);
  this.text(this.modal,ok?e.good:e.bad,74,793,592,154,32,INK,true);if(ok)this.text(this.modal,'获得称号 · '+e.tag,70,954,600,61,28,GREEN,true);
  this.box(this.modal,'继续配送',95,1045,550,82,YELLOW,()=>this.showRun());
 }
 private finish(complete:boolean){if(this.page!=='run'||!this.run)return;this.page='settle';this.run.held=false;this.settlingInput=this.run.result(complete);this.shade();this.panel(this.modal,60,478,620,340);this.text(this.modal,'正在生成配送小票',80,502,580,100,40,INK,true);this.box(this.modal,'重试结算',100,686,540,82,YELLOW,()=>void this.finishRequest());void this.finishRequest()}
 private async finishRequest(){await this.action(async()=>{const old=C.gearFor(this.s.xp);const result=await this.service.settle(this.settlingInput);this.lastResult=result;this.receipt(result,C.gearFor(this.s.xp)>old);const attempt=this.attempt;this.scheduleOnce(()=>this.recorder.finish(attempt),1.1)})}
 private receipt(r:any,unlocked:boolean){this.page='settle';this.shade();this.panel(this.modal,45,139,650,1050);this.text(this.modal,'骑手配送小票',70,164,600,48,28,GREEN,true);this.text(this.modal,r.complete?'送达成功！':'本单已结束',65,219,610,86,53,INK,true);
  this.text(this.modal,r.food+' · '+r.place,70,310,600,57,26);this.text(this.modal,'¥ '+r.income,65,373,610,118,88,GREEN,true);this.text(this.modal,'本单模拟净收入',75,492,590,43,26);
  const lines=[['配送收入','¥ '+r.gross],['模拟扣减','-¥ '+r.penalty],['骑手经验','+'+r.xp+' EXP'],['餐品完整',r.quality+'%'],['今日完单',C.stats(this.s,C.dayKey(this.service.now())).orders+' 单']];
  lines.forEach(([a,b],i)=>{this.text(this.modal,a,95,553+i*57,280,48,28,INK,false,Label.HorizontalAlign.LEFT);this.text(this.modal,b,385,553+i*57,270,48,30,INK,true,Label.HorizontalAlign.RIGHT)});
  this.text(this.modal,unlocked?'装备升级 · '+C.GEAR[C.gearFor(this.s.xp)].name:r.tag||'安全送达比什么都重要',72,850,596,56,28,GREEN,true);
  const sh=this.box(this.modal,'发布本单视频',84,924,572,79,BLUE,()=>{if(this.recorder.state().state==='ready')this.recorder.share(this.attempt,'我送外卖很快 · '+(r.eventTitle||'今日骑手'));},true);this.shareButton=sh.n;this.shareLabel=sh.l;this.recordLabel=this.text(this.modal,'',82,1009,576,45,23,INK);
  this.box(this.modal,'再跑一单',84,1071,572,80,YELLOW,()=>{this.recorder.finish(this.attempt);this.run=undefined;this.lobby()});this.refreshRecording(this.recorder.state());
 }
 private refreshRecording(r:RecordResult){const valid=r.roundId===this.attempt;const ready=valid&&r.state==='ready';if(this.shareLabel&&this.page==='settle'){this.shareLabel.string=ready?'发布本单视频':r.state==='unsupported'?'抖音端录屏可用':'等待本单有效录屏';this.shareButton?.setScale(ready?1:.96,ready?1:.96,1)}
  if(this.recordLabel)this.recordLabel.string=r.state==='unsupported'?(this.page==='run'?'':'当前环境非抖音录屏端'):valid?(r.message||({recording:'正在录屏',starting:'正在启动录屏',ready:'录屏就绪 · 由你主动发布',stopping:'正在保存',processing:'正在剪辑高光',sharing:'发布器已打开'} as any)[r.state]||''):'本单未录制'}
 private settings(){this.page='settings';this.shade();this.panel(this.modal,45,249,650,845);this.text(this.modal,'接单条件',70,274,600,72,46,INK,true);const level=C.gearFor(this.s.xp),info=C.refusalInfo(this.s,this.service.now()),draft={...C.dispatchState(this.s).settings};
  this.text(this.modal,'系统派单 · 每日拒接 '+info.remaining+'/'+info.limit,70,352,600,55,28,GREEN,true);
  const specs=[['distance','配送距离',['不限','短途','长途'],['any','near','far']],['food','餐品类型',['不限','稳妥餐品','汤饮'],['any','stable','liquid']],['reward','订单酬劳',['不限','高酬'],['any','high']]] as const;
  specs.forEach(([key,name,labels,values],i)=>{this.text(this.modal,name+(i>=level?' · '+C.GEAR[i+1].name+' 解锁':''),75,427+i*145,590,48,28,i>=level?'#89918a':INK,true,Label.HorizontalAlign.LEFT);labels.forEach((label,j)=>this.box(this.modal,label,75+j*196,481+i*145,187,69,draft[key]===values[j]?'#b7dfba':'#eee7d5',i<level?()=>void this.action(async()=>{draft[key]=values[j];const r=await this.service.command('preferences',{preferences:draft});this.settings();if(!r.ok)this.notice(r.message)}):undefined))});
  this.text(this.modal,'条件只影响下一单 · 凌晨5点刷新拒接次数',68,893,604,94,26);this.box(this.modal,'完成',95,1000,550,74,YELLOW,()=>this.lobby());
 }
 private studioFrame?:SpriteFrame;
 private gear(selected=C.gearFor(this.s.xp)){
  this.page='gear';this.shade();
  const root=this.modal,level=C.gearFor(this.s.xp),g=C.GEAR[selected],next=C.GEAR[level+1];
  this.panel(root,67,256,606,938,CREAM,48);
  this.candy(root,'mint',186,177,368,143,undefined,43);
  this.raised(root,'装备成长 · Lv.'+(selected+1),200,193,340,45,31,'#256c40','#fff4ad');
  this.raised(root,g.name,195,235,350,65,46,'#256c40','#ffe98b');
  this.icon(root,'star',173,251,58);this.icon(root,'star',565,209,38);
  this.closeCard(276);
  this.panel(root,104,347,532,318,'#eed6ae',36,'#f3e4c9');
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
  this.panel(root,59,331,622,896,CREAM,47);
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
 private history(day:string|null=C.dayKey(this.service.now()),index=0){this.page='history';this.shade();this.panel(this.modal,38,137,664,1050);const days=[...new Set([C.dayKey(this.service.now()),...this.s.ledger.map((r:any)=>r.day),...C.dispatchState(this.s).refusals.map((r:any)=>r.day)])].sort().reverse(),st=C.stats(this.s,day);this.text(this.modal,'骑手日志',68,165,604,75,48,INK,true);
  this.box(this.modal,'今日',70,250,290,68,day?'#b7dfba':'#eee7d5',()=>this.history(days[0] as string));this.box(this.modal,'生涯',380,250,290,68,day?'#eee7d5':'#b7dfba',()=>this.history(null));this.text(this.modal,day||'全部日期',65,330,610,54,30,INK,true);
  if(day){const i=days.indexOf(day);this.box(this.modal,'‹',74,330,72,54,CREAM,i<days.length-1?()=>this.history(days[i+1] as string):undefined);this.box(this.modal,'›',594,330,72,54,CREAM,i>0?()=>this.history(days[i-1] as string):undefined)}
  this.panel(this.modal,70,400,600,240,'#e7efd8',28);this.text(this.modal,'¥ '+st.income,86,412,568,89,62,GREEN,true);this.text(this.modal,st.orders+' 单 · '+st.distance+'m · '+st.exp+' EXP',90,504,560,48,29,INK,true);this.text(this.modal,'模拟扣减 ¥'+st.penalty+' · 拒接 '+st.refused+' 次',90,560,560,50,27);
  const rows=[...this.s.ledger.map((r:any)=>({...r,kind:'settle'})),...C.dispatchState(this.s).refusals.map((r:any)=>({...r,kind:'reject'}))].filter(r=>!day||r.day===day).sort((a,b)=>b.at-a.at);
  const page=rows.slice(index*4,index*4+4);if(!page.length)this.text(this.modal,'暂无记录，出发跑一单吧！',75,680,590,110,30);
  page.forEach((r,i)=>{this.text(this.modal,r.day+'  '+r.food+' · '+(r.kind==='reject'?'拒接':r.complete?'¥'+r.income:'未完成'),80,660+i*73,580,63,25,INK,false,Label.HorizontalAlign.LEFT)});
  this.box(this.modal,'上一页',72,970,282,59,CREAM,index>0?()=>this.history(day,index-1):undefined);this.box(this.modal,'下一页',386,970,282,59,CREAM,(index+1)*4<rows.length?()=>this.history(day,index+1):undefined);this.box(this.modal,'返回大厅',95,1061,550,83,YELLOW,()=>this.lobby());
 }
 update(dt:number){if(this.hidden)return;if(this.page==='lobby'&&!this.busy&&this.lastDay!==C.dayKey(this.service.now()))this.lobby();
  if(this.page==='run'&&this.run){const k=this.run.tick(dt);this.world.update(this.run);this.refreshHUD();if(k==='event')this.event();else if(k==='complete'||k==='failed')this.finish(k==='complete')}
  else if(this.page==='event'&&this.mini&&this.pointer){const v=this.mini,m=v.step(Math.min(.1,dt)),g=this.pointer;g.clear();g.fillColor=this.color('#e4d8c1');g.roundRect(-280,-20,560,40,20);g.fill();const span=v.kind==='timing' ? .24 : .42;g.fillColor=this.color(GREEN);g.roundRect(-280*span,-20,560*span,40,12);g.fill();g.fillColor=this.color('#f1a83c');g.circle(-280+560*v.value,0,19);g.fill();if(this.progressText)this.progressText.string=v.kind==='timing'?'绿色区域内安全确认':'稳定时间 '+v.stable.toFixed(1)+' / 3 秒';if(m!==null)this.resolve(m)}
 }
}
