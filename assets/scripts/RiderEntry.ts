import {_decorator,Camera,Canvas,Color,Component,EventTouch,EventKeyboard,Game,game,Graphics,Input,input,KeyCode,Label,Layers,Node,resources,ResolutionPolicy,Sprite,SpriteFrame,Texture2D,UITransform,Vec3,view} from 'cc';
import C from './RiderCore';
import {RideRun,EventMini} from './RideRun';
import {RiderWorld} from './RiderWorld';
import {DouyinRecorder} from './DouyinRecorder';
import type {RecordResult} from './DouyinRecorder';
import {RiderService} from './RiderService';
const {ccclass}=_decorator;
const W=740,H=1334,UI=Layers.Enum.UI_2D,INK='#294950',CREAM='#fff8e8',GREEN='#378d79',BLUE='#437f9d',YELLOW='#f6bb43';
type Page='loading'|'lobby'|'run'|'pause'|'event'|'reveal'|'settle'|'settings'|'history'|'gear';
@ccclass('RiderEntry')
export class RiderEntry extends Component {
 private canvas!:Node;private content!:Node;private modal!:Node;private world!:RiderWorld;
 private service=new RiderService();private recorder!:DouyinRecorder;private page:Page='loading';private run?:RideRun;private mini?:EventMini;private attempt='';private busy=false;private hidden=false;
 private hud?:Label;private tip?:Label;private bar?:Graphics;private meter?:Label;private pointer?:Graphics;private progressText?:Label;private shareLabel?:Label;private shareButton?:Node;private recordLabel?:Label;private down?:{id:number,x:number};private frames=new Map<string,SpriteFrame>();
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
  private clear(){this.content.destroyAllChildren();this.modal.destroyAllChildren();this.hud=undefined;this.tip=undefined;this.bar=undefined;this.meter=undefined;this.pointer=undefined;this.progressText=undefined;this.shareLabel=undefined;this.shareButton=undefined;this.recordLabel=undefined;}
 private shade(){this.shareButton=undefined;this.shareLabel=undefined;this.recordLabel=undefined;this.modal.destroyAllChildren();this.panel(this.modal,0,-250,W,H+500,'#25434b',0,'');const n=this.modal.children[0];const g=n.getComponent(Graphics)!;g.clear();g.fillColor=new Color(29,49,53,205);g.rect(-W/2,-(H+500)/2,W,H+500);g.fill();n.on(Node.EventType.TOUCH_START,(e:EventTouch)=>e.propagationStopped=true)}
 private async action(fn:()=>Promise<void>){if(this.busy)return;this.busy=true;try{await fn()}catch(e){this.notice(String((e as Error)?.message||e))}finally{this.busy=false}}
 private notice(msg:string){const n=this.panel(this.modal,48,110,644,88,INK,26,'');const l=this.text(this.modal,msg,62,117,616,74,26,'#ffffff');this.scheduleOnce(()=>{if(n.isValid)n.destroy();if(l.node.isValid)l.node.destroy()},2.5)}
 onLoad(){
  // SHOW_ALL keeps design coordinates consistent across portrait devices; 3D covers additional visible space.
  view.setDesignResolutionSize(W,H,ResolutionPolicy.SHOW_ALL);
  this.world=new RiderWorld(this.node);
  this.canvas=new Node('RiderCanvas');this.canvas.layer=UI;this.node.addChild(this.canvas);this.canvas.addComponent(UITransform).setContentSize(W,H);
  const cameraNode=new Node('UICamera');cameraNode.layer=UI;this.canvas.addChild(cameraNode);cameraNode.setPosition(0,0,1000);const cam=cameraNode.addComponent(Camera);cam.projection=Camera.ProjectionType.ORTHO;cam.orthoHeight=H/2;cam.priority=10;cam.visibility=UI;cam.clearFlags=Camera.ClearFlag.DEPTH_ONLY;cam.near=1;cam.far=2000;const canvas=this.canvas.addComponent(Canvas);canvas.cameraComponent=cam;
  this.content=new Node('Content');this.modal=new Node('Modal');for(let n of [this.content,this.modal]){n.layer=UI;this.canvas.addChild(n);n.addComponent(UITransform).setContentSize(W,H)}
  this.recorder=new DouyinRecorder(undefined,(r)=>this.refreshRecording(r));
  input.on(Input.EventType.TOUCH_START,this.touchStart,this);input.on(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.on(Input.EventType.TOUCH_END,this.touchEnd,this);input.on(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);input.on(Input.EventType.KEY_DOWN,this.keyDown,this);input.on(Input.EventType.KEY_UP,this.keyUp,this);
  game.on(Game.EVENT_HIDE,this.onHide,this);game.on(Game.EVENT_SHOW,this.onShow,this);
  this.loading();void this.action(async()=>{await this.service.init();this.lobby()});
 }
 onDestroy(){input.off(Input.EventType.TOUCH_START,this.touchStart,this);input.off(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.off(Input.EventType.TOUCH_END,this.touchEnd,this);input.off(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);input.off(Input.EventType.KEY_DOWN,this.keyDown,this);input.off(Input.EventType.KEY_UP,this.keyUp,this);game.off(Game.EVENT_HIDE,this.onHide,this);game.off(Game.EVENT_SHOW,this.onShow,this);this.recorder.dispose();this.world.destroy()}
 private onHide(){this.hidden=true;if(this.run)this.run.held=false;if(this.mini)this.mini.held=false;this.down=undefined;this.recorder.hide()}
 private onShow(){this.hidden=false;this.recorder.show();if(this.page==='lobby')this.lobby()}
 private touchStart(e:EventTouch){if(this.page==='run')this.down={id:e.getID(),x:e.getUILocation().x}}
 private touchMove(e:EventTouch){if(this.page!=='run'||!this.down||e.getID()!==this.down.id)return;const d=e.getUILocation().x-this.down.x;if(Math.abs(d)>34){this.run?.shift(d>0?1:-1);this.down.x=e.getUILocation().x}}
 private touchEnd(e:EventTouch){if(this.down?.id===e.getID())this.down=undefined;if(this.run)this.run.held=false;if(this.mini)this.mini.held=false}
 private keyDown(e:EventKeyboard){if(this.page==='run'){if(e.keyCode===KeyCode.ARROW_LEFT||e.keyCode===KeyCode.KEY_A)this.run?.shift(-1);if(e.keyCode===KeyCode.ARROW_RIGHT||e.keyCode===KeyCode.KEY_D)this.run?.shift(1);if(e.keyCode===KeyCode.SPACE&&this.run)this.run.held=true}else if(this.page==='event'&&this.mini&&e.keyCode===KeyCode.SPACE)this.mini.held=true}
 private keyUp(e:EventKeyboard){if(e.keyCode===KeyCode.SPACE){if(this.run)this.run.held=false;if(this.mini)this.mini.held=false}}
 private loading(){this.clear();this.page='loading';this.panel(this.content,65,485,610,340);this.text(this.content,'我送外卖很快',85,515,570,90,51,INK,true);this.text(this.content,'正在连接骑手系统',85,617,570,70,30);this.box(this.content,'重试',170,716,400,78,YELLOW,()=>void this.action(async()=>{await this.service.init();this.lobby()}))}
 private lobby(){
  this.clear();this.page='lobby';const level=C.gearFor(this.s.xp),gear=C.GEAR[level],p=this.service.pick(),info=C.refusalInfo(this.s,this.service.now()),d=C.stats(this.s,C.dayKey(this.service.now()));
  this.lastDay=C.dayKey(this.service.now());this.world.showLobby(level);
  this.panel(this.content,24,30,310,70,CREAM,35);this.text(this.content,'今日  '+d.orders+' 单 · ¥'+d.income,37,38,284,54,29,INK,true);
  this.text(this.content,'我送外卖很快',27,115,686,87,53,INK,true);this.text(this.content,'城南街区  ·  '+gear.name,80,193,580,49,27,INK,true);
  this.panel(this.content,32,704,676,390,CREAM,40);this.text(this.content,p.accepted?'配送进行中':'系统派单',56,724,292,49,27,GREEN,true,Label.HorizontalAlign.LEFT);
  this.text(this.content,'¥ '+p.order.fare,492,719,186,60,38,INK,true);this.text(this.content,p.order.food,58,786,624,66,44,INK,true,Label.HorizontalAlign.LEFT);
  this.text(this.content,p.order.shop+'  →  '+p.order.place,58,858,624,48,27,INK,false,Label.HorizontalAlign.LEFT);this.text(this.content,p.order.distance+' 米  ·  '+p.order.note,58,913,624,48,25,INK,false,Label.HorizontalAlign.LEFT);
  const width=level>0&&!p.accepted?474:612;
  this.box(this.content,p.accepted?'继续本单':'接单出发',64,990,width,78,YELLOW,()=>void this.start());
  if(level>0&&!p.accepted)this.box(this.content,'拒接 '+info.remaining,550,990,126,78,info.remaining?'#e4d8be':'#d5d8d2',info.remaining?()=>void this.action(async()=>{const r=await this.service.command('reject',{assignmentId:p.assignmentId});this.lobby();if(!r.ok)this.notice(r.message)}):undefined);
  this.box(this.content,'装备成长',34,1120,218,82,'#b7e1bf',()=>this.gear());this.box(this.content,'骑手日志',264,1120,212,82,'#a8d7e4',()=>this.history());this.box(this.content,'接单设置',488,1120,218,82,'#f2dfab',()=>this.settings());
  this.box(this.content,this.s.recording?'录屏：开启':'录屏：关闭',150,1230,440,60,'#fff4d9',()=>{this.service.recording(!this.s.recording);this.lobby()});
 }
 private async start(){await this.action(async()=>{if(this.page!=='lobby')return;let p=this.service.pick();if(!p.accepted){const r=await this.service.command('accept',{assignmentId:p.assignmentId});if(!r.ok){this.notice(r.message);return}}
  p=this.service.pick();if(!p.accepted)return;this.run=new RideRun(p,this.s.xp);this.attempt=p.assignmentId+'-'+Date.now();this.world.start(this.run);this.showRun();this.recorder.begin(this.attempt,this.s.recording)})}
 private showRun(){this.clear();this.page='run';this.box(this.content,'暂停',25,28,120,63,CREAM,()=>this.pause());this.recordLabel=this.text(this.content,'',165,33,270,53,24,INK,true);
  this.panel(this.content,24,115,692,148,CREAM,30);this.hud=this.text(this.content,'',42,124,656,56,30,INK,true);this.bar=this.nodeAt(this.content,'Progress',370,190,642,18).addComponent(Graphics);this.meter=this.text(this.content,'',44,211,652,39,25);
  this.tip=this.text(this.content,'左右滑动切道 · 松手稳餐',45,280,650,55,28,INK,true);
  this.box(this.content,'‹',28,1154,110,100,CREAM,()=>this.run?.shift(-1));const b=this.box(this.content,'按住加速',158,1154,424,100,YELLOW);
  b.n.on(Node.EventType.TOUCH_START,(e:EventTouch)=>{if(this.run)this.run.held=true;this.touchStart(e)});b.n.on(Node.EventType.TOUCH_MOVE,this.touchMove,this);b.n.on(Node.EventType.TOUCH_END,this.touchEnd,this);b.n.on(Node.EventType.TOUCH_CANCEL,this.touchEnd,this);
  this.box(this.content,'›',602,1154,110,100,CREAM,()=>this.run?.shift(1));this.text(this.content,'游戏模拟 · 遵守现实交通规则',30,1280,680,32,20,'#fff8e8',true);
  this.refreshHUD();this.refreshRecording(this.recorder.state());
 }
 private refreshHUD(){const r=this.run;if(!r||!this.hud||!this.bar||!this.meter)return;this.hud.string='餐品 '+Math.round(r.quality)+'%   ·   '+Math.ceil(Math.max(0,r.time))+'秒';this.meter.string=Math.floor(r.distance)+' / '+r.order.distance+'m     '+Math.round(r.speed)+' km/h';
  const g=this.bar;g.clear();g.fillColor=this.color('#e4ddc8');g.roundRect(-321,-9,642,18,9);g.fill();g.fillColor=this.color(GREEN);const width=Math.max(0,642*r.distance/r.order.distance);if(width>0){g.roundRect(-321,-9,width,18,Math.min(9,width/2));g.fill()}if(r.message&&this.tip)this.tip.string=r.message;
 }
 private pause(){if(!this.run)return;this.run.held=false;this.page='pause';this.shade();this.panel(this.modal,55,439,630,430);this.text(this.modal,'配送暂停',77,472,586,75,47,INK,true);this.text(this.modal,'返回大厅也会保留当前接单。',85,560,570,66,30);
  this.box(this.modal,'继续配送',105,666,530,83,YELLOW,()=>this.showRun());this.box(this.modal,'返回大厅',105,774,530,67,CREAM,()=>{this.recorder.finish(this.attempt);this.run=undefined;this.lobby()});}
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
  if(this.recordLabel)this.recordLabel.string=r.state==='unsupported'?'当前环境非抖音录屏端':valid?(r.message||({recording:'正在录屏',starting:'正在启动录屏',ready:'录屏就绪 · 由你主动发布',stopping:'正在保存',processing:'正在剪辑高光',sharing:'发布器已打开'} as any)[r.state]||''):'本单未录制'}
 private settings(){this.page='settings';this.shade();this.panel(this.modal,45,249,650,845);this.text(this.modal,'接单条件',70,274,600,72,46,INK,true);const level=C.gearFor(this.s.xp),info=C.refusalInfo(this.s,this.service.now()),draft={...C.dispatchState(this.s).settings};
  this.text(this.modal,'系统派单 · 每日拒接 '+info.remaining+'/'+info.limit,70,352,600,55,28,GREEN,true);
  const specs=[['distance','配送距离',['不限','短途','长途'],['any','near','far']],['food','餐品类型',['不限','稳妥餐品','汤饮'],['any','stable','liquid']],['reward','订单酬劳',['不限','高酬'],['any','high']]] as const;
  specs.forEach(([key,name,labels,values],i)=>{this.text(this.modal,name+(i>=level?' · '+C.GEAR[i+1].name+' 解锁':''),75,427+i*145,590,48,28,i>=level?'#89918a':INK,true,Label.HorizontalAlign.LEFT);labels.forEach((label,j)=>this.box(this.modal,label,75+j*196,481+i*145,187,69,draft[key]===values[j]?'#b7dfba':'#eee7d5',i<level?()=>void this.action(async()=>{draft[key]=values[j];const r=await this.service.command('preferences',{preferences:draft});this.settings();if(!r.ok)this.notice(r.message)}):undefined))});
  this.text(this.modal,'条件只影响下一单 · 凌晨5点刷新拒接次数',68,893,604,94,26);this.box(this.modal,'完成',95,1000,550,74,YELLOW,()=>this.lobby());
 }
 private gear(){this.page='gear';this.shade();this.panel(this.modal,40,220,660,914);const level=C.gearFor(this.s.xp);this.text(this.modal,'骑手成长',65,245,610,72,48,INK,true);this.text(this.modal,'累计 '+this.s.xp+' EXP · 经验升级，收入仅作战绩',70,325,600,75,28,GREEN,true);
  C.GEAR.forEach((g:any,i:number)=>{this.panel(this.modal,70,414+i*143,600,126,i===level?'#d6e8c6':'#f4e9d5',22);this.text(this.modal,g.name+(i===level?' · 当前':i<level?' · 已解锁':' · '+g.xp+' EXP'),88,424+i*143,564,48,31,INK,true,Label.HorizontalAlign.LEFT);this.text(this.modal,g.model+' + '+g.bag,88,478+i*143,564,47,27,INK,false,Label.HorizontalAlign.LEFT)});
  this.box(this.modal,'返回',95,1018,550,81,YELLOW,()=>this.lobby());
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
