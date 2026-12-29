import {_decorator,EffectAsset,Camera,Canvas,Color,Component,EventTouch,EventKeyboard,Game,game,Graphics,Input,input,KeyCode,Label,Layers,Mask,Node,ResolutionPolicy,ScrollView,Sprite,SpriteFrame,Texture2D,Rect,Size,resources,UITransform,Vec2,screen,view} from 'cc';
import {PREVIEW,HTML5} from 'cc/env';
import type {RenderTexture} from 'cc';
import {districtName} from './RoadTrip';
import {climateFor,themeAt} from './RiderClimate';
import type {Climate,SceneTheme} from './RiderClimate';
import C from './RiderCore';
import {THEMES,activeTheme,themeSpec} from './RiderThemes.ts';
import type {ThemeId} from './RiderThemes.ts';
import {VEHICLE_TRAITS,THEME_TRAITS,recommendEquipment,themeApplicable} from './RiderEquipmentTraits';
import {ClayUI} from './ClayUI';
import type {Tone,Icon,Skin} from './ClayUI';
import {RideRun,EventMini} from './RideRun';
import {FEEL} from './RideFeel';
import type {ExperiencePickup} from './RideRun';
import {RiderAudio} from './RiderAudio';
import {RiderWorld} from './RiderWorld';
import {createPlatform,controlAnchors,RiderPlatform,GAME_TITLE} from './RiderPlatform';
import {HEALTH_NOTICE_TITLE,HEALTH_NOTICE_LINES,HEALTH_NOTICE_MIN_SECONDS} from './RiderBrand';
import type {RecordResult} from './RiderPlatform';
import {RiderService} from './RiderService';
import {companyFineOffer,settlementAdOffer} from './RiderOrderAds';
import type {OrderAdKind} from './RiderOrderAds';
import {EQUIPMENT_CROP} from './RiderShareArt';
import type {ReportArt,ShareGroup} from './RiderShareArt';
import {dailyIncomeRank,FRIEND_RANK_WIDTH,FRIEND_RANK_HEIGHT} from './RiderRank';
const {ccclass}=_decorator;
const W=740,H=1334,UI=Layers.Enum.UI_2D,INK='#5b3a27',CREAM='#fff8e8',GREEN='#378d79';
const BOOST_RADIUS=90,BOOST_Y=1168,BOOST_HOME=H/2-BOOST_Y;
const HISTORY_TOP=200,HISTORY_BOTTOM=1200,HISTORY_PAGE_SIZE=10;
const HISTORY_DETAILS_Y=904,HISTORY_FIRST_ROW=961,HISTORY_STEP=86;
// Creator browser preview only. Never offer this route or overwrite real progress
// in WeChat/Douyin or a production web build.
function previewPilotStage(){
 if(!PREVIEW||!HTML5)return 0;
 const query=(globalThis as any).location?.search||'';
 return Number(/(?:[?&])pilot=([1-9]|[12][0-9]|30)(?:&|$)/.exec(query)?.[1]||0);
}
function previewPilotGear(){
 if(!previewPilotStage())return -1;
 const query=(globalThis as any).location?.search||'';
 const found=/(?:[?&])gear=([0-3])(?:&|$)/.exec(query);
 return found?Number(found[1]):-1;
}
type Page='gate'|'loading'|'lobby'|'dispatch'|'run'|'pause'|'pickup'|'handoff'|'event'|'reveal'|'settle'|'settings'|'game-settings'|'history'|'gear'|'gm'|'rank'|'daily-reward';
@ccclass('RiderEntry')
export class RiderEntry extends Component {
 @_decorator.property(EffectAsset)
 private clay:EffectAsset|null=null;
 @_decorator.property(Texture2D)
 private uiTexture!:Texture2D;
 @_decorator.property(Texture2D)
 private loadingBackground:Texture2D|null=null;
 @_decorator.property(Texture2D)
 private loadingLogo:Texture2D|null=null;
 private bootFrames:SpriteFrame[]=[];private bootBackground?:Node;private bootBar?:UITransform;private bootMarker?:Node;private bootStatus?:Label;private bootPercent?:Label;private bootTrack?:Node;private bootRetry?:Node;private bootAttempt=0;
 private ui!:ClayUI;
 private canvas!:Node;private content!:Node;private modal!:Node;private world!:RiderWorld;
 private sounds!:RiderAudio;
 private top?:Node;private bottom?:Node;
 private platform=createPlatform();private pilotPreview=previewPilotStage();private service=new RiderService(this.platform,this.pilotPreview,previewPilotGear());private recorder!:ReturnType<RiderPlatform['makeRecorder']>;private page:Page='loading';private run?:RideRun;private mini?:EventMini;private attempt='';private busy=false;private hidden=false;
 private hud?:Label;private clock?:Label;private paceLabel?:Label;private speed?:Label;private tip?:Label;private bar?:UITransform;private meter?:Label;private pointer?:Node;private progressText?:Label;private shareLabel?:Label;private shareShadow?:Label;private shareButton?:Node;private recordLabel?:Label;private studioFrame?:SpriteFrame;
 private accelerator?:Node;
 private plotPunch?:{node:Node;age:number;x:number;y:number;bad:boolean};
 private plotTextures=new Map<string,Texture2D>();private plotFrames=new Map<string,SpriteFrame>();
 private xpHud?:Label;private xpIcon?:Node;private deductionHud?:Label;
 private foodIconHUD?:Node;private foodShakeRun?:RideRun;private foodLastQuality=100;private foodShakeAge=.48;private foodShakePower=0;
 private climateLabel?:Label;private rideClimate?:Climate;
 private comboLabel?:Label;private phaseLabel?:Label;private pilotBanner?:{node:Node,age:number,duration?:number};private comboPulse=0;
 private xpFlights:{pickup:ExperiencePickup,node:Node,star:Node,label:Label,streak:Graphics,x:number,y:number,frontX:number,frontY:number,elapsed:number,chain:number}[]=[];
 private xpBursts:{node:Node,graphics:Graphics,x:number,y:number,elapsed:number,chain:number}[]=[];
 private xpChainBanner?:{node:Node,age:number,chain:number};
 private xpHalo?:Graphics;private xpPulse=0;private xpStrength=1;
 private drag?:{id:number,offsetX:number,offsetY:number,swipeX:number};
 private down?:{id:number,x:number};
 private returning?:{x:number,y:number,elapsed:number};
 private spaceHeld=false;
 private wind:{sprite:Sprite,x:number,y:number}[]=[];
 private windColor=new Color(255,255,255,255);
 private filmHud?:Label;
 private utilityOrigin:'lobby'|'dispatch'='lobby';private settingsParent=false;private lastDay='';private settlingInput:any;private lastResult:any;
 private rankTab:'daily'|'friend'='daily';private rankEpoch=0;private rankSlot=-1;
 private rankCanvas?:{node:Node,texture:Texture2D,frame:SpriteFrame,canvas:{width:number;height:number},age:number};
 private get s(){return this.service.state}
 private color(hex:string){return new Color().fromHEX(hex)}
 private nodeAt(p:Node,name:string,x:number,y:number,w:number,h:number){const n=new Node(name);n.layer=UI;p.addChild(n);n.addComponent(UITransform).setContentSize(w,h);n.setPosition(x-W/2,H/2-y,0);return n}
 private surface(p:Node,name:Skin,x:number,y:number,w:number,h:number,r?:number){
  const n=this.nodeAt(p,'Panel',x+w/2,y+h/2,w,h);
  this.ui.skin(n,name,w,h,r);return n;
 }
 private panel(p:Node,x:number,y:number,w:number,h:number,fill:string=CREAM,r=28,stroke=''){
  const n=this.nodeAt(p,'Panel',x+w/2,y+h/2,w,h);
  if(!r||Math.min(w,h)<=4){
   const g=n.addComponent(Graphics);g.fillColor=this.color(fill);g.rect(-w/2,-h/2,w,h);g.fill();
  }else{
   const inset=stroke?2:0;
   if(stroke)this.ui.skin(n,'flat',w,h,r,this.color(stroke));
   this.ui.skin(n,'flat',w-inset*2,h-inset*2,r-inset,this.color(fill));
  }
  return n;
 }
 private text(p:Node,str:string,x:number,y:number,w:number,h:number,size=29,hex=INK,bold=false,align=Label.HorizontalAlign.CENTER){const n=this.nodeAt(p,'Text',x+w/2,y+h/2,w,h);const l=n.addComponent(Label);l.fontFamily='sans-serif';l.string=str;l.fontSize=size;l.lineHeight=Math.round(size*1.25);l.color=this.color(hex);l.isBold=bold;l.horizontalAlign=align;l.verticalAlign=Label.VerticalAlign.CENTER;l.overflow=Label.Overflow.SHRINK;l.enableWrapText=true;return l}
 private shell(p:Node,x:number,y:number,w:number,h:number,style:'outer'|'well'='outer',r=42){
  const n=this.nodeAt(p,style==='outer'?'ClayCard':'ClayWell',x+w/2,y+h/2,w,h);
  this.ui.skin(n,style==='outer'?'card':'well',w,h,r);return n;
 }
 private localLabel(p:Node,txt:string,x:number,y:number,w:number,h:number,size:number,color:string,bold=true){
  const n=new Node('ButtonLabel');n.layer=UI;p.addChild(n);n.addComponent(UITransform).setContentSize(w,h);n.setPosition(x,y,0);
  const l=n.addComponent(Label);l.fontFamily='sans-serif';l.string=txt;l.fontSize=size;l.lineHeight=Math.round(size*1.15);l.color=this.color(color);l.isBold=bold;
  l.horizontalAlign=Label.HorizontalAlign.CENTER;l.verticalAlign=Label.VerticalAlign.CENTER;l.overflow=Label.Overflow.SHRINK;l.enableWrapText=true;return l;
 }
 private softShadow(label:Label,color='#75391872',blur=3,offset=2){
  label.enableShadow=true;label.shadowColor=this.color(color);label.shadowBlur=blur;
  label.shadowOffset=new Vec2(0,-offset);return label;
 }
 private clayButton(p:Node,txt:string,x:number,y:number,w:number,h:number,tone:Tone,fn?:()=>void,icon?:Icon,size=Math.min(36,h*.43)){
  const n=this.nodeAt(p,'ClayAction',x+w/2,y+h/2,w,h);
  this.ui.skin(n,tone,w,h);
  const pale=tone==='cream'||tone==='stone',d=icon?Math.min(h*.62,57):0;
  const width=Math.min(w-28,txt.length*size*1.06+d+(icon?12:0));
  if(icon){
   const child=new Node('ActionIcon');child.layer=UI;n.addChild(child);
   child.addComponent(UITransform).setContentSize(d,d);child.setPosition((d-width)/2,2,0);
   this.ui.sprite(child,icon);
  }
  const shift=icon?d+10:0,ink=tone==='stone'?'#8a7866':pale?'#76543b':'#fffdf3';
  const shadow=this.localLabel(n,txt,shift/2,-3,w-shift-18,h-8,size,pale?'#ffffff91':'#6f31152a');
  const l=this.localLabel(n,txt,shift/2,-1,w-shift-18,h-8,size,ink);
  if(!pale)this.softShadow(l);
  if(fn)this.press(n,fn);
  return {n,l,shadow};
 }
 private box(p:Node,txt:string,x:number,y:number,w:number,h:number,fn:()=>void){
  return this.clayButton(p,txt,x,y,w,h,'cream',fn,undefined,Math.min(44,h*.65));
 }
 private titleCard(txt:string,tone:Tone,y:number,w=430,size=40){
  const x=(W-w)/2;
  if(tone==='blue')this.image(this.modal,'ribbon',370,y+57,w+60,133);
  else this.candy(this.modal,tone,x,y,w,98);
  this.raised(this.modal,txt,x+14,y+12,w-28,70,size);
 }
 private infoPill(p:Node,txt:string,x:number,y:number,w:number,h:number,hex='#f4dfbb',c=INK,size=23){
  this.panel(p,x,y,w,h,hex,h/2,'#fff8e8');this.text(p,txt,x+8,y+2,w-16,h-4,size,c,true)
 }
 private clear(){this.releaseRankCanvas();for(const f of this.bootFrames)f.destroy();this.bootFrames=[];this.bootBackground=this.bootMarker=this.bootRetry=this.bootTrack=undefined;this.bootStatus=this.bootPercent=undefined;this.bootBar=undefined;this.historyViewport=undefined;this.businessBody=this.businessFooter=undefined;this.plotPunch=undefined;this.comboPulse=0;this.clearPilotFeedback();this.comboLabel=undefined;this.phaseLabel=undefined;this.climateLabel=undefined;this.rideClimate=undefined;this.clearXPFeedback();this.deductionHud=undefined;this.foodIconHUD=undefined;this.foodShakeAge=.48;this.xpHud=undefined;this.xpIcon=undefined;this.xpHalo=undefined;this.resetInput();this.accelerator=undefined;this.wind=[];this.top=this.bottom=undefined;this.content.active=true;this.content.destroyAllChildren();this.modal.destroyAllChildren();this.hud=undefined;this.clock=undefined;this.paceLabel=undefined;this.speed=undefined;this.tip=undefined;this.bar=undefined;this.meter=undefined;this.pointer=undefined;this.progressText=undefined;this.shareLabel=undefined;this.shareShadow=undefined;this.shareButton=undefined;this.recordLabel=undefined;}
 private shade(){this.releaseRankCanvas();this.plotPunch=undefined;this.clearPilotFeedback();this.clearXPFeedback();this.resetInput();this.sounds.stopRide();this.shareButton=undefined;this.shareLabel=undefined;this.shareShadow=undefined;this.recordLabel=undefined;this.modal.destroyAllChildren();this.content.active=false;this.world.hidePreview();const n=this.panel(this.modal,-W,-H,W*3,H*3,'#35221752',0,'');n.on(Node.EventType.TOUCH_START,(e:EventTouch)=>e.propagationStopped=true)}
 private async action(fn:()=>Promise<void>){if(this.busy)return;this.busy=true;try{await fn()}catch(e){this.notice(String((e as Error)?.message||e))}finally{this.busy=false}}
 private notice(msg:string){
  const toast=this.panel(this.modal,48,110,644,88,INK,26);
  this.localLabel(toast,msg,0,0,616,74,26,'#ffffff',false);
  // A page change can destroy the entire toast before the timeout fires.
  this.scheduleOnce(()=>{if(toast.isValid)toast.destroy()},2.5);
 }
 onLoad(){
  // SHOW_ALL keeps design coordinates consistent across portrait devices; 3D covers additional visible space.
  view.setDesignResolutionSize(W,H,ResolutionPolicy.SHOW_ALL);
  this.ui=new ClayUI(this.uiTexture);
  this.sounds=new RiderAudio(this.node,this.platform);
  this.world=new RiderWorld(this.node,this.clay);
  this.canvas=new Node('RiderCanvas');this.canvas.layer=UI;this.node.addChild(this.canvas);this.canvas.addComponent(UITransform).setContentSize(W,H);
  const cameraNode=new Node('UICamera');cameraNode.layer=UI;this.canvas.addChild(cameraNode);cameraNode.setPosition(0,0,1000);const cam=cameraNode.addComponent(Camera);cam.projection=Camera.ProjectionType.ORTHO;cam.orthoHeight=H/2;cam.priority=10;cam.visibility=UI;cam.clearFlags=Camera.ClearFlag.DEPTH_ONLY;cam.near=1;cam.far=2000;const canvas=this.canvas.addComponent(Canvas);canvas.cameraComponent=cam;
  this.content=new Node('Content');this.modal=new Node('Modal');for(let n of [this.content,this.modal]){n.layer=UI;this.canvas.addChild(n);n.addComponent(UITransform).setContentSize(W,H)}
  view.on('canvas-resize',this.reframe,this);
  this.recorder=this.platform.makeRecorder((r)=>this.refreshRecording(r));this.platform.init();if(this.platform.keepAwake)void this.platform.setKeepAwake(true,false);
  input.on(Input.EventType.TOUCH_START,this.touchStart,this);input.on(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.on(Input.EventType.TOUCH_END,this.touchEnd,this);input.on(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);input.on(Input.EventType.KEY_DOWN,this.keyDown,this);input.on(Input.EventType.KEY_UP,this.keyUp,this);
  game.on(Game.EVENT_HIDE,this.onHide,this);game.on(Game.EVENT_SHOW,this.onShow,this);
  void this.startLoading();
 }
 private reframe(){this.resetInput();this.world.frame(!!this.run);this.anchorControls();if(this.page==='loading')this.fitLoadingBackground()}
 // SHOW_ALL keeps the world centred. Use some of the extra height on tall phones
 // while leaving space for the system status area and home indicator.
 private anchorControls(){
  const {width,height}=screen.windowSize;
  const insets=this.platform.insets();
  const {top,bottom}=controlAnchors(width,height,W,H,insets,this.page==='loading'?700:this.businessBody?W:520);
  this.top?.setPosition(0,top,0);
  this.bottom?.setPosition(0,bottom,0);
  if(this.businessBody&&this.businessFooter){
   const firstY=this.businessTop;
   const start=(insets?63:firstY)-top,end=1312-bottom,s=Math.min(1,Math.max(.5,(end-start)/(1312-firstY)));
   this.businessBody.setScale(s,s,1);this.businessFooter.setScale(s,s,1);
   this.businessBody.setPosition(0,(H/2-start)-s*(H/2-firstY)-top,0);
   this.businessFooter.setPosition(0,(H/2-end)-s*(H/2-1312)-bottom,0);
   // Use the whole gap between the fixed title and navigation, including tall-screen space.
   const extra=Math.max(0,(end-start)/s-(1312-firstY));
   this.historyViewport?.setContentSize(W,HISTORY_BOTTOM-HISTORY_TOP+extra);
  }
 }
 private controls(){
  this.top=this.nodeAt(this.content,'Header',W/2,H/2,W,H);
  this.bottom=this.nodeAt(this.content,'Footer',W/2,H/2,W,H);
  this.anchorControls();
  return {top:this.top,bottom:this.bottom};
 }
 onDestroy(){view.off('canvas-resize',this.reframe,this);input.off(Input.EventType.TOUCH_START,this.touchStart,this);input.off(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.off(Input.EventType.TOUCH_END,this.touchEnd,this);input.off(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);input.off(Input.EventType.KEY_DOWN,this.keyDown,this);input.off(Input.EventType.KEY_UP,this.keyUp,this);game.off(Game.EVENT_HIDE,this.onHide,this);game.off(Game.EVENT_SHOW,this.onShow,this);this.sounds.dispose();this.recorder.dispose();this.releaseRankCanvas();this.platform.dispose();this.studioFrame?.destroy();this.bootAttempt++;for(const f of this.bootFrames)f.destroy();this.bootFrames=[];for(const f of this.plotFrames.values())f.destroy();this.plotFrames.clear();this.plotTextures.clear();this.ui.destroy();this.world.destroy()}
 private onHide(){this.hidden=true;this.clearXPFeedback();this.sounds.hide();this.resetInput();if(this.mini)this.mini.held=false;this.recorder.hide()}
 private onShow(){this.hidden=false;this.sounds.show();this.recorder.show();if(this.platform.keepAwake)void this.platform.setKeepAwake(true,false);this.anchorControls();if(this.page==='lobby')this.lobby();else if(this.page==='dispatch')this.dispatch();else if(this.page==='rank')this.showRank(this.rankTab);else if(this.page==='daily-reward')this.dailyDeliveryRewards()}
 private resetInput(){
  this.drag=this.down=this.returning=undefined;
  this.spaceHeld=false;
  if(this.run)this.run.held=false;
  this.accelerator?.setPosition(0,BOOST_HOME,0);
  this.accelerator?.setScale(1,1,1);
 }
 private touchStart(e:EventTouch){
  if(this.page!=='run'||this.drag?.id===e.getID()||this.down)return;
  this.down={id:e.getID(),x:e.getUILocation().x};
 }
 private grabBoost(e:EventTouch){
  const b=this.accelerator;
  if(!b||this.page!=='run'||!this.run||this.drag)return;
  const id=e.getID(),pos=e.getUILocation();
  if(this.down?.id===id)this.down=undefined;
  // Preserve the exact grab point, including a new grab partway through the return.
  this.drag={id,offsetX:b.position.x-pos.x,offsetY:b.position.y-pos.y,swipeX:pos.x};
  this.returning=undefined;
  this.run.held=true;
  b.setScale(this.run.feelTrial?.91:.95,this.run.feelTrial?.91:.95,1);
 }
 private touchMove(e:EventTouch){
  if(this.page!=='run'||!this.run)return;
  const id=e.getID(),p=e.getUILocation(),drag=this.drag;
  if(drag&&drag.id===id&&this.accelerator&&this.bottom){
   const {width,height}=screen.windowSize;
   const limitX=W/2-BOOST_RADIUS,limitY=Math.max(H,width?height*W/width:0)/2-BOOST_RADIUS;
   const x=Math.min(limitX,Math.max(-limitX,p.x+drag.offsetX));
   const y=Math.min(limitY,Math.max(-limitY,p.y+drag.offsetY+this.bottom.position.y));
   this.accelerator.setPosition(x,y-this.bottom.position.y,0);
   const dx=p.x-drag.swipeX;
   if(Math.abs(dx)>=(this.run.feelTrial?FEEL.boostSwipe:48)){
    this.run.shift(Math.sign(dx));
    drag.swipeX=p.x;
   }
  }else if(this.down?.id===id){
   const dx=p.x-this.down.x;
   if(this.run.feelTrial?Math.abs(dx)>=FEEL.swipe:Math.abs(dx)>34){this.run.shift(Math.sign(dx));this.down.x=p.x}
  }
 }
 private touchEnd(e:EventTouch){
  const id=e.getID();
  if(this.down?.id===id)this.down=undefined;
  if(this.drag?.id===id&&this.accelerator){
   this.drag=undefined;
   if(this.run)this.run.held=this.spaceHeld;
   const {x,y}=this.accelerator.position;
   this.returning={x,y,elapsed:0};
  }
  if(this.mini)this.mini.held=false;
 }
 private keyDown(e:EventKeyboard){
  if(this.page==='run'){
   if(e.keyCode===KeyCode.ARROW_LEFT||e.keyCode===KeyCode.KEY_A)this.run?.shift(-1);
   if(e.keyCode===KeyCode.ARROW_RIGHT||e.keyCode===KeyCode.KEY_D)this.run?.shift(1);
   if(e.keyCode===KeyCode.SPACE&&this.run)this.run.held=this.spaceHeld=true;
  }else if(this.page==='event'&&this.mini&&e.keyCode===KeyCode.SPACE)this.mini.held=true;
 }
 private keyUp(e:EventKeyboard){
  if(e.keyCode!==KeyCode.SPACE)return;
  this.spaceHeld=false;
  if(this.run)this.run.held=!!this.drag;
  if(this.mini)this.mini.held=false;
 }
 /** The two branding textures are first-scene references, so they are already
  * available as soon as Creator's engine splash hands over. Never fetch them
  * remotely or display a stretched background on tall/short phones. */
 private bootSprite(parent:Node,name:string,texture:Texture2D|null,x:number,y:number,w:number,h:number):Node{
  const n=this.nodeAt(parent,name,x,y,w,h);
  if(texture){const f=new SpriteFrame();f.texture=texture;f.packable=false;f.rect=new Rect(0,0,texture.width||w,texture.height||h);f.originalSize=new Size(texture.width||w,texture.height||h);this.bootFrames.push(f);
   const sp=n.addComponent(Sprite);sp.sizeMode=Sprite.SizeMode.CUSTOM;sp.spriteFrame=f;
   n.getComponent(UITransform)!.setContentSize(w,h);
  }
  return n;
 }
 private fitLoadingBackground(){
  if(!this.bootBackground?.isValid)return;
  const {width,height}=screen.windowSize,fit=Math.min(width/W,height/H)||1;
  const vw=width/fit||W,vh=height/fit||H,cover=Math.max(vw/W,vh/H,1);
  this.bootBackground.getComponent(UITransform)!.setContentSize(W*cover,H*cover);
 }
 private loading(){
  this.clear();this.page='loading';const p=this.content;
  // Background fills the actual visible area while the foreground uses the
  // established 740 × 1334 design and capsule/home-indicator safe anchors.
  const bg=this.bootSprite(p,'LoadingArtwork',this.loadingBackground,W/2,H/2,W,H);this.bootBackground=bg;
  if(!this.loadingBackground)this.panel(bg,-W*2,-H*2,W*5,H*5,'#f7d794',0);
  this.fitLoadingBackground();
  const {top,bottom}=this.controls();
  // The title is independent transparent art with an unchanged aspect ratio.
  if(this.loadingLogo){const ratio=(this.loadingLogo.width||670)/(this.loadingLogo.height||438);const logoWidth=Math.min(540,334*ratio);this.bootSprite(top,'LoadingBrandLogo',this.loadingLogo,370,235,logoWidth,logoWidth/ratio)}
  else this.softShadow(this.text(top,GAME_TITLE,75,120,590,175,69,'#805024',true),'#fff4d0',4,2);
  // One rounded loading card with two clearly distinct zones. The complete
  // standard notice stays under the progress area, including a retry state.
  this.shell(bottom,55,1037,630,269,'outer',36);
  this.icon(bottom,'parcel',105,1070,61);
  this.bootStatus=this.text(bottom,'正在准备骑手系统…',150,1047,365,45,27,'#735037',true,Label.HorizontalAlign.LEFT);
  this.bootPercent=this.text(bottom,'0%',525,1046,127,48,34,'#288470',true,Label.HorizontalAlign.RIGHT);
  this.bootTrack=this.surface(bottom,'track',87,1100,566,45);
  const fill=this.nodeAt(bottom,'LoadingProgressFill',96,1122.5,548,28);
  this.bootBar=this.ui.skin(fill,'greenBar',548,28);
  this.bootMarker=this.nodeAt(bottom,'LoadingProgressMarker',96,1122.5,49,49);
  this.icon(this.bootMarker,'bike',W/2,H/2,46);
  this.panel(bottom,91,1156,558,2,'#dfceb5',0);
  // Explicit separate labels: no wrapping, abbreviation, or clipping to a
  // single line. Footer anchors leave the entire 1306px bottom within safe area.
  const header=this.text(bottom,HEALTH_NOTICE_TITLE,91,1162,558,31,25,'#654431',true);
  header.node.name='HealthNoticeTitle';header.enableWrapText=false;
  HEALTH_NOTICE_LINES.forEach((line,i)=>{
   const label=this.text(bottom,line,91,1193+i*26,558,26,24,'#66513e',false);
   label.node.name='HealthNoticeLine'+(i+1);label.enableWrapText=false;label.lineHeight=25;
  });
  this.bootRetry=this.clayButton(bottom,'重试连接',157,1097,426,52,'gold',()=>void this.startLoading(),undefined,28).n;
  this.bootRetry.active=false;
  this.setLoadingProgress(30,'正在连接骑手系统…');
 }
 private setLoadingProgress(percent:number,status:string){
  if(this.page!=='loading')return;
  const value=Math.max(0,Math.min(100,Math.round(percent)));
  if(this.bootStatus?.node?.isValid)this.bootStatus.string=status;
  if(this.bootPercent?.node?.isValid)this.bootPercent.string=value+'%';
  if(this.bootBar?.node?.isValid){
   const width=548*value/100;this.bootBar.node.active=width>0;
   this.bootBar.node.setPosition(width/2,0,0);
   this.bootBar.setContentSize(width/this.bootBar.node.scale.x,this.bootBar.height);
  }
  if(this.bootMarker?.isValid){this.bootMarker.active=value>0;this.bootMarker.setPosition(96-W/2+548*value/100,H/2-1122.5,0)}
 }
 private async startLoading(){
  if(this.busy)return;
  await this.action(async()=>{
   const attempt=++this.bootAttempt;this.loading();let loaded=0,ready=false,failed=false;
   // Readable minimum overlaps real loading, rather than adding a second wait.
   const readable=new Promise<void>(resolve=>this.scheduleOnce(resolve,HEALTH_NOTICE_MIN_SECONDS));
   const keys=['PlotSetupA','PlotSetupB','PlotReveal'];
   const current=()=>this.node.isValid&&attempt===this.bootAttempt&&this.page==='loading';
   const update=()=>{if(current()&&!failed)this.setLoadingProgress(30+loaded*10+(ready?40:0),ready?'正在整理奇遇素材…':'正在连接骑手系统…')};
   // Advance only on completed milestones, not a fake timer. Optional comic
   // textures failing warm-up can still be fetched by their individual event.
   const art=keys.map(key=>new Promise<void>(resolve=>{
    const done=()=>{loaded++;update();resolve()};
    if(this.plotTextures.has(key)){done();return}
    resources.load('events/'+key+'/texture',Texture2D,(err,tex)=>{if(!err&&tex&&this.node.isValid)this.plotTextures.set(key,tex);done()});
   }));
   try{
    await this.service.init();ready=true;update();
    await Promise.all(art);
    if(!current())return;
    this.setLoadingProgress(100,'骑手系统已就绪！');
    await readable;if(current())this.lobby();
   }catch{
    failed=true;if(!current())return;
    this.setLoadingProgress(30+loaded*10,'连接失败，请重试');
    if(this.bootRetry?.isValid)this.bootRetry.active=true;if(this.bootTrack?.isValid)this.bootTrack.active=false;if(this.bootBar?.node?.isValid)this.bootBar.node.active=false;if(this.bootMarker?.isValid)this.bootMarker.active=false;
   }
  })
 }
 private image(p:Node,kind:Icon,x:number,y:number,w:number,h:number){
  const n=this.nodeAt(p,kind,x,y,w,h);
  return this.ui.sprite(n,kind);
 }
 private icon(p:Node,kind:Icon,x:number,y:number,size:number){
  return this.image(p,kind,x,y,size,size);
 }
 private press(n:Node,fn:()=>void,click=true){
  const release=()=>n.setScale(1,1,1);
  n.on(Node.EventType.TOUCH_START,(e:EventTouch)=>{e.propagationStopped=true;n.setScale(.97,.97,1)});
  n.on(Node.EventType.TOUCH_CANCEL,release);
  n.on(Node.EventType.TOUCH_END,(e:EventTouch)=>{e.propagationStopped=true;release();this.sounds.ensureMusic();if(click)this.sounds.play('tap');fn()});
 }
 private soundToggle(x:number,y:number){
  const button=this.badge(x,y,58,58);
  button.name='SoundToggle';
  const kind=()=>this.sounds.enabled?'speaker':'muted';
  const icon=this.icon(this.top!,kind(),x+29,y+29,31);
  this.press(button,()=>{this.sounds.toggle();icon.spriteFrame=this.ui.frame(kind())},false);
 }
 private candy(p:Node,tone:Skin,x:number,y:number,w:number,h:number,fn?:()=>void){
  const n=this.nodeAt(p,'Button',x+w/2,y+h/2,w,h);
  this.ui.skin(n,tone,w,h);
  if(fn)this.press(n,fn);
  return n;
 }
 private raised(p:Node,txt:string,x:number,y:number,w:number,h:number,size:number,shade='#71392190',color='#fffdf3'){
  return this.softShadow(this.text(p,txt,x,y+3,w,h,size,color,true),shade);
 }
 private closeCard(y:number,close=()=>this.returnFromUtility()){
  this.clayButton(this.modal,'×',606,y,56,56,'cream',close,undefined,37);
 }
 private returnFromUtility(){if(this.page==='settings'&&this.settingsParent){this.settingsParent=false;this.gameSettings();return}if(this.utilityOrigin==='dispatch')this.dispatch(this.dispatchTab);else this.lobby()}
 private get videoEnabled(){return this.platform.canRecordVideo&&this.recorder.state().state!=='unsupported'}
 private shareCard(title?:string){if(!this.platform.shareCard(title))this.notice('暂时无法打开分享，请稍后重试')}
 private businessBody?:Node;
 private businessFooter?:Node;
 private historyViewport?:UITransform;
 private businessTop=105;
 private businessPage(active:number){
  this.clear();
  this.businessTop=active===0?73:105;
  this.world.showLobby(C.currentGear(this.s),undefined,C.currentTheme(this.s));
  this.world.hidePreview();
  // Fill the full visible canvas, including SHOW_ALL extensions. No baked UI or fake capsule.
  this.panel(this.content,-W,-H,W*3,H*3,'#f5f1e6',0);
  const {top,bottom}=this.controls();
  this.businessBody=this.nodeAt(top,'BusinessBody',W/2,H/2,W,H);
  this.businessFooter=this.nodeAt(bottom,'BusinessFooter',W/2,H/2,W,H);
  this.anchorControls();
  this.navigation(this.businessFooter,active);
  return this.businessBody;
 }
 private refText(p:Node,str:string,x:number,y:number,w:number,h:number,size=28,color='#332a23',bold=false,align=Label.HorizontalAlign.LEFT){
  const l=this.text(p,str,x,y,w,h,size,color,bold,align);
  l.fontFamily='sans-serif';l.enableWrapText=false;
  // One clean glyph layer (no cloned offset text, even on colored buttons).
  return l;
 }
 private refCard(p:Node,x:number,y:number,w:number,h:number,r=25,skin:Skin='refCard'){
  return this.surface(p,skin,x,y,w,h,r);
 }
 private refBtn(p:Node,txt:string,x:number,y:number,w:number,h:number,skin:Skin,fn?:()=>void,size=30,ink='#583916',icon?:Icon){
  const n=this.nodeAt(p,'ClayAction',x+w/2,y+h/2,w,h);
  const pills:Partial<Record<Skin,Skin>>={refGold:'refGoldPill',refTeal:'refTealPill',refBlue:'refBluePill',refCoral:'refCoralPill',refCream:'refCreamPill'};
  this.ui.skin(n,pills[skin]||skin,w,h,Math.min(36,h/2));
  const d=icon?Math.min(44,h*.61):0;
  if(icon)this.icon(n,icon,W/2-w/2+30,H/2,d);
  const l=this.localLabel(n,txt,d/2,0,w-18-d,h-6,size,ink,true);
  l.fontFamily='sans-serif';l.enableWrapText=false;
  if(ink.startsWith('#fff'))this.softShadow(l,'#31565069',2,1);
  if(fn)this.press(n,fn);return n;
 }
 private refSegment(p:Node,txt:string,x:number,y:number,w:number,h:number,fn:()=>void,size=28){
  const n=this.nodeAt(p,'ClayAction',x+w/2,y+h/2,w,h);
  const l=this.localLabel(n,txt,0,0,w-12,h-4,size,'#7f6c53',true);l.fontFamily='sans-serif';l.enableWrapText=false;
  this.press(n,fn);return n;
 }
 private navigation(p:Node,active:number){
  this.refCard(p,-18,1200,W+36,145,28);
  const names=['接单','我的统计','总战绩'],icons:Icon[]=['refBike','chart','cup'];
  for(let i=0;i<3;i++){
   const x=34+i*226,selected=i===active;
   const n=this.nodeAt(p,'BusinessNav'+i,x+110,1259,220,106);
   if(selected)this.ui.skin(n,'refGold',220,106,24);
   this.icon(n,icons[i],W/2,H/2-20,55);
   this.refText(n,names[i],W/2-102,H/2+9,204,42,26,selected?'#503114':'#73654e',selected,Label.HorizontalAlign.CENTER);
   if(!selected)this.press(n,[()=>this.dispatch(),()=>this.history(),()=>this.career()][i]);
  }
 }
 private bizTitle(p:Node,title:string){
  this.refBtn(p,'‹',34,128,60,58,'refCream',()=>this.lobby(),42,'#8c7257');
  this.refText(p,title,112,122,365,76,45,'#543b28',true);
 }
 private foodIcon(food:string):Icon{return /奶茶|豆浆|柠檬茶/.test(food)?'tea':/麻辣烫|面条|水饺|米饭/.test(food)?'bowl':'parcel'}
 private money(v:number){return Number.isFinite(v)?String(Math.round(v*10)/10).replace(/\B(?=(\d{3})+(?!\d))/g,','):'0'}
 private safeCount(rows:any[]){return rows.reduce((n,r)=>n+(r.safeDeliveredCount??(r.complete&&r.quality===100&&!r.violations?1:0)),0)}
 private displayTime(at:number){
  const d=new Date(at+8*3600000);return d.toISOString().slice(11,16);
 }
 private currentDate(){return C.dayKey(this.service.now())}
 private lobby(p=this.service.pick()){
  if(this.page==='settle')this.sounds.orderArrived(p.assignmentId,p.accepted);
  this.clear();this.page='lobby';
  const level=C.gearFor(this.s.xp),today=C.dayKey(this.service.now());
  this.lastDay=today;this.world.showLobby(C.currentGear(this.s),p,C.currentTheme(this.s));
  const {top,bottom:root}=this.controls();
  this.press(this.badge(34,63,204,58),()=>this.history(today));
  this.icon(top,'calendar',63,92,33);
  this.text(top,'今日模拟收入\n'+C.stats(this.s,today).income,84,65,140,53,21,'#906846',true);
  const settings=this.badge(253,63,57,58);settings.name='GameSettings';this.press(settings,()=>this.gameSettings());
  this.icon(top,'gear',281,92,31);
  if(this.videoEnabled){
   const record=this.badge(325,63,57,58);record.name='RecordToggle';
   this.press(record,()=>{
    this.service.recording(!this.s.recording);this.lobby();
    this.notice(this.s.recording?'已开启录屏设置':'已关闭录屏设置');
   });
   this.icon(top,'camera',354,92,31);
   if(!this.s.recording)this.panel(top,338,89,32,5,'#ff6742',2.5).setRotationFromEuler(0,0,45);
  }else if(this.platform.canShareCard){
   const share=this.badge(325,63,57,58);share.name='CardShare';
   this.press(share,()=>this.shareCard());
   this.icon(top,'message',354,92,31);
  }
  const soundX=this.videoEnabled||this.platform.canShareCard?397:325;
  this.soundToggle(soundX,63);
  if(this.service.canClearProgress){
   const gm=this.clayButton(top,'GM',soundX+68,63,55,58,'cream',()=>this.gm(),undefined,21);
   gm.l.enableWrapText=gm.shadow.enableWrapText=false;
  }
  if(this.pilotPreview||this.service.gmTesting)this.infoPill(top,this.service.gmTesting?'GM测试 · 不计入正式记录':'跑酷试验 · 不计入正式记录',34,137,370,40,'#e0efce','#397b56',21);
  const rank=this.refBtn(top,'排行榜',34,this.pilotPreview||this.service.gmTesting?188:135,204,56,'refCream',()=>this.showRank('daily'),27,'#69492e','cup');
  rank.name='LobbyIncomeRank';
  const work=C.dailyRewardProgress(this.s,today),rewardY=(this.pilotPreview||this.service.gmTesting?188:135)+66;
  const milestone=this.refCard(top,34,rewardY,262,76,22,'refCream');milestone.name='DailyDeliveryReward';
  this.press(milestone,()=>this.dailyDeliveryRewards());
  this.icon(top,'cup',67,rewardY+33,38);
  this.refText(top,work.next?'冲单奖 '+work.orders+'/'+work.next.orders:'冲单奖 全部达标',92,rewardY+5,190,34,24,'#704c2d',true);
  this.refText(top,work.next?'下档 +'+work.next.bonus+' 模拟元 ›':'今日奖励 +'+work.earned+' ›',92,rewardY+36,190,32,20,'#568465',true);
  const dispatchSettings=this.refBtn(root,'接单设置',226,875,288,60,'refCream',()=>this.settings(),30,'#67482d','gear');
  dispatchSettings.name='LobbyDispatchSettings';
  const open=this.candy(root,'gold',164,957,412,132,()=>this.dispatch());open.name='OpenDispatch';
  this.icon(root,'bike',257,1024,78);
  this.raised(root,p.accepted?'继续本单':'开始跑单',302,980,220,80,46);
  this.candy(root,'mintBlock',78,1133,280,132,()=>this.gear());
  this.icon(root,'arrow',143,1198,62);
  this.raised(root,'Lv.'+(level+1),171,1150,152,50,34);
  this.raised(root,'装备成长',170,1197,154,47,27);
  this.candy(root,'blueBlock',382,1133,280,132,()=>this.career());
  this.icon(root,'cup',444,1198,64);
  this.raised(root,'模拟 '+C.stats(this.s).income,481,1150,148,50,30);
  this.raised(root,'总战绩',478,1197,154,47,27);
 }
 private dailyDeliveryRewards(){
  const day=C.dayKey(this.service.now()),work=C.dailyRewardProgress(this.s,day);
  this.lastDay=day;this.page='daily-reward';this.shade();const p=this.modal;
  this.shell(p,40,213,660,1000);this.titleCard('每日冲单奖励','gold',155,510,39);
  this.refCard(p,74,292,592,148,26,'refTeal');
  this.refText(p,'今日完成 '+work.orders+' 单',94,305,552,48,35,'#fffdf2',true,Label.HorizontalAlign.CENTER);
  this.refText(p,'已自动入账 +'+work.earned+' 模拟元',94,355,552,40,26,'#e7f3dd',true,Label.HorizontalAlign.CENTER);
  const to=work.next?.orders||C.DAILY_DELIVERY_REWARDS[C.DAILY_DELIVERY_REWARDS.length-1].orders;
  this.panel(p,105,409,530,12,'#2f6f66',6);
  if(work.orders>0)this.panel(p,105,409,Math.max(12,530*Math.min(1,work.orders/to)),12,'#ffe4a0',6);
  work.milestones.forEach((v:any,i:number)=>{
   const y=464+i*94;
   this.refCard(p,75,y,590,83,20,v.paid?'refTeal':'refCream');
   const ink=v.paid?'#fffdf4':'#6c4c2f';
   this.icon(p,v.paid?'check':'coin',116,y+42,44);
   this.refText(p,'完成 '+v.orders+' 单',154,y+5,230,42,30,ink,true);
   this.refText(p,v.paid?'已自动入账':v.reached?'旧记录已达标':'还需 '+Math.max(0,v.orders-work.orders)+' 单',155,y+44,268,32,21,v.paid?'#e5f0df':'#88765b');
   this.refText(p,'+'+v.bonus,480,y+7,157,66,38,v.paid?'#fff4b5':'#a57531',true,Label.HorizontalAlign.RIGHT);
  });
  this.refText(p,'每日 05:00 重置 · 达标自动结算，不影响经验',83,952,574,41,23,'#927354',true,Label.HorizontalAlign.CENTER);
  this.refText(p,'模拟奖励 · 安全配送优先',83,999,574,36,21,'#927354',false,Label.HorizontalAlign.CENTER);
  this.refBtn(p,'返回大厅',85,1080,570,86,'refGold',()=>this.lobby(),34,'#68401e','home');
 }
 private releaseRankCanvas(){
  ++this.rankEpoch;
  const r=this.rankCanvas;this.rankCanvas=undefined;
  if(r){if(r.node.isValid)r.node.active=false;r.frame.destroy();r.texture.destroy()}
  this.platform.hideFriendIncome();
 }
 private rankAllowed(){return !this.pilotPreview&&!this.service.gmTesting&&this.platform.canFriendRank}
 private rankMoney(v:number){return this.money(v)}
 private showRank(tab:'daily'|'friend'='daily',error=''){
  this.page='rank';this.rankTab=tab;this.shade();const p=this.modal,epoch=this.rankEpoch;
  this.shell(p,40,161,660,1053);this.titleCard('收入排行榜','blue',108,458,40);this.closeCard(181,()=>this.lobby());
  this.refCard(p,70,235,600,69,30,'refCream');
  this.refBtn(p,'当日收入榜',76,240,289,58,tab==='daily'?'refGold':'refCream',()=>this.showRank('daily'),29,tab==='daily'?'#583916':'#7b654f');
  this.refBtn(p,'微信好友榜',375,240,289,58,tab==='friend'?'refTeal':'refCream',()=>this.showRank('friend'),29,tab==='friend'?'#fffdf5':'#7b654f');
  this.refBtn(p,'返回大厅',88,1104,564,80,'refGold',()=>this.lobby(),35,'#68401e','home');
  if(tab==='daily'){
   const now=this.service.now(),today=C.dayKey(now),stats=C.stats(this.s,today);
   const name=this.s.nickname||this.s.name||C.GEAR[C.gearFor(this.s.xp)].name;
   const rank=dailyIncomeRank(now,stats.income,name,stats.orders);this.rankSlot=Math.floor((now+3*3600000)/600000);
   this.refText(p,'单机模拟 · 05:00 更新',82,308,576,38,24,'#917052',true,Label.HorizontalAlign.CENTER);
   rank.top.forEach((r,i)=>{
    const y=353+i*54,hi=i<3;
    this.refCard(p,72,y,596,50,15,r.self?'refTeal':'refCream');
    const tone=r.self?'#fffdf4':'#735438';
    if(hi)this.icon(p,(['first','second','third'] as Icon[])[i],103,y+25,39);
    else this.refText(p,String(r.rank),82,y+1,42,48,23,tone,true,Label.HorizontalAlign.CENTER);
    this.refText(p,r.self?'我 · '+r.name:r.name,133,y+1,280,48,25,tone,true);
    this.refText(p,r.orders+'单',410,y+1,82,48,20,r.self?'#fffdf4':'#a18b73',false,Label.HorizontalAlign.RIGHT);
    this.refText(p,this.rankMoney(r.income),498,y+1,153,48,27,r.self?'#fffdf4':r.income<0?'#bc5e50':'#3e8767',true,Label.HorizontalAlign.RIGHT);
   });
   this.refCard(p,72,902,596,98,22,'refTeal');
   this.refText(p,'我的名次',91,913,128,34,22,'#edf7df',true);
   this.refText(p,'第 '+rank.self.rank+' 名',91,947,165,41,30,'#fffdf2',true);
   this.refText(p,rank.self.name,260,912,280,38,26,'#fffdf2',true);
   this.refText(p,stats.orders+' 单 · 净收入',260,951,210,37,22,'#e7f3e5');
   this.refText(p,this.rankMoney(rank.self.income),470,940,178,49,35,'#fffdf2',true,Label.HorizontalAlign.RIGHT);
   this.refText(p,'虚拟骑手参考 · 非真实联网玩家',79,1018,582,34,23,'#94765a',true,Label.HorizontalAlign.CENTER);
   this.refText(p,'营业日 '+rank.day+' · 约每10分钟有变化',80,1052,580,34,21,'#a78c71',false,Label.HorizontalAlign.CENTER);
   return;
  }
  this.refText(p,'累计模拟净收入 · 真实微信好友',82,308,426,43,22,'#927254',true);
  if(!this.rankAllowed()){
   this.icon(p,'cup',370,548,130);
   this.refText(p,this.service.gmTesting||this.pilotPreview?'GM测试不上传好友榜':'微信小游戏内可使用',91,650,558,50,31,'#76543b',true,Label.HorizontalAlign.CENTER);
   this.refText(p,'此处不会以随机虚拟数据冒充真实好友',75,711,590,46,23,'#927354',false,Label.HorizontalAlign.CENTER);
   return;
  }
  if(!this.platform.friendRankOptedIn||error){
   this.icon(p,'cup',370,500,134);
   this.refText(p,error||'授权后查看好友收入榜',84,590,572,50,30,'#67482d',true,Label.HorizontalAlign.CENTER);
   this.text(p,'仅同步游戏里的累计模拟净收入。好友昵称和关系链仅在微信开放数据域展示。',94,659,552,118,27,'#8f7154');
   this.refBtn(p,error?'重新授权并查看':'授权并查看',106,805,528,92,'refTeal',()=>void this.action(async()=>{
    const ok=await this.platform.friendRankAuthorization(!!error);
    if(this.page==='rank'&&this.rankTab==='friend'&&this.rankEpoch===epoch)this.showRank('friend',ok?'':'授权未开启 · 可重试');
   }),33,'#fffdf5','check');
   return;
  }
  this.refText(p,'正在读取微信好友…',90,606,560,50,28,'#8f7255',true,Label.HorizontalAlign.CENTER);
  // A previous explicit opt-in may have been revoked; do not prompt or show
  // relation data silently when authorization or score sync fails.
  void (async()=>{
   const score=C.stats(this.s).income,ok=await this.platform.syncFriendIncome(score);
   if(this.page!=='rank'||this.rankTab!=='friend'||this.rankEpoch!==epoch)return;
   if(!ok){this.showRank('friend','好友数据暂不可用');return}
   const canvas=this.platform.showFriendIncome(score);
   if(!canvas){this.showRank('friend','好友组件暂不可用');return}
   const node=this.nodeAt(p,'WeChatFriendIncomeCanvas',370,720,FRIEND_RANK_WIDTH,FRIEND_RANK_HEIGHT);
   // Opaque cream backing covers loading prompt; only the sub-context canvas
   // conveys private friend data. No pixel readback, no fabricated names.
   this.ui.skin(node,'refCream',FRIEND_RANK_WIDTH,FRIEND_RANK_HEIGHT,21);
   const image=this.nodeAt(node,'FriendRankTexture',W/2,H/2,FRIEND_RANK_WIDTH,FRIEND_RANK_HEIGHT);
   const sprite=image.addComponent(Sprite);sprite.sizeMode=Sprite.SizeMode.CUSTOM;
   const texture=new Texture2D();texture.reset({width:FRIEND_RANK_WIDTH,height:FRIEND_RANK_HEIGHT});
   const frame=new SpriteFrame();frame.texture=texture;sprite.spriteFrame=frame;
   this.rankCanvas={node,texture,frame,canvas,age:0};this.updateRankCanvas(1);
   this.refBtn(p,'刷新',515,307,149,48,'refCream',()=>this.showRank('friend'),23,'#7d654d');
  })();
 }
 private updateRankCanvas(dt:number){
  const r=this.rankCanvas;if(!r||!r.node.isValid)return;r.age+=dt;if(r.age<.16)return;r.age=0;
  try{r.texture.uploadData(r.canvas as unknown as HTMLCanvasElement)}catch{}
 }
 private dispatchTab=0;
 private dispatch(tab?:number){
  const active=this.service.pick(),level=C.gearFor(this.s.xp),today=this.currentDate(),stats=C.stats(this.s,today),info=C.refusalInfo(this.s,this.service.now());
  const modes=['normal','urgent','pair'] as const;
  this.dispatchTab=tab??(this.page==='dispatch'?this.dispatchTab:Math.max(0,modes.indexOf(active.mode)));
  const selected=this.dispatchTab,mode=modes[selected],offer=C.modeOffer(this.s,mode,this.service.now()),next=C.previewOffer(this.s,mode,this.service.now());
  this.page='dispatch';this.lastDay=today;this.sounds.orderArrived(active.assignmentId,active.accepted);
  const b=this.businessPage(0),foot=this.businessFooter!,headerY=this.businessTop;
  this.refBtn(b,'‹',34,headerY,62,62,'refCream',()=>this.lobby(),43,'#8c7257');
  const hearing=this.refCard(b,107,headerY,144,62,29,'refCream');hearing.name='DispatchSettings';this.press(hearing,()=>this.settings());
  this.icon(b,'bolt',130,headerY+31,32);
  this.refText(b,active.accepted?'配送中':'听单中',149,headerY+4,95,54,25,'#367c69',true);
  const reserveGM=this.service.canClearProgress&&(this.videoEnabled||this.platform.canShareCard);
  let right=reserveGM?435:504;
  this.refBtn(b,'今日模拟 '+this.money(stats.income)+' ›',267,headerY,right-284,62,'refCream',()=>this.history(today),27,'#65513a',reserveGM?undefined:'chart');
  if(this.videoEnabled){
   const rec=this.refCard(b,right,headerY,58,58,27,'refCream');rec.name='RecordToggle';this.icon(b,'camera',right+29,headerY+29,31);
   if(!this.s.recording)this.panel(b,right+14,headerY+28,30,4,'#e17652',2).setRotationFromEuler(0,0,45);
   this.press(rec,()=>{this.service.recording(!this.s.recording);this.dispatch(selected);this.notice(this.s.recording?'已开启录屏设置':'已关闭录屏设置')});right+=69;
  }else if(this.platform.canShareCard){
   const share=this.refCard(b,right,headerY,58,58,27,'refCream');share.name='CardShare';this.icon(b,'message',right+29,headerY+29,31);this.press(share,()=>this.shareCard());right+=69;
  }
  const snd=this.refCard(b,right,headerY,58,58,27,'refCream');snd.name='SoundToggle';
  const sndIcon=this.icon(b,this.sounds.enabled?'speaker':'muted',right+29,headerY+29,30);
  this.press(snd,()=>{this.sounds.toggle();sndIcon.spriteFrame=this.ui.frame(this.sounds.enabled?'speaker':'muted')},false);
  const gear=this.refCard(b,right+69,headerY,58,58,27,'refCream');gear.name='DispatchGear';this.icon(b,'gear',right+98,headerY+29,31);this.press(gear,()=>this.gameSettings());
  if(this.service.canClearProgress)this.refBtn(b,'GM',right+138,headerY,64,58,'refCream',()=>this.gm(),22,'#785d43');
  // Three raised folder tabs: top rounded edge, flat lower seam and a continuous sheet.
  // Mode selection does not reroll the single system-assigned order.
  const normalCount=active.accepted?(active.mode==='normal'?1:0):C.longOffer(this.s,this.service.now())?.available?2:1;
  const names=['新任务 ('+normalCount+')','高价急单','顺路拼单'];
  const tones:Skin[]=['refGold','refCoral','refTeal'];
  for(let i=0;i<3;i++){
   const x=34+i*226,chosen=i===selected;
   const t=this.nodeAt(b,'OrderTab'+i,x+108,213,216,82);
   if(chosen)this.ui.skin(t,tones[i],216,82,23);else this.ui.skin(t,'flat',216,82,23,this.color('#eee2cb'));
   if(i>0&&chosen)this.icon(t,i===1?'fire':'pin',W/2-79,H/2-4,34);
   const l=this.localLabel(t,names[i],i>0&&chosen?14:0,4,208-(i>0&&chosen?32:0),64,31,chosen&&i>0?'#fffdf5':'#69472b',true);
   l.fontFamily='sans-serif';l.enableWrapText=false;
   if(!chosen)this.press(t,()=>this.dispatch(i));
  }
  this.panel(b,0,241,740,872,'#faf7ed',0);
  if(selected===0)this.surface(b,'refGoldPill',63,235,160,13);
  const gearAdvice=this.panel(b,35,265,670,64,selected===1?'#fce3d5':'#dcebea',16);gearAdvice.name='GearAdvice';this.press(gearAdvice,()=>this.gear());
  this.icon(b,selected===1?'fire':'spark',72,294,34);
  const forecast=climateFor(offer?.order?offer:active),climateText=forecast.sceneName+' · '+forecast.weatherName+' · '+forecast.periodName+(forecast.weatherBonus?' · 天气补贴 +'+forecast.weatherBonus+(selected===2?'/单':''):'');
  const banner=this.service.gmTesting?'GM测试 · 不计入正式记录':this.pilotPreview?'跑酷试验 · 不计入正式记录':climateText+(selected===0?' · 自动派单':'');
  this.refText(b,banner,102,266,585,30,23,selected===1?'#a45136':'#376b6d',true,Label.HorizontalAlign.CENTER);
  const adviceOrder=offer?.order?offer:active,deadline=C.timingFor(adviceOrder.order,adviceOrder.index,C.currentGear(this.s)).deadline;
  const rec=recommendEquipment(level,adviceOrder,forecast,deadline);
  const advice=active.accepted?'本单装备已锁定 · 可设置下一单 ›':'推荐 '+C.GEAR[rec.vehicle].model+' ＋ '+themeSpec(rec.theme).name+' · 去换装 ›';
  this.refText(b,advice,100,297,588,30,22,'#52775e',true,Label.HorizontalAlign.CENTER);
  const isPair=mode==='pair',firstY=344,firstH=isPair?434:374,secondY=firstY+firstH+20,secondH=1111-secondY;
  if(offer&&'order' in offer&&offer.order)this.offerCard(b,offer,firstY,firstH,true,info);
  else{
   this.refCard(b,34,firstY,672,firstH,27);
   this.icon(b,'parcel',370,firstY+132,115);
   this.refText(b,offer?.reason||'暂无可用订单',64,firstY+190,612,64,33,'#79543b',true,Label.HorizontalAlign.CENTER);
   this.refBtn(b,'返回新任务',70,firstY+firstH-90,600,65,'refGold',()=>this.dispatch(0),31);
  }
  if(next?.order)this.offerCard(b,next,secondY,secondH,false,info);
  else{this.refCard(b,34,secondY,672,secondH,28);this.refText(b,'暂无后续订单预览',70,secondY+60,600,70,30,'#876e54',true,Label.HorizontalAlign.CENTER);}
  // Refresh does not select an order, and never changes a confirmed assignment.
  // A real, explicit rewarded-ad action only appears after the free allowance is used.
  const refresh=C.refreshInfo(this.s,this.service.now()),pendingReward=this.service.hasPendingRefreshReward;
  const free=refresh.available&&refresh.remaining>0,credit=refresh.available&&!free&&refresh.credits>0;
  const ad=refresh.available&&!free&&!credit&&!pendingReward&&refresh.adRemaining>0&&this.service.canRefreshAd;
  const enabled=pendingReward||free||credit||ad;
  const refreshLabel=pendingReward?'领取刷新奖励':free?'免费刷新 '+refresh.remaining+'/'+refresh.limit:credit?'奖励刷新 '+refresh.credits:ad?'看广告刷新 '+refresh.adRemaining:
   active.accepted?'已接单不可刷新':this.s.nextOrder<3?'前三单后开放':!refresh.available?'暂无可刷订单':'今日刷新已用完';
  this.refBtn(foot,refreshLabel,34,1124,304,63,ad?'refGold':'refCream',enabled?()=>void this.refreshDispatch(active.assignmentId,ad||pendingReward):undefined,26,enabled?'#73573c':'#a18c76',ad?'camera':undefined);
  const pendingAd=this.service.orderRewardPending,simFilm=this.service.canSimulateOrderAd,showFilm=offer?.available&&(this.service.canOrderAd('spill-film')||this.service.canClearProgress);
  if(pendingAd)this.refBtn(foot,'领取配送广告奖励',351,1124,355,63,'refGold',()=>void this.prepareFilm(true),25,'#73573c','camera');
  else if(showFilm){
   const prepared=active.spillFilm===true,available=(this.service.canOrderAd('spill-film')||simFilm)&&!prepared;
   const label=prepared?(active.checkpoint?.spillFilmUsed?'防洒膜已使用':'防洒膜已备好'):available?(simFilm?(active.accepted?'GM模拟广告 · 防洒膜':'GM接单 · 模拟防洒膜'):(active.accepted?'看广告 · 防洒膜':'接单 · 广告防洒膜')):'防洒膜 · 广告位待配置';
   this.refBtn(foot,label,351,1124,355,63,available?'refGold':prepared?'refTeal':'stone',available?()=>void this.prepareFilm(false,simFilm):undefined,25,available?'#73573c':prepared?'#fffdf6':'#a18c76',available?'camera':undefined);
  }else this.refBtn(foot,active.accepted?'本单已接单':'正在听单中…',351,1124,355,63,'refTeal',undefined,29,'#fffdf6','bolt');
 }
 private orderAdMessage(result:any){
  if(!result.ok)return result.message||'广告奖励未领取';
  return (result.simulation?'GM模拟 · ':'')+(result.kind==='company-fine'?'公司模拟代缴 +'+result.amount:result.kind==='settlement-bonus'?'额外奖励 +'+result.amount+' 模拟元 · +'+result.xp+' EXP':result.kind==='rescue'?'本单补救机会已领取':'防洒膜已备好 · 下一次餐损减半');
 }
 private async prepareFilm(recover=false,simulate=false){
  await this.action(async()=>{
   if(this.page!=='dispatch')return;
   let result:any;
   if(recover||this.service.orderRewardPending)result=await this.service.recoverOrderReward();
   else{
    if(!(simulate?this.service.canSimulateOrderAd:this.service.canOrderAd('spill-film')))return;
    let assigned=this.service.pick();const mode=(['normal','urgent','pair'] as const)[this.dispatchTab];
    if(!C.modeOffer(this.s,mode,this.service.now())?.available||assigned.spillFilm)return;
    // Explicit "接单 · 广告防洒膜" click accepts this actual order. Even if
    // the video is closed early, the user can immediately continue that order.
    if(!assigned.accepted){const accepted=await this.service.command('accept',{assignmentId:assigned.assignmentId,mode});if(!accepted.ok){this.notice(accepted.message);return}assigned=this.service.pick();}
    result=await this.service.watchOrderAd('spill-film',assigned.assignmentId,undefined,simulate);
   }
   if(this.page==='dispatch')this.dispatch(this.dispatchTab);
   if(result.ok&&['company-fine','settlement-bonus'].includes(result.kind)&&this.rankAllowed()&&this.platform.friendRankOptedIn)void this.platform.syncFriendIncome(C.stats(this.s).income);
   this.notice(this.orderAdMessage(result));
  })
 }
 private async refreshDispatch(assignmentId:string,ad:boolean){
  await this.action(async()=>{
   if(this.page!=='dispatch')return;
   const result=ad?await this.service.refreshWithAd(assignmentId):await this.service.command('refresh',{assignmentId});
   if(this.page==='dispatch')this.dispatch(this.dispatchTab);
   this.notice(result.ok?(ad&&!result.refreshed?'已获得刷新次数，可下次使用':'系统已重新派单'):result.message);
  });
 }
 private gm(){
  const origin=this.page;
  if((origin!=='lobby'&&origin!=='dispatch')||this.busy||!this.service.canClearProgress)return;
  this.page='gm';
  // Stage is the actual progression slot, not merely a template ID: events,
  // obstacle timing and the temporary long second-order trial all follow it.
  let stage=Math.max(1,Math.min(C.orders.length,this.service.pick().index%C.orders.length+1)),gear=C.gearFor(this.s.xp);
  const cancel=()=>{
   if(this.page!=='gm')return;
   this.modal.destroyAllChildren();this.content.active=true;this.page=origin;
  };
  const resetRun=()=>{
   this.recorder.finish(this.attempt);this.run=undefined;this.mini=undefined;this.attempt='';
   this.settlingInput=this.lastResult=undefined;
  };
  const draw=()=>{
   this.shade();const p=this.modal,testing=this.service.gmTesting,template=C.orders[stage-1];
   this.shell(p,40,129,660,1070);
   this.titleCard('GM · 订单体验','blue',78,470,36);
   this.closeCard(153,cancel);
   this.shell(p,70,230,600,96,'well',25);
   this.refText(p,testing?'GM测试存档（独立）':this.pilotPreview?'跑酷试验存档':'本机游戏存档',90,237,560,39,28,'#6d4a2d',true);
   this.refText(p,'当前 Lv.'+(C.gearFor(this.s.xp)+1)+'  ·  '+this.s.xp+' EXP  ·  已完成 '+C.stats(this.s).orders+' 单',90,276,560,42,24,'#88694f');
   this.refText(p,'指定订单 · 30单',72,337,594,44,29,'#5b3a27',true);
   for(let i=0;i<C.orders.length;i++){
    const x=75+i%6*99,y=390+Math.floor(i/6)*67;
    const n=this.refBtn(p,String(i+1).padStart(2,'0'),x,y,91,58,i+1===stage?'refGold':'refCream',()=>{stage=i+1;draw()},28,i+1===stage?'#573617':'#7e654e');
    n.name='GMOrder:'+String(i+1).padStart(2,'0');
   }
   this.refText(p,'第 '+stage+' 单 · '+template.food+' · '+template.place,75,727,590,42,25,'#5b3a27',true,Label.HorizontalAlign.CENTER);
   this.refText(p,'指定骑手等级',73,780,592,43,29,'#5b3a27',true);
   C.GEAR.forEach((g,i)=>{
    const n=this.refBtn(p,'Lv.'+(i+1),75+i*149,827,141,59,gear===i?'refTeal':'refCream',()=>{gear=i;draw()},29,gear===i?'#fffdf5':'#7e654e');
    n.name='GMLevel:'+(i+1);
   });
   this.refText(p,C.GEAR[gear].name+' · '+C.GEAR[gear].model+' · '+C.GEAR[gear].xp+' EXP',73,891,592,40,24,'#437e69',true,Label.HorizontalAlign.CENTER);
   this.refBtn(p,'进入测试',75,942,396,75,'refGold',()=>void this.action(async()=>{
    if(this.page!=='gm')return;
    this.service.startGM(stage,gear);resetRun();this.dispatch(0);this.notice('已进入独立GM测试');
   }),34,'#583916','bike');
   this.refBtn(p,'升一级',483,942,182,75,gear<C.GEAR.length-1?'refTeal':'refCream',gear<C.GEAR.length-1?()=>{gear++;draw()}:undefined,27,gear<C.GEAR.length-1?'#fffdf5':'#a18c76');
   this.refText(p,testing?'测试数据不会写入原存档，清除仅重置试跑':'确认清除后无法恢复本机存档；试跑不影响正式记录',74,1025,594,38,22,'#b54b37',true,Label.HorizontalAlign.CENTER);
   if(testing)this.refBtn(p,'退出测试',75,1069,186,75,'refTeal',()=>void this.action(async()=>{
    if(this.page!=='gm')return;const order=this.service.endGM();resetRun();this.lobby(order);this.notice('已恢复原存档');
   }),26,'#fffdf5');
   else this.refBtn(p,'取消',75,1069,186,75,'refCream',cancel,28,'#785d43');
   this.refBtn(p,'确认清除',273,1069,392,75,'refCoral',()=>void this.action(async()=>{
    if(this.page!=='gm')return;const order=this.service.clearProgress();resetRun();this.lobby(order);
    this.notice(testing||this.pilotPreview?'试跑已重置':'已清除游戏进度，回到第一单');
   }),28,'#fffdf5');
  };
  draw();
 }
 private offerCard(b:Node,o:any,y:number,h:number,current:boolean,refusal:any){
  const mode=o.mode,pair=mode==='pair',urgent=mode==='urgent',long=!!o.order.longTrial,longChoice=long&&!current,live=(current||longChoice)&&o.available;
  const modeColor=urgent?'#d97551':pair?'#579a98':'#dca82c',skin:Skin=urgent?'refCoral':pair?'refTeal':'refGold';
  if(urgent||pair){this.refCard(b,34,y,672,h,28,urgent?'refCoral':'refTeal');this.refCard(b,40,y+3,663,h-6,25)}
  else this.refCard(b,34,y,672,h,27);
  const base=o.base||o.order,second=o.secondary,plan=C.routePlan(o.order,o.index,o.accepted?C.rideGear(o,this.s.xp):C.equippedGear(this.s));
  const deadline=plan.timing.deadline;
  const badge=long?deadline+'s 长途':pair?'2单顺路':urgent?deadline+'s 急单':deadline+'s';
  this.refBtn(b,badge,58,y+20,pair?129:135,43,pair?'refTeal':'refCoral',undefined,25,'#fffdf5');
  let nameX=210;
  if(pair||urgent){
   this.refBtn(b,pair?'省'+o.saved+'m':'奖 +'+o.bonus,199,y+20,118,43,'refGold',undefined,24,'#674018');
   nameX=326;
  }else{this.icon(b,this.foodIcon(base.food),216,y+42,52);nameX=251}
  const short=(v:string)=>v.replace(/^(满杯|招牌|冰镇|双人|巨无霸|手工|网红|热乎)/,'');
  const title=pair?short(base.food)+' + '+short(second.food):base.food;
  this.refText(b,title,nameX,y+14,520-nameX,55,pair?27:urgent?31:35,'#302921',true);
  const price=base.fare+(second?.fare||0)+o.bonus;
  this.refText(b,this.money(price),526,y+12,151,53,44,'#df7958',true,Label.HorizontalAlign.RIGHT);
  this.refText(b,pair?'模拟合计':urgent?'模拟预估':'模拟酬劳',542,y+61,135,27,22,'#846452',false,Label.HorizontalAlign.RIGHT);
  const pos=(label:string,value:string,yy:number,delivery:boolean)=>{
   this.panel(b,58,yy,42,42,delivery?'#ed9978':'#78aaa8',21);
   this.refText(b,label,58,yy,42,42,label.length>1?23:27,'#fffdf3',true,Label.HorizontalAlign.CENTER);
   this.refText(b,value,117,yy-1,558,45,30,'#292722',true);
  };
  if(pair){
   if(current){pos('取1',base.shop+' · '+short(base.food),y+87,false);pos('取2',second.shop+' · '+short(second.food),y+136,false);pos('送1',base.place+(o.checkpoint?' · 已交付':' · '+o.firstStop+'m'),y+185,true);pos('送2',second.place+' · 再行'+(o.order.distance-o.firstStop)+'m',y+234,true)}
   else{pos('取',base.shop+' → '+second.shop,y+87,false);pos('送',base.place+' → '+second.place,y+136,true)}
  }else{
   pos('取',base.shop,y+91,false);pos('送',base.place+'（'+base.distance+'m）',y+149,true);
  }
  const metaY=pair?(current?y+292:y+182):y+209;
  this.panel(b,58,metaY,620,pair&&!current?40:46,pair?'#dcebea':urgent?'#fce9cf':'#fff0ce',12);
  const cardClimate=(current||longChoice)?climateFor(o):undefined;
  const cardWeather=cardClimate?cardClimate.sceneName+' · '+cardClimate.weatherName+' · '+cardClimate.periodName+(cardClimate.weatherBonus?' +'+cardClimate.weatherBonus+'/单':''):'';
  const note=long?(cardWeather?cardWeather+' · 原订单保留':'长途试单 · '+base.distance+'m · 原订单保留'):pair?'顺路度 '+o.routeFit+'% · '+deadline+'秒 · 合单奖 +'+o.bonus:urgent?'餐品≥90% · 零违规':'备注：'+base.note;
  if(urgent){this.refText(b,note,70,metaY+1,280,43,25,'#895337',true);this.refText(b,'备注：'+base.note,351,metaY+1,316,43,23,'#76532f',false)}else this.refText(b,note,70,metaY+1,596,43,26,pair?'#386b6c':'#76532f',true);
  const btnY=y+h-(pair&&!current?78:86),accepted=this.service.pick().accepted&&o.mode===this.service.pick().mode;
  if(longChoice&&live&&cardClimate&&btnY-metaY>=72){
   const rec=recommendEquipment(C.gearFor(this.s.xp),o,cardClimate,deadline);
   this.refText(b,'长途推荐 · '+C.GEAR[rec.vehicle].model+' ＋ '+themeSpec(rec.theme).name,65,metaY+48,608,27,20,'#547862',true,Label.HorizontalAlign.CENTER);
  }
  const btnText=o.suspended?'原订单 · 完成长途后恢复':longChoice?(live?'接长途单出发':o.reason):!current?'下一单 · 待系统派发':!live?o.reason:accepted?(o.checkpoint?'继续第二单':'继续本单'):pair?'接单出发 · 2单':urgent?'接急单出发':long?'接长途单出发':'接单出发';
  const canRefuse=current&&live&&!accepted&&refusal.limit>0;
  this.refBtn(b,btnText,58,btnY,canRefuse?445:620,66,live?skin:'stone',live?()=>void this.acceptOrder(longChoice):undefined,live?33:26,live?(pair||urgent?'#fffdf4':'#583916'):'#8a7965');
  if(canRefuse)this.refBtn(b,'拒接 '+refusal.remaining,516,btnY,162,66,refusal.remaining?'refCream':'stone',refusal.remaining?()=>void this.action(async()=>{const result=await this.service.command('reject',{assignmentId:o.assignmentId});if(this.page==='dispatch')this.dispatch(this.dispatchTab);if(!result.ok)this.notice(result.message)}):undefined,27,'#7e654e');
 }
 private async acceptOrder(longChoice=false){await this.action(async()=>{if(this.page!=='dispatch')return;let p=this.service.pick();const mode=(['normal','urgent','pair'] as const)[this.dispatchTab];if(p.accepted&&p.mode!==mode||longChoice&&(p.accepted||mode!=='normal'))return;const wasAccepted=p.accepted;if(!p.accepted){const r=await this.service.command(longChoice?'accept-long':'accept',{assignmentId:p.assignmentId,mode});if(!r.ok){this.notice(r.message);return}}
  if(this.page!=='dispatch'){if(this.page==='lobby')this.lobby();return}
  p=this.service.pick();if(!p.accepted)return;this.run=new RideRun(p,this.s.xp);if(this.pilotPreview&&PREVIEW&&HTML5&&/(?:[?&])feel=old(?:&|$)/.test((globalThis as any).location?.search||''))this.run.legacyFeel=true;this.attempt=p.assignmentId+'-'+Date.now();this.world.setGear(this.run.vehicleLevel,this.run.equipmentTheme);this.world.start(this.run);this.showRun();this.sounds.play(wasAccepted?'bell':'order_accept');if(this.videoEnabled)this.recorder.begin(this.attempt,this.s.recording)})}
 private badge(x:number,y:number,w:number,h:number){
  return this.surface(this.top!,'cream',x,y,w,h);
 }
 private boostControls(root:Node){
  for(const dir of [-1,1]){
   const hint=this.nodeAt(root,'LaneHint',W/2+dir*228,BOOST_Y,156,116);
   const arrow=this.image(hint,'chevrons',W/2,H/2,108,66);
   arrow.node.setScale(dir,1,1);
   this.press(hint,()=>this.run?.shift(dir));
  }
  const size=BOOST_RADIUS*2;
  const b=this.accelerator=this.nodeAt(root,'Accelerator',W/2,BOOST_Y,size,size);
  this.ui.skin(b,'coral',size,size);
  this.icon(b,'fire',W/2,H/2-23,72);
  this.softShadow(this.localLabel(b,'按住加速',0,-29,132,43,27,'#fffdf3'));
  b.on(Node.EventType.TOUCH_START,this.grabBoost,this);
  b.on(Node.EventType.TOUCH_MOVE,this.touchMove,this);
  b.on(Node.EventType.TOUCH_END,this.touchEnd,this);
  b.on(Node.EventType.TOUCH_CANCEL,this.touchEnd,this);
 }
 private updateControls(dt:number,run:RideRun){
  const back=this.returning,b=this.accelerator;
  if(b&&back){
   back.elapsed+=dt;
   const k=Math.max(0,1-back.elapsed/.16)**3;
   b.setPosition(back.x*k,BOOST_HOME+(back.y-BOOST_HOME)*k,0);
   const press=run.feelTrial ? .09 : .05;b.setScale(1-press*k,1-press*k,1);
   if(!k)this.returning=undefined;
  }
  // Sparse streaks move out from the horizon, leaving the rider and the road clear.
  const intensity=Math.max(run.feelTrial&&run.held?.20:0,Math.max(0,Math.min(1,(run.speed-17)/8)));
  for(let i=0;i<this.wind.length;i++){
   const {sprite,x,y}=this.wind[i],n=sprite.node;
   n.active=intensity>0;
   if(!n.active)continue;
   const t=(run.distance/9+i*.381966)%1;
   const ray=.61+t*t*.63;
   n.setPosition(x*ray,310-y*ray,0);
   n.setScale(1,ray*intensity,1);
   this.windColor.a=Math.round((run.feelTrial?172:142)*intensity*Math.sin(t*Math.PI));
   sprite.color=this.windColor;
  }
 }
 // Native vector garnish matches the 3D mint star and stays crisp at tiny HUD sizes.
 private drawXP(n:Node,r:number){
  const g=n.addComponent(Graphics);
  const star=(scale:number,dy:number,fill:string)=>{g.fillColor=this.color(fill);for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,rr=r*scale*(i%2===0?1:.49),x=Math.cos(a)*rr,y=Math.sin(a)*rr+dy;
    if(!i)g.moveTo(x,y);else g.lineTo(x,y);
   }g.close();g.fill()};
  star(1,-2,'#287b79');star(1,0,'#50c5ad');star(.77,1,'#8fe1c9');
  g.strokeColor=this.color('#fffbe7');g.lineWidth=Math.max(2,r*.16);
  g.moveTo(0,-r*.35);g.lineTo(0,r*.42);g.moveTo(-r*.24,r*.14);g.lineTo(0,r*.42);g.lineTo(r*.24,r*.14);g.stroke();
 }
 private clearXPFeedback(){
  for(const f of this.xpFlights)if(f.node?.isValid)f.node.destroy();
  for(const b of this.xpBursts)if(b.node?.isValid)b.node.destroy();
  if(this.xpChainBanner?.node?.isValid)this.xpChainBanner.node.destroy();
  this.xpChainBanner=undefined;this.xpFlights=[];this.xpBursts=[];this.xpPulse=0;this.xpStrength=1;
  if(this.xpIcon?.isValid)this.xpIcon.setScale(1,1,1);
  if(this.xpHud?.node?.isValid)this.xpHud.node.setScale(1,1,1);
  if(this.xpHalo?.node?.isValid)this.xpHalo.clear();
  this.world?.clearExperienceFeedback();
 }
 private xpPulseNow(chain:number){
  this.xpPulse=.29;this.xpStrength=Math.max(1,chain);
 }
 private pickupFeedback(pickup:ExperiencePickup){
  if(!this.xpHud||!this.top||!this.run)return;
  const pos=this.world.experienceUI(pickup,this.content),front=this.world.experienceUI(pickup,this.content,true),chain=this.run.pickupChainFor(pickup);
  const x=Math.max(-W/2+72,Math.min(W/2-72,pos.x)),y=Math.max(-H/2+128,Math.min(H/2-340,pos.y));
  const frontX=Math.max(-W/2+105,Math.min(W/2-105,front.x)),frontY=Math.max(-H/2+150,Math.min(H/2-370,front.y));
  // Keep particles local; neither an all-screen flash nor a moving interactive panel.
  if(this.xpBursts.length>=4)this.xpBursts.shift()!.node.destroy();
  const burst=this.nodeAt(this.content,'ExperienceImpactFlash',x+W/2,H/2-y,240,240);
  this.xpBursts.push({node:burst,graphics:burst.addComponent(Graphics),x,y,elapsed:0,chain});
  if(this.xpFlights.length>=4){const old=this.xpFlights.shift()!;old.node.destroy();}
  const n=this.nodeAt(this.content,'ExperienceFly',x+W/2,H/2-y,156,112),streak=n.addComponent(Graphics);
  const star=new Node('ExperienceFlyStar');star.layer=UI;n.addChild(star);star.addComponent(UITransform).setContentSize(90,90);this.drawXP(star,33);
  const label=this.softShadow(this.localLabel(n,'+1 EXP',0,54,150,40,32,'#fff9dd'),'#185c54',3,2);
  star.active=false;label.node.active=false;
  this.xpFlights.push({pickup,node:n,star,label,streak,x,y,frontX,frontY,elapsed:0,chain});this.xpPulseNow(chain);
  if(chain>=2){
   if(this.xpChainBanner?.node.isValid)this.xpChainBanner.node.destroy();
   const n=this.nodeAt(this.content,'ExperienceChainFlash',370,492,chain===5?252:208,64);
   this.ui.skin(n,chain===5?'refGoldPill':'refTealPill',chain===5?252:208,64);
   this.softShadow(this.localLabel(n,chain===5?'五连收集！':'连取 ×'+chain,0,1,chain===5?236:192,52,chain===5?33:29,chain===5?'#fff9d5':'#fffef3'),chain===5?'#8b4a24':'#1d655a',3,2);
   this.xpChainBanner={node:n,age:0,chain};
  }
 }
 private updateXPFeedback(dt:number){
  const step=Math.max(0,Math.min(.1,dt)),targetY=H/2-245+(this.top?.position.y||0),targetX=282-W/2;
  for(let i=this.xpBursts.length-1;i>=0;i--){
   const b=this.xpBursts[i];b.elapsed+=step;const k=b.elapsed/.37;
   if(k>=1){b.node.destroy();this.xpBursts.splice(i,1);continue}
   const g=b.graphics,e=1-(1-k)**2,a=1-k,scale=b.chain===5?1.23:b.chain>=3?1.10:1;
   g.clear();
   const tint=(hex:string,alpha:number)=>{const col=this.color(hex);col.a=Math.round(255*Math.max(0,Math.min(1,alpha)));return col};
   g.strokeColor=tint('#c4ffbc',.90*a);g.lineWidth=5*a+1;g.circle(0,0,(22+86*e)*scale);g.stroke();
   g.strokeColor=tint('#fff0a4',.82*a);g.lineWidth=3*a+1;g.circle(0,0,(12+64*e)*scale);g.stroke();
   for(let j=0;j<(b.chain===5?12:b.chain>=3?10:8);j++){
    const angle=j*Math.PI*2/(b.chain===5?12:b.chain>=3?10:8)+.15,dist=(24+85*e)*scale;
    const px=Math.cos(angle)*dist,py=Math.sin(angle)*dist;
    g.strokeColor=tint(j%2?'#fff0a1':'#a7ffe5',.95*a);g.lineWidth=3+4*a;
    g.moveTo(px,py);g.lineTo(px+Math.cos(angle)*(10+17*a),py+Math.sin(angle)*(10+17*a));g.stroke();
   }
  }
  for(let i=this.xpFlights.length-1;i>=0;i--){
   const f=this.xpFlights[i],prior=f.elapsed;f.elapsed+=step;
   if(prior<.16&&f.elapsed>=.16){
    const front=this.world.experienceUI(f.pickup,this.content,true);
    f.frontX=Math.max(-W/2+105,Math.min(W/2-105,front.x));
    f.frontY=Math.max(-H/2+150,Math.min(H/2-370,front.y));
   }
   if(f.elapsed>=.54){f.node.destroy();this.xpFlights.splice(i,1);this.xpPulseNow(f.chain);continue}
   const position=(time:number)=>{
    const k=Math.max(0,Math.min(1,(time-.16)/.38)),e=1-(1-k)**2.3;
    return {x:f.frontX+(targetX-f.frontX)*e,y:f.frontY+(targetY-f.frontY)*e+Math.sin(Math.PI*k)*56,k,e};
   };
   const p=position(f.elapsed);f.node.setPosition(p.x,p.y,0);
   // The 3D approach owns the first beat; its front-face screen-space
   // projection hands off to a large sprite, then shrinks into the HUD.
   const visible=f.elapsed>=.16,pop=1.65-1.40*p.e;
   f.star.active=visible;f.star.setScale(pop,pop,1);
   f.label.node.setScale(Math.max(.01,1-p.k*2.8),Math.max(.01,1-p.k*2.8),1);f.label.node.active=visible&&p.k<.36;
   const g=f.streak;g.clear();
   if(visible&&p.k>0){
    const q=position(f.elapsed-.068),r=position(f.elapsed-.035);
    g.strokeColor=this.color('#5af6c699');g.lineWidth=12*(1-p.k)+2;g.moveTo(q.x-p.x,q.y-p.y);g.lineTo(r.x-p.x,r.y-p.y);g.lineTo(0,0);g.stroke();
    g.strokeColor=this.color('#fff9c4');g.lineWidth=4*(1-p.k)+1;g.moveTo(r.x-p.x,r.y-p.y);g.lineTo(0,0);g.stroke();
   }
  }
  const chain=this.xpChainBanner;
  if(chain){
   chain.age+=step;const end=chain.chain===5?.66:.42;
   if(chain.age>=end){chain.node.destroy();this.xpChainBanner=undefined}
   else{const t=chain.age/end,enter=Math.min(1,chain.age/.09),exit=Math.min(1,(end-chain.age)/.15);
    const scale=(.63+.37*enter+.16*Math.sin(Math.PI*enter))*exit;
    chain.node.setPosition(0,H/2-492+15*t,0);chain.node.setScale(scale,scale,1);
   }
  }
  if(this.xpPulse>0){
   this.xpPulse=Math.max(0,this.xpPulse-step);
   const t=1-this.xpPulse/.29,pulse=Math.sin(Math.PI*Math.min(1,t*1.45))*Math.exp(-.45*t);
   const strength=1+(this.xpStrength-1)*.14;
   if(this.xpIcon?.isValid)this.xpIcon.setScale(1+.46*pulse*strength,1+.46*pulse*strength,1);
   if(this.xpHud?.node?.isValid)this.xpHud.node.setScale(1+.17*pulse*strength,1+.17*pulse*strength,1);
   if(this.xpHalo?.node?.isValid){const g=this.xpHalo;g.clear();
    if(this.xpPulse>0){const col=this.color(this.xpStrength===5?'#ffd761':'#90f6bc');col.a=Math.round(255*(1-t));
     g.strokeColor=col;g.lineWidth=2+3*(1-t);g.circle(0,0,16+17*t);g.stroke()}
   }
   if(this.xpPulse===0){if(this.xpIcon?.isValid)this.xpIcon.setScale(1,1,1);if(this.xpHud?.node?.isValid)this.xpHud.node.setScale(1,1,1)}
  }
 }
 private clearPilotFeedback(){
  if(this.pilotBanner?.node.isValid)this.pilotBanner.node.destroy();
  this.pilotBanner=undefined;
 }
 private updatePilotFeedback(dt:number,run:RideRun){
  const road=run.roadThisFrame,motorImpact=run.impact?.type==='motor';
  if(!run.pilot&&!road&&!run.feedback&&!this.pilotBanner)return;
  const f=run.feedback;
  if(f)this.comboPulse=.24;
  if(this.comboPulse>0){
   this.comboPulse=Math.max(0,this.comboPulse-dt);
   const scale=1+.18*Math.sin(Math.PI*(1-this.comboPulse/.24));this.comboLabel?.node.setScale(scale,scale,1);
  }
  if(road){
   this.clearPilotFeedback();
   const n=this.nodeAt(this.content,'RoadFlash',370,426,408,86);
   this.ui.skin(n,road.violation?'coral':'mint',408,86);
   const label=(road.kind==='police'?'交警临检 · 模拟扣罚':(road.violation?(road.kind==='football'?'追球碰撞':'紧急避让'):'安全礼让')+'  −'+road.seconds+'秒'+(road.loss?' · 餐损−'+road.loss+'%':''))+(road.cash<0?' · −'+Math.abs(road.cash):road.violation?' · 违规扣减':'');
   this.softShadow(this.localLabel(n,label,0,0,388,68,28,'#fffdf3'));
   this.pilotBanner={node:n,age:0};if(!road.violation)this.sounds.play('clear');if(run.feelTrial&&(road.violation||road.loss))this.platform.vibrate('medium');this.recorder.mark(this.attempt);
  }else if(f&&(f.milestone||f.kind==='impact'||run.feelTrial)){
   this.clearPilotFeedback();
   const impact=f.kind==='impact',small=run.feelTrial&&!impact&&!f.milestone;
   const w=motorImpact?420:run.feelTrial?(impact?390:small?250:310):310,h=small?62:82;
   const n=this.nodeAt(this.content,'PilotFlash',370,426,w,h);
   this.ui.skin(n,impact?'coral':'mint',w,h);
   const text=impact?(run.impact?.type==='motor'?'机动车碰撞 −2秒 · 餐损−'+f.loss+'%':run.feelTrial?'撞击！ −'+(f.seconds||2)+'秒 · 餐损−'+f.loss+'%':'餐品 −'+f.loss+'% · 连击中断'):f.milestone?f.combo+' 连击！':f.kind==='slow'?'平稳慢行 ×'+f.combo:(f.precision?'漂亮切道 ×':'稳稳通过 ×')+f.combo;
   this.softShadow(this.localLabel(n,text,0,0,w-20,h-16,impact?28:small?27:43,'#fffdf3'));
   this.pilotBanner={node:n,age:0,duration:small?.46:impact&&run.feelTrial?.94:.78};
   if(f.milestone){this.sounds.play('clear');if(run.feelTrial)this.platform.vibrate('light')}
   if(impact&&(run.feelTrial||motorImpact))this.platform.vibrate(run.impact?.type==='bump'?'heavy':'medium');
  }
  const b=this.pilotBanner;if(!b)return;
  b.age+=Math.min(.1,dt);
  const duration=b.duration||.78;if(b.age>=duration){this.clearPilotFeedback();return}
  const k=b.age/duration,scale=k<.2?.8+.29*Math.sin(k/.2*Math.PI/2):1.09-.10*(k-.2)/.8;
  b.node.setPosition(0,H/2-426+48*k,0);
  b.node.setScale(scale,scale,1);
 }
 private showRun(){
  this.clear();this.filmHud=undefined;this.world.hidePreview();this.page='run';
  this.sounds.startRide(this.run!);
  for(let i=0;i<(this.run!.feelTrial?20:14);i++){
   const x=(i%2?1:-1)*W/2,y=50+((i*311)%810);
   const line=this.image(this.content,'slipstream',W/2,H/2,3+i%3,88+(i*47)%97);
   line.node.setRotationFromEuler(0,0,Math.atan2(x,y)*180/Math.PI);
   line.node.active=false;
   this.wind.push({sprite:line,x,y});
  }
  const {top,bottom:root}=this.controls();
  this.press(this.badge(34,64,58,58),()=>this.pause(true));
  this.icon(top,'home',63,93,30);
  this.press(this.badge(107,64,58,58),()=>this.pause());
  this.icon(top,'pause',136,93,29);
  this.soundToggle(180,64);
  if(this.videoEnabled&&this.s.recording)this.recordLabel=this.text(top,'',253,72,260,40,20,INK,true,Label.HorizontalAlign.LEFT);
  this.rideClimate=climateFor(this.run!);
  const climateBar=this.surface(top,'cream',248,117,461,31,15);climateBar.name='RideClimateBadge';
  this.climateLabel=this.text(top,'',255,117,447,31,20,'#55756f',true);
  this.foodIconHUD=this.icon(top,'bubble',85,210,128).node;this.foodIconHUD.name='FoodIntegrityIcon';
  if(this.foodShakeRun!==this.run){this.foodShakeRun=this.run;this.foodLastQuality=this.run!.quality;this.foodShakePower=0;}
  this.hud=this.raised(top,'',43,215,84,37,23);
  this.meter=this.softShadow(this.text(top,'',150,151,58,42,28,INK,true,Label.HorizontalAlign.RIGHT),'#fff9e3d0',3,1);
  this.softShadow(this.text(top,'/'+this.run!.order.distance+'m',209,154,91,39,23,'#80634b',true,Label.HorizontalAlign.LEFT),'#fff9e3d0',3,1);
  this.icon(top,'bike',323,172,44);
  this.badge(151,195,314,23);
  this.surface(top,'track',154,198,308,17);
  const progress=this.nodeAt(top,'Progress',154,206.5,308,17);
  this.bar=this.ui.skin(progress,'progress',308,17);
  for(const percent of [35,70]){
   const x=154+308*percent/100;
   this.panel(top,x,199,2,15,'#966d4360',1);
   this.text(top,percent+'%',x+4,194,37,23,13,'#624531',false);
  }
  // Dedicated compact amount in the previously empty right side of the distance strip.
  const estimate=this.badge(515,151,201,63);estimate.name='RideDeductionDetails';
  this.press(estimate,()=>{
   const run=this.run;if(this.page!=='run'||!run)return;
   run.held=false;this.page='pause';
   const deductions=run.deductionPreview,penalty=deductions.reduce((n,v)=>n+v.amount,0);
   this.deductionDetails({deductions,penalty},()=>this.showRun(),0,true);
  });
  this.icon(top,'warning',540,181,25);
  this.deductionHud=this.text(top,'',557,155,154,54,24,'#ae6243',true);
  this.badge(151,226,102,39);this.icon(top,'clock',170,245,25);
  this.clock=this.text(top,'',183,227,64,37,19,INK,true);
  this.badge(515,226,201,39);this.paceLabel=this.text(top,'',520,226,191,39,20,GREEN,true);
  this.badge(263,226,115,39);
  this.xpHalo=this.nodeAt(top,'ExperienceHUDHalo',282,245,68,68).addComponent(Graphics);
  this.xpIcon=this.nodeAt(top,'ExperienceHUDIcon',282,245,29,29);this.drawXP(this.xpIcon,14);
  this.xpHud=this.text(top,'',299,227,72,37,19,'#298575',true);
  this.badge(388,226,120,39);this.icon(top,'bolt',407,245,24);
  this.speed=this.text(top,'',420,227,80,37,18,INK,true);
  if(this.run!.mode!=='normal'){
   const m=this.run!;
   this.infoPill(this.content,m.mode==='pair'?'顺路拼单 · '+(m.firstDelivered?'已送1/2':m.secondPicked?'已取2/2 · 待交付':'已取1/2'):'高价急单 · 安全补贴 +'+m.bonus,231,277,410,37,m.mode==='pair'?'#dcebea':'#ffe4d1',m.mode==='pair'?'#386b6c':'#ab5836',23);
  }
  if(this.run!.pilot){
   this.panel(this.content,28,300,194,106,'#fff3d7',27,'#ffe9b3');
   this.text(this.content,'稳行连击',40,305,170,31,21,'#90704b',true);
   this.icon(this.content,'star',63,351,34);
   this.comboLabel=this.text(this.content,'×0',83,331,124,45,37,'#318d75',true,Label.HorizontalAlign.LEFT);
   this.phaseLabel=this.text(this.content,'',40,376,170,25,19,'#90704b',true);
  }else {this.panel(this.content,28,328,194,58,'#fff3d7',25,'#ffe9b3');this.phaseLabel=this.text(this.content,'',37,334,176,46,23,'#90704b',true);}
  if(this.run!.spillFilm){
   this.panel(this.content,28,410,194,38,'#e4f6e2',18,'#fff8e8');
   this.filmHud=this.text(this.content,'',30,411,190,36,21,GREEN,true);
  }
  this.image(this.content,'talk',539,356,350,94);
  this.icon(this.content,'spark',410,347,32);
  this.tip=this.text(this.content,'左右滑动切道 · 松手稳餐',427,320,271,53,22,INK,true);
  this.raised(root,'游戏模拟 · 遵守现实交通规则',30,1280,680,32,19);
  this.boostControls(root);
  this.refreshHUD();this.refreshRecording(this.recorder.state());
 }
 private refreshHUD(dt=0){
  const r=this.run;if(!r||!this.hud||!this.bar||!this.meter||!this.clock||!this.speed)return;
  this.hud.string=Math.round(r.quality)+'%';
  if(this.filmHud?.node?.isValid){this.filmHud.string=r.filmAvailable?'防洒膜 · 已装备':'防洒膜 · 已消耗';this.filmHud.color=this.color(r.filmAvailable?GREEN:'#9a775d');}
  // Detect raw quality loss, including penalties applied while an incident popup was open.
  // Keep the numerical label fixed and readable while only the soup/circle art wobbles.
  if(this.foodShakeRun===r&&this.foodIconHUD?.isValid){
   const loss=this.foodLastQuality-r.quality;
   if(loss>1e-5){this.foodShakeAge=0;this.foodShakePower=Math.min(1,Math.max(.48,loss/14))}
   this.foodLastQuality=r.quality;
   this.foodShakeAge=Math.min(.48,this.foodShakeAge+Math.max(0,Math.min(.1,dt)));
   const k=this.foodShakeAge/.48,amp=(1-k)**1.6*this.foodShakePower;
   const sway=k>=1?0:Math.cos(k*Math.PI*7)*amp;
   this.foodIconHUD.setPosition(85-W/2+7*sway,H/2-210,0);
   this.foodIconHUD.setRotationFromEuler(0,0,12*sway);
  }
  if(this.deductionHud){const amount=r.deductionPreview.reduce((n,v)=>n+v.amount,0);this.deductionHud.string='预计扣减 '+amount+' ›';this.deductionHud.color=this.color(amount?'#b34d34':'#90704b');}
  const seconds=Math.max(0,Math.ceil(r.time-1e-6));
  if(this.paceLabel){this.paceLabel.string=r.paceHint;this.paceLabel.color=this.color(r.projection< -1e-6?'#af452b':GREEN)}
  this.clock.string=r.overtime?'+'+r.overtime+'s':String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  this.clock.color=this.color(r.overtime||seconds<=8?'#b34d34':INK);
  if(this.comboLabel){this.comboLabel.string='×'+r.combo;this.comboLabel.color=this.color(r.combo>=10?'#b77828':r.combo>=5?'#378d79':INK)}
  if(this.phaseLabel)this.phaseLabel.string=r.phase||'城市街道';
  this.speed.string=Math.round(r.speed)+' km/h';
  this.meter.string=String(Math.floor(r.distance));
  if(this.xpHud)this.xpHud.string='EXP '+r.experience;
  const width=308*Math.max(0,Math.min(1,r.distance/r.order.distance));
  this.bar.node.active=width>0;
  this.bar.node.setPosition(width/2,0,0);
  this.bar.setContentSize(width/this.bar.node.scale.x,this.bar.height);
  if(this.tip&&r.pilot)this.tip.string=r.pilotHint;
  else if(this.tip){
   const ahead=r.obstacles.find(o=>!o.hit&&o.lane===r.lane&&o.at>r.distance&&(o.at-r.distance)*r.worldScale<r.warningRange);
   this.tip.string=r.distance>=r.parkingAt?(r.lane===r.stopLane?'松手减速 · 绿区停靠':r.lane<r.stopLane?'向右切道 · 绿区停靠':'向左切道 · 绿区停靠'):ahead?(ahead.type==='bump'?'前方减速带 · 松手慢行':'前方有障碍 · 滑动切道'):r.message||(r.distance<38?'收集经验星 · 送达后入账':'左右滑动切道 · 松手稳餐');
  }
  const at=r.distance*r.worldScale,trip=r.trip,leg=trip?.section(at),gate=trip?.approach(at);
  if(this.climateLabel&&this.rideClimate){
   const c=this.rideClimate,t=themeAt(c,at,r.order.distance*r.worldScale),names:Record<SceneTheme,string>={market:'商业街',oldtown:'老城区',newtown:'新城区',countryside:'城郊'};
   this.climateLabel.string=names[t]+' · '+c.weatherName+' · '+c.periodName+(c.weatherBonus?' · 天气补贴 +'+c.weatherBonus+(r.mode==='pair'?'/单':''):'');
  }
  if(this.phaseLabel&&!r.nearingFirstStop&&r.distance<r.parkingAt)this.phaseLabel.string=leg?districtName[leg.area]:trip?.separated(at)?'隔离道路':'开放道路';
  const hazard=trip?.hazardHint(at,r.hazardRange);
  if(this.tip){
   // A dynamic danger warning always takes priority over time-recovery prompts.
   const imminent=r.obstacles.some(o=>!o.hit&&(r.pilot||o.lane===r.lane)&&(o.at-r.distance)*r.worldScale<26);
   this.tip.color=this.color(r.motorHint?'#b34d34':INK);
   if(r.motorHint)this.tip.string=r.motorHint;
   else if(trip?.trafficHint(at))this.tip.string=trip.trafficHint(at);
   else if(hazard)this.tip.string=hazard;
   else if(!imminent&&!r.nearingFirstStop&&r.distance<r.parkingAt){
    if(gate&&gate.entry-at<26)this.tip.string=gate.incident||gate.storyGate?'前方门岗 · 准备临停':'门岗自动放行';
    else if(r.roadFeedback)this.tip.string=r.roadFeedback;
    else if(r.boundaryHint&&!leg)this.tip.string=r.boundaryHint;
    else if(r.overtime)this.tip.string='已超时 · 安全送达';
   }
  }
 }
 private policeNotice(){
  const run=this.run,answer=run?.roadEvents.find(v=>v.kind==='police');
  if(!run||!answer)return;
  this.page='gate';run.held=false;run.speed=0;this.shade();const p=this.modal;
  this.sounds.play('miss');this.platform.vibrate('medium');this.recorder.mark(this.attempt);
  this.shell(p,38,264,664,880);this.titleCard('交警临检','coral',220,522,45);
  this.infoPill(p,run.rideViolations.wrongWay>0?'违法逆行 · 占用机动车道':'违法占用机动车道',95,303,550,61,'#ffefcd','#b34d34',31);
  // Independent warning card; no existing funny event illustration is reused.
  this.shell(p,84,395,572,220,'well',36);
  const n=this.nodeAt(p,'TrafficPoliceWarning',370,505,190,168),g=n.addComponent(Graphics);
  g.fillColor=this.color('#fff2c5');g.strokeColor=this.color('#c74a37');g.lineWidth=12;
  g.moveTo(0,71);g.lineTo(-75,-64);g.lineTo(75,-64);g.close();g.fill();g.stroke();
  g.fillColor=this.color('#a83a2d');g.roundRect(-8,-26,16,53,6);g.fill();g.circle(0,-43,8);g.fill();
  this.shell(p,84,640,572,128,'well',28);this.text(p,answer.text,105,651,530,106,30,INK,true);
  this.plotDelta(p,answer,785,undefined,'临检模拟扣款');
  this.clayButton(p,'接受处理 · 安全回道',85,949,570,100,'gold',()=>{
   if(this.page!=='gate'||this.run!==run||!run.acknowledgePolice())return;
   if(run.expired||run.quality<=0){run.finished=true;this.page='run';this.finish(false)}else this.showRun();
  },undefined,34);
  this.text(p,'模拟处罚，实际交通法规以当地规定为准',85,1060,570,51,23,'#916a49',true);
 }
 private gateChoice(){
  const run=this.run,trip=run?.trip,enc=trip?.pending,e=enc?.incident;
  if(!run||!trip||!enc||!e)return;
  this.page='gate';run.held=false;run.speed=0;this.shade();const p=this.modal;this.sounds.play('event');if(enc.type==='duck')this.sounds.animal('duck_quack');
  const isGate=enc.type==='gate',isCollision=enc.type==='box'||enc.type==='duck',id=enc.type==='driver'?'TRAFFIC_driver':enc.traffic?'TRAFFIC_'+enc.type:enc.type==='box'?'COLLISION_BOX':enc.type==='duck'?'COLLISION_DUCK':enc.type==='elder'?'ELDER':'E05',remain=()=>run.overtime?'已超时 '+run.overtime+' 秒':'剩余 '+Math.ceil(run.time)+' 秒';
  this.shell(p,38,173,664,1048);this.titleCard(e.title,'gold',124,500,39);
  this.infoPill(p,(isGate?enc.place+' · 门岗临停':isCollision?(run.feelTrial?'碰撞 −2秒 · 餐损−'+(run.feedback?.loss||0)+'%':'碰撞奇遇 · 靠边停稳'):'道路突发 · 停车礼让')+' · '+remain(),90,230,560,54,'#ffefcd',INK,25);
  this.eventStage({id},77,302,586);
  this.shell(p,72,655,596,130,'well',28);this.text(p,e.story,87,662,566,115,29,INK,true);
  e.choices.forEach((opt,i)=>this.clayButton(p,opt.label,86,809+85*i,568,74,opt.violation?'coral':i?'cream':'gold',()=>{
   if(this.page!=='gate'||this.run!==run)return;
   const before=run.deductionPreview;const answer=trip.choose(run,i);if(!answer)return;
   this.recorder.mark(this.attempt);this.shade();this.sounds.play(answer.cash<0||answer.loss||answer.violation?'miss':'clear');
   this.shell(p,39,180,662,1007);this.titleCard(answer.cash<0?'惨遭反转！':answer.cash>0?'意外惊喜！':'竟然这样！',answer.cash<0||answer.violation?'coral':'mint',132,508,39);
   this.text(p,answer.plotTitle||e.title,70,248,600,65,42,INK,true);
   this.eventStage({id},77,325,586,true,answer);
   this.shell(p,72,684,596,155,'well',30);this.text(p,answer.text,89,690,562,142,29,INK,true);
   this.plotDelta(p,answer,855,before,(enc.type==='turn'||enc.type==='driver')&&Number(answer.cash)>0?'对方模拟赔付':undefined);
   this.clayButton(p,run.expired||run.quality<=0?'查看结果':'继续送餐',85,1002,570,104,'gold',()=>{
    if(this.page!=='gate'||this.run!==run)return;
    if(enc.leg){enc.leg.opening=1;this.sounds.gateOpened(enc.leg)}
    if(run.expired||run.quality<=0){run.finished=true;this.page='run';this.finish(false)}else this.showRun();
   },'bike',36);
   this.text(p,remain()+' · 金额为游戏模拟',85,1121,570,44,22,'#9e7c56',true);
  },undefined,30));
  this.text(p,'选择影响风险，不保证结果；读题时暂停计时',80,1100,580,55,22,'#916a49',true);
 }
 private pause(home=false){
  if(!this.run)return;this.run.held=false;this.page='pause';this.shade();const p=this.modal;
  const run=this.run,pendingAd=this.service.orderRewardPending,simFilm=this.service.canSimulateOrderAd,canFilm=!run.spillFilm&&(this.service.canOrderAd('spill-film')||simFilm);
  const filmRow=!home&&(!!pendingAd||canFilm||run.spillFilm||this.service.canClearProgress);
  this.shell(p,48,385,644,592+(filmRow?83:0));this.titleCard(home?'返回大厅？':'配送暂停','gold',341,416,40);
  this.icon(p,home?'home':'pause',370,485,88);
  this.shell(p,86,542,568,105,'well',25);
  this.text(p,this.run.order.food+' · '+this.run.order.place,100,550,540,47,29,INK,true);
  this.text(p,'已配送 '+Math.floor(this.run.distance)+' / '+this.run.order.distance+' 米',100,597,540,38,24,GREEN,true);
  this.text(p,this.run.firstDelivered?'第一站已保留，返回后从第二站继续。':'返回大厅仍会保留当前订单。',85,672,570,56,27,'#8e7054');
  if(filmRow){
   const label=pendingAd?'领取配送广告奖励':run.spillFilm?(run.spillFilmUsed?'防洒膜已消耗':'防洒膜 · 下次餐损减半'):canFilm?(simFilm?'GM模拟广告 · 防洒膜':'看广告 · 防洒膜'):'防洒膜 · 广告位待配置';
   this.clayButton(p,label,100,745,540,68,pendingAd||canFilm?'blue':'cream',pendingAd||canFilm?()=>void this.action(async()=>{
    const result=pendingAd?await this.service.recoverOrderReward():await this.service.watchOrderAd('spill-film',run.assignmentId,undefined,simFilm);
    if(result.ok&&result.kind==='spill-film'&&result.targetId===run.assignmentId)run.spillFilm=true;
    if(result.ok&&['company-fine','settlement-bonus'].includes(result.kind)&&this.rankAllowed()&&this.platform.friendRankOptedIn)void this.platform.syncFriendIncome(C.stats(this.s).income);
    if(this.page==='pause'&&this.run===run)this.pause();
    this.notice(this.orderAdMessage(result));
   }):undefined,canFilm?'camera':undefined,27);
  }
  const dy=filmRow?83:0;
  this.clayButton(p,'继续配送',100,751+dy,540,89,home?'cream':'gold',()=>this.showRun(),'bike',33);
  this.clayButton(p,'返回大厅',100,864+dy,540,76,home?'gold':'cream',()=>{this.recorder.finish(this.attempt);this.run=undefined;this.lobby()},'home',30);
 }
 // The studio renders vehicles and event props into a single reusable texture.
 private studioSprite(node:Node,texture:RenderTexture,w:number,h:number){
  const sp=node.addComponent(Sprite);sp.sizeMode=Sprite.SizeMode.CUSTOM;
  if(!this.studioFrame)this.studioFrame=new SpriteFrame();
  if(this.studioFrame.texture!==texture)this.studioFrame.texture=texture;
  sp.spriteFrame=this.studioFrame;
  node.getComponent(UITransform)!.setContentSize(w,h);
 }

 private eventStage(e:any,x:number,y:number,w:number,reveal=false,outcome?:any){
  const h=w*278/480;this.shell(this.modal,x-7,y-7,w+14,h+14,'well',34);this.panel(this.modal,x,y,w,h,'#f7e4c8',29,'#fffdf0');
  const n=this.nodeAt(this.modal,'EventIllustration',x+w/2,y+h/2,w,h);
  if(String(e.id).startsWith('TRAFFIC_')){
   // Dedicated diagram for a new traffic incident. Never show an unrelated
   // comic from an existing atlas; the roadway itself is modeled in 3D.
   n.name='TrafficIncidentIllustration';const g=n.addComponent(Graphics);
   g.fillColor=this.color('#7b888c');g.roundRect(-245,-100,490,200,25);g.fill();
   g.fillColor=this.color('#72a8a2');g.roundRect(50,-100,195,200,20);g.fill();
   g.fillColor=this.color('#fff5de');for(let i=-220;i<=200;i+=42){g.roundRect(i,-20,25,46,4);g.fill()}
   const kind=String(e.id).slice(8);
   if(kind==='signal'){
    g.fillColor=this.color('#34464e');g.roundRect(-120,-80,62,166,20);g.fill();
    for(let i=0;i<3;i++){g.fillColor=this.color(i===(reveal?2:0)?reveal?'#61cf8b':'#f15b48':'#53656b');g.circle(-89,55-i*53,20);g.fill()}
   }else if(kind==='zebra'){
    g.fillColor=this.color('#f6cd9b');g.circle(97,47,19);g.fill();g.fillColor=this.color('#f6ab57');g.roundRect(74,-14,46,55,15);g.fill();
    g.fillColor=this.color('#293d48');g.roundRect(78,-68,15,58,7);g.roundRect(105,-68,15,58,7);g.fill();
   }else{
    g.fillColor=this.color('#d99158');g.roundRect(-176,-67,120,150,26);g.fill();
    g.fillColor=this.color('#57788e');g.roundRect(-156,21,80,42,12);g.fill();
    g.fillColor=this.color('#f8e2b9');g.roundRect(-172,-62,113,13,5);g.fill();
    if(kind==='door'){g.fillColor=this.color('#d99158');g.roundRect(-58,-8,84,25,8);g.fill();}
    else {g.strokeColor=this.color('#fff2c2');g.lineWidth=12;g.moveTo(-20,48);g.lineTo(82,48);g.lineTo(82,-47);g.lineTo(59,-22);g.moveTo(82,-47);g.lineTo(106,-22);g.stroke()}
   }
   if(reveal){this.plotPunch={node:n,age:0,x:n.position.x,y:n.position.y,bad:!outcome?.safeChoice};n.setScale(.84,.84,1)}
   return;
  }
  const sp=n.addComponent(Sprite);sp.sizeMode=Sprite.SizeMode.CUSTOM;
  const id=String(e.id),num=Number(id.slice(1)),road=id==='ELDER'?15:id==='COLLISION_BOX'?16:id==='COLLISION_DUCK'?17:4;
  const setup=/^E\d\d$/.test(id)?Math.max(0,Math.min(14,num-1)):road;
  let atlas=setup<9?'PlotSetupA':'PlotSetupB',tile=setup%9;
  if(reveal&&outcome){
   const v=outcome.visual||'quick';atlas='PlotReveal';tile=v==='elderClaim'?4:v==='elderRun'?5:v==='claim'?3:v==='spill'?2:v==='delay'?(id==='COLLISION_DUCK'?7:1):v==='tip'?8:id==='COLLISION_BOX'?6:id==='COLLISION_DUCK'?7:v==='twist'?8:0;
  }
  const key=atlas+':'+tile;n.name='EventIllustration';(n as any).plotArtKey=key;
  if(reveal){this.plotPunch={node:n,age:0,x:n.position.x,y:n.position.y,bad:(outcome?.cash||0)<0||outcome?.violation||outcome?.loss>0||outcome?.quality<0};n.setScale(.84,.84,1)}
  const use=(tex:Texture2D)=>{
   if(!n.isValid)return;
   let f=this.plotFrames.get(key);if(!f){f=new SpriteFrame();f.texture=tex;f.rect=new Rect((tile%3)*482+1,Math.floor(tile/3)*280+1,480,278);f.originalSize=new Size(480,278);this.plotFrames.set(key,f)}
   sp.spriteFrame=f;n.getComponent(UITransform)!.setContentSize(w,h);
  };
  const tex=this.plotTextures.get(atlas);if(tex)use(tex);else resources.load('events/'+atlas+'/texture',Texture2D,(err,t)=>{if(!err&&t&&n.isValid){this.plotTextures.set(atlas,t);use(t)}});
 }
 private plotDelta(p:Node,outcome:any,y:number,before?:{id:string,amount:number}[],cashLabel?:string){
  const cash=Number(outcome.cash)||0,rawLoss=outcome.loss!==undefined?-outcome.loss:Number(outcome.quality)||0,protectedLoss=rawLoss<0&&!!this.run?.filmAbsorbed,loss=protectedLoss?-Math.round(this.run!.lastFoodLoss*10)/10:rawLoss,secs=Number(outcome.seconds)||0;
  const vals=[['处理用时',secs?'−'+secs+' 秒':'零耽搁',secs?'#aa7041':GREEN],[protectedLoss?'防洒膜减损':'餐品状态',loss<0?loss+'%':loss>0?'+'+loss+'%':'完好',loss<0?'#c4543e':GREEN],[cashLabel||(cash<0?'模拟赔付':'模拟收支'),cash<0?'−'+Math.abs(cash):cash>0?'+'+cash:'0',cash<0?'#c4543e':cash>0?GREEN:INK]];
  vals.forEach(([label,value,c],i)=>{const left=75+i*199;this.shell(p,left,y,192,98,'well',23);this.text(p,label,left+8,y+4,176,35,22,'#947152',true);this.softShadow(this.text(p,value,left+5,y+39,182,51,cash<0&&i===2?40:34,c,true),'#fff7e4',2,1)});
  if(this.run){
   const lines=this.run.deductionPreview,total=lines.reduce((n,v)=>n+v.amount,0);
   const changed=before?lines.filter(v=>v.amount>(before.find(w=>w.id===v.id)?.amount||0)&&!v.id.startsWith('cash:')):lines.filter(v=>v.id.startsWith('violation:')&&v.label.startsWith('交警'));
   const compact=(id:string)=>id==='damage'?'餐损':id==='late'?'超时':id.startsWith('violation:')?'违规':'其他';
   const extras=changed.reduce((m,v)=>{const key=compact(v.id);m[key]=(m[key]||0)+v.amount-(before?.find(w=>w.id===v.id)?.amount||0);return m},{} as Record<string,number>);
   const extra=Object.entries(extras).map(([k,v])=>k+' '+v).join(' · ');
   this.text(p,(extra?'另计 '+extra+'  ｜  ':'')+'本单预计扣减 '+total,76,y+100,588,40,22,total?'#b34d34':'#68866e',true);
  }
 }
 private event(){
  if(!this.run)return;this.page='event';this.run.held=false;this.shade();const e=this.run.event,p=this.modal;
  this.sounds.play('event');if(e.id==='E06')this.sounds.animal('goose_honk');
  this.shell(p,38,173,664,1048);this.titleCard(e.title,'gold',124,480,41);
  this.icon(p,'spark',115,173,48);this.icon(p,'spark',625,173,39);
  const mode=e.kind==='choice'?'选择应对':e.kind==='timing'?'时机挑战':'平稳挑战';
  this.infoPill(p,(C.eventPhase(e)==='parked'?'已停车 · 交付奇遇':'途中暂停 · '+mode),180,230,380,46,'#f3ddb3','#956837',23);
  this.eventStage(e,77,293,586);
  this.shell(p,72,648,596,104,'well',28);
  this.icon(p,'message',108,700,45);
  this.text(p,e.hook,145,657,504,85,29,INK,true,Label.HorizontalAlign.LEFT);
  this.text(p,e.prompt,78,770,584,75,27,'#8f6c4d',true);
  if(e.kind==='choice'){
   e.options.forEach((o:string,i:number)=>{
    const y=853+i*104;
    this.clayButton(p,o,83,y,574,83,'cream',()=>this.resolve(i),undefined,31);
    this.infoPill(p,String(i+1),95,y+18,48,48,'#f5c97b','#85522f',23);
   });
  }else{
   this.mini=new EventMini(e.kind);
   this.shell(p,75,861,590,72,'well',26);
   this.surface(p,'track',93,876,554,42);
   const zone=546*(e.kind==='timing' ? .24 : .42);
   this.surface(p,'greenBar',370-zone/2,880,zone,34);
   this.pointer=this.icon(p,'coin',370,897,42).node;
   this.progressText=this.text(p,'',78,944,584,65,28);
   const btn=this.clayButton(p,e.kind==='timing'?'安全确认':'长按校正 · 松手回弹',83,1025,574,92,'mint',e.kind==='timing'?()=>this.resolve(!!this.mini?.timingOK()):undefined,e.kind==='timing'?'check':'bowl',34);
   if(e.kind==='balance'){
    btn.n.on(Node.EventType.TOUCH_START,(ev:EventTouch)=>{ev.propagationStopped=true;btn.n.setScale(.98,.98,1);this.sounds.play('tap');if(this.mini)this.mini.held=true});
    const up=()=>{btn.n.setScale(1,1,1);if(this.mini)this.mini.held=false};btn.n.on(Node.EventType.TOUCH_END,up);btn.n.on(Node.EventType.TOUCH_CANCEL,up);
   }
  }
  this.text(p,'安全送达，才是真正的快！',95,1170,550,36,22,'#9e7c56',true);
 }
 private resolve(decision:boolean|number){
  if(this.page!=='event'||!this.run)return;const before=this.run.deductionPreview;if(!this.run.resolve(decision))return;const outcome=this.run.eventResult!,ok=outcome.good;this.page='reveal';this.mini=undefined;this.pointer=undefined;this.progressText=undefined;this.recorder.mark(this.attempt);this.shade();const e=this.run.event,p=this.modal;
  this.sounds.play(ok?'clear':'miss');
  this.shell(p,39,180,662,1007);this.titleCard((outcome.cash||0)<0?'惨遭反转！':(outcome.cash||0)>0?'意外惊喜！':ok?'神反转！':'竟然这样！',ok?'mint':'coral',132,508,39);
  this.icon(p,ok?'star':'warning',103,181,59);if(ok)this.icon(p,'spark',632,170,47);
  this.text(p,outcome.plotTitle||e.title,70,248,600,65,42,INK,true);
  this.eventStage(e,77,325,586,true,outcome);
  this.shell(p,72,684,596,155,'well',30);this.icon(p,ok?'check':'warning',114,761,57);
  this.text(p,outcome.text,151,697,493,128,31,INK,true,Label.HorizontalAlign.LEFT);
  this.plotDelta(p,outcome,855,before);
  const parked=this.run.parkedAt;
  this.clayButton(p,parked==='final'?'确认交付':parked==='first'?'确认第一站交付':'继续配送',85,1002,570,104,'gold',()=>{
   this.showRun();
   if(parked){const k=this.run?.tick(0);if(k==='complete'||k==='failed')this.finish(k==='complete');else if(k==='handoff')this.pairHandoff()}
  },parked?'check':'bike',39);
  this.text(p,parked?'车已停好 · 安全交付':'下一段路也要平安出发',95,1120,550,43,22,'#9e7c56',true);
 }
 private pairPickup(){
  const run=this.run;if(!run||run.mode!=='pair'||run.secondPicked)return;
  this.page='pickup';this.shade();const p=this.modal;
  this.refCard(p,42,320,656,625,35);this.refCard(p,75,274,590,112,32,'refTeal');
  this.refText(p,'顺路拼单 · 第二家店',99,289,542,76,40,'#fffdf6',true,Label.HorizontalAlign.CENTER);
  this.icon(p,this.foodIcon(run.pairSecond.food),370,466,119);
  this.refText(p,run.pairSecond.shop,78,529,584,62,40,'#3d665d',true,Label.HorizontalAlign.CENTER);
  this.refCard(p,80,610,580,123,26);this.icon(p,'parcel',137,672,77);
  this.refText(p,'取餐：'+run.pairSecond.food,193,619,454,47,31,'#372d23',true);
  this.refText(p,'第一份已取 · 两份餐品一起配送',193,671,453,43,25,'#786957');
  this.refBtn(p,'确认取餐 · 继续配送',80,789,580,101,'refTeal',()=>{if(this.page==='pickup'&&run.confirmPickup()){this.showRun();this.sounds.play('clear')}},36,'#fffdf4');
 }
 private pairHandoff(){
  const run=this.run;if(!run||run.mode!=='pair'||run.firstDelivered)return;
  this.page='handoff';this.shade();const p=this.modal;
  this.refCard(p,42,300,656,696,35);this.refCard(p,75,259,590,114,32,'refTeal');
  this.refText(p,'顺路拼单 · 第一站',99,274,542,76,40,'#fffdf6',true,Label.HorizontalAlign.CENTER);
  this.icon(p,'check',370,436,110);
  this.refText(p,'确认第一单交付',78,499,584,60,39,'#3f6f66',true,Label.HorizontalAlign.CENTER);
  this.refCard(p,80,575,580,106,23);
  this.icon(p,this.foodIcon(run.pairBase.food),130,627,64);
  this.refText(p,run.pairBase.food+' · '+run.pairBase.place,180,585,459,48,30,'#372d23',true);
  this.refText(p,'餐品完整 '+Math.round(run.quality)+'%',180,634,459,36,25,'#628f78');
  this.refCard(p,80,700,580,105,23,'refCream');
  this.icon(p,'pin',130,752,57);
  this.refText(p,'下一站 '+run.pairSecond.place,178,709,465,50,31,'#372d23',true);
  this.refText(p,run.pairSecond.food+' · 剩余 '+Math.round(run.order.distance-run.distance)+'m',178,759,465,35,25,'#786957');
  this.refBtn(p,'确认交付 · 继续第二单',80,843,580,100,'refTeal',()=>void this.action(async()=>{
   const data=run.result(false),result=await this.service.command('handoff',{...data,rideSeconds:run.rideSeconds});
   if(!result.ok){this.notice(result.message);return}
   if(this.page==='handoff'&&run.confirmHandoff(result.checkpoint)){this.recorder.mark(this.attempt);this.showRun();this.sounds.play('clear')}
  }),35,'#fffdf4');
 }
 private failureRescue(){
  const run=this.run;if(!run)return false;
  const pending=this.service.orderRewardPending,kind=run.rescueAvailable;
  const retry=pending?.kind==='rescue'&&pending.targetId===run.assignmentId;
  const earned=!!run.adRescue,simRescue=this.service.canSimulateOrderAd,real=!!kind&&(earned||retry||this.service.canOrderAd('rescue')||simRescue);
  if(!kind||!real)return false;
  run.held=false;this.page='settle';this.shade();const p=this.modal;
  this.shell(p,48,310,644,715);this.titleCard('配送补救','coral',260,445,42);
  this.icon(p,'warning',370,445,105);
  this.text(p,kind==='both'?'配送时间耗尽，餐品已损坏':kind==='time'?'配送时间耗尽':'餐品完整度已降至 0',80,516,580,61,38,INK,true);
  this.text(p,kind==='both'?'延长补救15秒，餐品恢复至65%':kind==='time'?'延长补救15秒，原超时记录保留':'餐品恢复至65%，确认安全再出发',80,585,580,68,29,GREEN,true);
  this.text(p,'每单仅1次 · 原违规、赔偿和超时不清除',85,657,570,40,23,'#9e7c56',true);
  this.clayButton(p,earned?'使用已领取补救':retry?'领取配送补救':real?(simRescue?'GM模拟广告 · 继续补救':'看广告 · 继续补救'):'补救 · 正式广告位待配置',84,724,572,90,real?'blue':'cream',real?()=>void this.action(async()=>{
   const result=earned?{ok:true,kind:'rescue',targetId:run.assignmentId,rescueType:run.adRescue,simulation:simRescue}:retry?await this.service.recoverOrderReward():await this.service.watchOrderAd('rescue',run.assignmentId,kind,simRescue);
   if(result.ok&&result.kind==='rescue'&&result.targetId===run.assignmentId&&run.applyAdRescue(result.rescueType)){
    if(this.page==='settle'&&this.run===run)this.showRun();
    this.notice((result.simulation?'GM模拟 · ':'')+'补救成功 · 继续安全配送');
   }else{
    if(this.page==='settle'&&this.run===run)this.failureRescue();
    this.notice(result.ok?'本次补救已不可用':result.message);
   }
  }):undefined,real?'camera':undefined,32);
  this.clayButton(p,'直接结算',84,848,572,89,'gold',()=>{if(this.page==='settle'&&this.run===run){this.page='run';this.finish(false,true)}},undefined,34);
  this.text(p,'不观看广告也可以正常结算',85,945,570,28,21,'#98744e',true);
  return true;
 }
 private finish(complete:boolean,skipRescue=false){
  if(this.page!=='run'||!this.run)return;
  if(!complete&&!skipRescue&&this.failureRescue())return;this.page='settle';this.run.held=false;this.settlingInput=this.run.result(complete);this.shade();const p=this.modal;
  this.shell(p,60,449,620,415);this.titleCard('结算中','blue',404,360,40);
  this.icon(p,'list',370,561,85);this.text(p,'正在生成配送小票',82,623,576,75,35,INK,true);
  this.clayButton(p,'重试结算',110,741,520,85,'gold',()=>void this.finishRequest(),undefined,32);void this.finishRequest();
 }
 private async finishRequest(){await this.action(async()=>{const old=C.gearFor(this.s.xp);const result=await this.service.settle(this.settlingInput);this.lastResult=result;this.receipt(result,C.gearFor(this.s.xp)>old);if(this.rankAllowed()&&this.platform.friendRankOptedIn)void this.platform.syncFriendIncome(C.stats(this.s).income);const attempt=this.attempt;this.scheduleOnce(()=>this.recorder.finish(attempt),1.1)})}
 private receipt(r:any,unlocked:boolean,quiet=false){
  this.page='settle';this.shade();const p=this.modal;
  if(!quiet)this.sounds.play(r.dailyRewardBonus>0?'upgrade':!r.complete?'miss':unlocked?'upgrade':'delivery');
  const video=this.videoEnabled&&this.s.recording,card=this.platform.canShareCard;
  const credit=Number(r.companyFineCredit)||0,offerFine=companyFineOffer(r),pending=this.service.orderRewardPending,pendingFine=pending?.kind==='company-fine'&&pending.targetId===r.id;
  const simReceipt=this.service.canSimulateOrderAd,canFine=!!offerFine&&(this.service.canOrderAd('company-fine')||simReceipt),showFine=!!credit||pendingFine||canFine||!!offerFine&&this.service.canClearProgress;
  const bonus=r.adSettlementBonus,bonusOffer=settlementAdOffer(r),pendingBonus=pending?.kind==='settlement-bonus'&&pending.targetId===r.id;
  const canBonus=!!bonusOffer&&(this.service.canOrderAd('settlement-bonus')||simReceipt),showBonus=!!bonus||pendingBonus||canBonus||!!bonusOffer&&this.service.canClearProgress;
  this.shell(p,38,174,664,video||card||showFine||showBonus?1050:940);this.titleCard(r.mode==='pair'?'顺路拼单小票':r.mode==='urgent'?'高价急单小票':'骑手配送小票','blue',124,486,39);
  this.icon(p,r.complete?'check':'warning',120,270,70);
  this.text(p,r.mode==='pair'?'已交付 '+r.deliveredCount+'/2 单':r.complete?'送达成功！':'本单已结束',168,238,484,63,47,INK,true,Label.HorizontalAlign.LEFT);
  this.text(p,r.food+' · '+r.place,169,303,470,52,26,'#946f50',false,Label.HorizontalAlign.LEFT);
  this.panel(p,71,375,598,184,'#ead4ac',32,'#fffcee');
  this.panel(p,78,382,584,170,'#fff4d9',29,'#fffdf3');
  this.icon(p,'coin',150,469,96);
  const rated=Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5;
  this.text(p,'本单模拟净收入',217,392,rated?196:400,48,rated?22:26,'#9a723e',true,Label.HorizontalAlign.LEFT);
  this.text(p,String(r.income),211,437,rated?190:412,97,rated?57:74,r.income>=0?GREEN:'#c46440',true,Label.HorizontalAlign.LEFT);
  if(rated){
   this.panel(p,412,395,2,143,'#e2c998',1);
   this.text(p,'配送评价 '+r.rating+'/5',423,397,224,36,23,'#997140',true);
   for(let i=0;i<5;i++){
    const n=this.nodeAt(p,'RatingStar'+(i+1),447+i*43,455,39,39),g=n.addComponent(Graphics),filled=i<r.rating;
    const draw=(scale:number,dy:number,color:string)=>{g.fillColor=this.color(color);for(let j=0;j<10;j++){const a=Math.PI/2+j*Math.PI/5,rr=18*scale*(j%2===0?1:.49);if(j===0)g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr+dy);else g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr+dy)}g.close();g.fill()};
    draw(1,-2,filled?'#b48036':'#cbbfa5');draw(.94,0,filled?'#efb844':'#e0d5be');draw(.73,2,filled?'#ffe090':'#e8ded0');
   }
   this.text(p,r.ratingBonus?'五星补贴 +'+r.ratingBonus:'五星可获额外补贴',422,493,226,43,r.ratingBonus?25:21,r.ratingBonus?'#397f57':'#97794f',true);
  }
  const data=[
   ['coin','模拟配送收入',String(r.gross),'#a97731'],
   ['warning','扣减明细 ›','− '+r.penalty,'#c46d4e'],
   ['star',r.adSettlementBonus?'含广告额外 '+r.adSettlementBonus.xp+' EXP':r.xpPickup?'配送 +'+r.xpBase+' · 拾取 +'+r.xpPickup:'骑手经验','+'+r.xp+' EXP','#398965'],
   ['bowl','餐品完整',r.quality+'%','#438cb0'],
  ];
  data.forEach(([icon,caption,val,color],i)=>{const x=71+i%2*303,y=577+Math.floor(i/2)*102;
   const item=this.shell(p,x,y,295,92,'well',23);
   if(i===1){item.name='ReceiptDeductionDetails';this.press(item,()=>this.deductionDetails(r,()=>this.receipt(r,unlocked,true)));}
   if(i===2){const star=this.nodeAt(p,'ExperienceReceipt',x+43,y+46,51,51);this.drawXP(star,24)}else this.icon(p,icon as Icon,x+43,y+46,51);
   this.text(p,caption,x+80,y+7,206,34,23,'#967456',true,Label.HorizontalAlign.LEFT);
   this.text(p,val,x+80,y+39,206,44,32,color,true,Label.HorizontalAlign.LEFT);
  });
  const driverComp=Math.max(0,Number(r.driverCompensation)||0);
  const summary=driverComp?'对方模拟赔偿 +'+driverComp+(r.eventCompensation?' · 奇遇赔付 −'+r.eventCompensation:''):r.eventCompensation?'奇遇模拟赔付 −'+r.eventCompensation:r.eventBonus?'奇遇模拟奖励 +'+r.eventBonus:r.lateSeconds?'超时 '+r.lateSeconds+' 秒 · 已扣 '+r.latePenalty:r.mode==='pair'?'拼单完成 '+r.deliveredCount+'/2 · 合单奖 +'+r.modeBonus:r.mode==='urgent'?'安全急单补贴 +'+r.modeBonus:unlocked?'装备解锁 · '+C.GEAR[C.gearFor(this.s.xp)].name:r.tag||'安全送达比什么都重要';
  const extras=[r.weatherBonus>0?'恶劣天气补贴 +'+r.weatherBonus:'',r.dailyRewardBonus>0?'冲单达标奖 +'+r.dailyRewardBonus:''].filter(Boolean).join(' · ');
  this.infoPill(p,summary,75,795,590,extras?35:58,unlocked?'#d3ebc8':'#f4dfbb',unlocked?'#397f57':'#89613e',extras?22:27);
  if(extras)this.infoPill(p,extras+' · 已入账',75,834,590,34,'#d3ebc8','#397f57',21);
  const today=C.stats(this.s,C.dayKey(this.service.now())).orders;
  if(r.timingVersion===5){
   const timeNote='配送 '+r.rideSeconds+'秒 / '+r.deadline+'秒 · '+(r.roadEvents?.length||0)+' 次道路事件';
   this.text(p,timeNote+'\n'+(r.pilotStage?'最佳连击 ×'+r.bestCombo+' · ':'')+'今日累计完成 '+today+' 单',76,extras?870:855,588,extras?44:58,extras?18:22,'#88694f',true);
  }else this.text(p,'今日累计完成 '+today+' 单',76,extras?872:862,588,42,extras?20:25,'#88694f',true);
  // Advertising actions occupy one reserved row below the unchanged receipt
  // details. Sharing remains its own user-initiated action, never a reward.
  const shared=!!(video||card),ads=showFine||showBonus,both=showFine&&showBonus;
  const shareX=ads&&!both?378:84,shareW=ads&&!both?278:572,shareY=both?1007:916,shareH=both?56:88;
  if(showFine){
   const label=credit?'公司已代缴 +'+credit:pendingFine?'领取代缴奖励':canFine?(simReceipt?'GM模拟广告 · 代缴':'公司代缴（看广告）'):'公司代缴 · 待配置';
   this.clayButton(p,label,84,916,both||shared?278:572,both?61:88,credit?'mint':canFine||pendingFine?'blue':'cream',pendingFine||canFine?()=>void this.claimReceiptAd(r,unlocked,'company-fine',simReceipt):undefined,undefined,both||shared?25:31);
  }
  if(showBonus){
   const label=bonus?'基础奖励已加成':pendingBonus?'领取基础加成':canBonus?(simReceipt?'GM模拟广告 · 加成':'基础奖励加倍（广告）'):'基础奖励加倍 · 待配置';
   this.clayButton(p,label,both?378:84,916,both||shared?278:572,both?61:88,bonus?'mint':canBonus||pendingBonus?'blue':'cream',pendingBonus||canBonus?()=>void this.claimReceiptAd(r,unlocked,'settlement-bonus',simReceipt):undefined,undefined,both||shared?24:31);
  }
  if(ads){
   const notes=[];
   if(showFine)notes.push((credit?'代缴 +'+credit:'可代缴 '+offerFine)+'（超时/未完成/临检模拟扣款）');
   if(showBonus)notes.push((bonus?'额外奖励 +'+bonus.fare+' · '+bonus.xp+'EXP':'基础酬劳 +'+(bonusOffer?.fare||0)+' · 基础经验 +'+(bonusOffer?.xp||0)));
   this.text(p,notes.join('  ｜  '),80,both?978:1004,580,both?26:29,19,'#58806e',true);
   if(!both)this.text(p,showFine?'违规记录照记，事故赔偿与餐损不代缴':'额外基础收入与经验，不重复补贴、拾取或单量',80,1034,580,27,19,'#98744e',true);
  }
  if(video){
   const sh=this.clayButton(p,'发布本单视频',shareX,shareY,shareW,shareH,'blue',()=>{if(this.recorder.state().state==='ready')this.recorder.share(this.attempt,GAME_TITLE+' · '+(r.eventTitle||'今日骑手'),[GAME_TITLE,'骑手奇遇'])},'camera',ads?25:32);
   this.shareButton=sh.n;this.shareLabel=sh.l;this.shareShadow=sh.shadow;
   if(!ads)this.recordLabel=this.text(p,'',82,1011,576,50,22,'#98744e',true);
  }else if(card){
   this.clayButton(p,'分享给好友',shareX,shareY,shareW,shareH,'blue',()=>this.shareCard(r.complete?'这单送到了，餐品完整度 '+r.quality+'%！你能拿满分吗？':'这单有点难，你能稳稳送到吗？'),'message',ads?25:32);
   if(!ads)this.text(p,'和好友一起体验骑手奇遇',82,1011,576,50,22,'#98744e',true);
  }
  this.clayButton(p,'再跑一单',84,video||card||ads?1082:972,572,101,'gold',()=>{this.recorder.finish(this.attempt);this.run=undefined;this.lobby()},'bike',42);
  this.refreshRecording(this.recorder.state());
 }
 private async claimReceiptAd(r:any,unlocked:boolean,kind:OrderAdKind,simulate=false){
  await this.action(async()=>{
   if(this.page!=='settle')return;
   const pending=this.service.orderRewardPending;
   const oldLevel=C.gearFor(this.s.xp),result=pending?await this.service.recoverOrderReward():await this.service.watchOrderAd(kind,r.id,undefined,simulate);
   if(!result.ok){this.notice(result.message);return}
   const updated=this.s.ledger.find((v:any)=>v.id===r.id)||r;
   this.lastResult=updated;
   const raised=C.gearFor(this.s.xp)>oldLevel;
   if(this.page==='settle')this.receipt(updated,unlocked||raised,true);if(raised)this.sounds.play('upgrade');
   if(['company-fine','settlement-bonus'].includes(result.kind)&&this.rankAllowed()&&this.platform.friendRankOptedIn)void this.platform.syncFriendIncome(C.stats(this.s).income);
   this.notice(this.orderAdMessage(result)+(raised?' · 新装备解锁':''));
  })
 }
 private deductionDetails(r:any,back:()=>void,index=0,estimate=false){
  this.shade();const p=this.modal,lines=C.receiptDeductions(r);
  // All rows are present in one masked vertical List; totals and return stay fixed.
  const rowH=93,viewH=Math.max(93,Math.min(lines.length*rowH,550)),overflow=lines.length*rowH>viewH;
  const height=340+viewH,top=Math.max(190,(H-height)/2);
  this.refCard(p,38,top,664,height,35,'refCard');
  this.refCard(p,75,top-54,590,101,30,'refCoral');
  this.refText(p,estimate?'预计扣减明细':'模拟扣减明细',89,top-36,562,68,40,'#fffdf4',true,Label.HorizontalAlign.CENTER);
  this.refCard(p,73,top+66,594,112,25,'refCream');
  this.refText(p,estimate?'当前预计扣减':'扣减合计',92,top+77,272,40,28,'#a36647',true);
  this.refText(p,'− '+this.money(Number(r.penalty)||0),360,top+72,286,63,46,'#bd523c',true,Label.HorizontalAlign.RIGHT);
  this.refText(p,estimate?'配送已暂停 · 最终金额以结算小票为准':'模拟配送 '+this.money(Number(r.gross)||0)+(r.companyFineCredit?' + 代缴 '+this.money(r.companyFineCredit):'')+'  −  扣减  =  净收入 '+this.money(Number(r.income)||0),92,top+134,552,36,24,'#73533a',true,Label.HorizontalAlign.CENTER);
  if(!lines.length)this.refText(p,'本单无扣减，保持平稳配送！',93,top+195,552,76,28,'#40866c',true,Label.HorizontalAlign.CENTER);
  else{
   const viewport=this.nodeAt(p,'DeductionViewport',370,top+187+viewH/2,608,viewH);
   viewport.active=false;viewport.addComponent(Mask);
   const content=new Node('DeductionContent');content.layer=UI;viewport.addChild(content);
   const transform=content.addComponent(UITransform);
   transform.setContentSize(608,lines.length*rowH);transform.setAnchorPoint(.5,1);
   content.setPosition(0,viewH/2,0);
   // UI helpers use the original design coordinate system; sheet origin matches
   // the top of the scroll content, not the position of the popup.
   const sheet=new Node('DeductionSheet');sheet.layer=UI;content.addChild(sheet);
   sheet.addComponent(UITransform).setContentSize(W,H);sheet.setPosition(0,-H/2,0);
   lines.forEach((v:any,i:number)=>{
    const y=i*rowH;
    const row=this.refCard(sheet,74,y+4,592,84,21,'refCream');row.name='DeductionRow:'+i;
    this.refText(sheet,v.label,92,y+8,405,35,27,'#654b38',true);
    this.refText(sheet,v.detail,92,y+44,405,36,22,'#99765b');
    this.refText(sheet,'− '+this.money(v.amount),500,y+13,145,64,32,'#b9543e',true,Label.HorizontalAlign.RIGHT);
   });
   const scroll=viewport.addComponent(ScrollView);scroll.content=content;scroll.horizontal=false;
   scroll.vertical=true;scroll.inertia=true;scroll.elastic=false;scroll.cancelInnerEvents=true;
   viewport.active=true;
  }
  const footer=top+height-142;
  this.refText(p,overflow?'↕ 上下滑动查看全部 '+lines.length+' 项':'以上金额均为游戏模拟',84,footer,572,46,22,'#9a775d',true,Label.HorizontalAlign.CENTER);
  this.refBtn(p,estimate?'继续配送':'返回',85,footer+52,570,76,'refGold',back,32,'#6e4c25');
 }
 private refreshRecording(r:RecordResult){
  const valid=r.roundId===this.attempt,ready=valid&&r.state==='ready';
  if(this.shareLabel&&this.page==='settle'){
   const title=ready?'发布本单视频':r.state==='unsupported'?'录屏不可用':r.state==='error'?'本单录屏不可用':r.state==='short'?'本单录屏过短':'正在等待有效录屏';
   this.shareLabel.string=title;if(this.shareShadow)this.shareShadow.string=title;
   this.shareButton?.setScale(ready?1:.98,ready?1:.98,1);
  }
  if(this.recordLabel)this.recordLabel.string=r.state==='unsupported'?(this.page==='run'?'':'当前环境不支持录屏'):valid?(r.message||({recording:'正在录屏',starting:'正在启动录屏',ready:'录屏就绪 · 由你主动发布',stopping:'正在保存',processing:'正在剪辑高光',sharing:'发布器已打开',short:'本次录制时间太短',error:'本单未取得有效视频'} as any)[r.state]||''):'本单未录制';
 }
 private gameSettings(){
  if(this.page!=='game-settings'&&this.page!=='settings')this.utilityOrigin=this.page==='dispatch'?'dispatch':'lobby';
  this.page='game-settings';this.shade();const p=this.modal;
  this.refCard(p,38,218,664,964,42,'refCard');
  this.candy(p,'blueBlock',184,171,372,117);
  this.raised(p,'游戏设置',199,190,342,68,42,'#27638d');
  this.closeCard(239);
  const heading=(label:string,y:number)=>this.refText(p,label,83,y,548,41,26,'#9c7953',true);
  const row=(y:number,icon:Icon,name:string,value:string,fn?:()=>void,active=false)=>{
   this.refCard(p,72,y,596,73,22,'refCream');
   this.icon(p,icon,113,y+36,45);
   this.refText(p,name,150,y+4,302,65,29,'#67482d',true);
   const n=this.refBtn(p,value,472,y+10,180,53,active?'refTeal':'refGold',fn,25,active?'#fffdf5':'#624023');
   n.name='GameSetting:'+name;
  };
  heading('声音与显示',299);
  row(349,'speaker','背景音乐',this.sounds.musicEnabled?'开启':'关闭',()=>{this.sounds.toggleMusic();this.gameSettings()},this.sounds.musicEnabled);
  row(430,this.sounds.enabled?'speaker':'muted','游戏音效',this.sounds.enabled?'开启':'关闭',()=>{this.sounds.toggle();this.gameSettings()},this.sounds.enabled);
  row(511,'bolt','屏幕常亮',this.platform.canKeepAwake?(this.platform.keepAwake?'开启':'关闭'):'暂不支持',this.platform.canKeepAwake?()=>void this.action(async()=>{
   const ok=await this.platform.setKeepAwake(!this.platform.keepAwake);if(this.page==='game-settings'){this.gameSettings();if(!ok)this.notice('当前设备未能设置屏幕常亮')}
  }):()=>this.notice('当前设备暂不支持屏幕常亮'),this.platform.keepAwake&&this.platform.canKeepAwake);
  heading('便捷服务',596);
  row(639,'star','游戏推荐',this.platform.canRecommendGames?'更多游戏':this.platform.canEvaluate?'推荐本作':'查看方式',()=>{
   if(this.platform.canRecommendGames)void this.action(async()=>{if(!await this.platform.recommendGames())this.notice('暂时无法打开游戏推荐')});
   else if(this.platform.canEvaluate)void this.action(async()=>{if(!await this.platform.evaluate())this.notice('暂时无法打开推荐组件')});
   else this.notice(this.platform.channel==='wechat'?'微信更多菜单 · 若有评分及推荐入口，可自愿推荐':'当前渠道暂无游戏推荐入口');
  });
  row(715,'message','游戏评价',this.platform.canEvaluate?'前往评价':this.platform.canFeedback?'反馈建议':'查看方式',()=>{
   if(this.platform.canEvaluate)void this.action(async()=>{if(!await this.platform.evaluate())this.notice('暂时无法打开评价，请从平台菜单进入')});
   else if(this.platform.canFeedback)void this.action(async()=>{if(!await this.platform.feedback())this.notice('暂时无法打开平台反馈')});
   else this.notice(this.platform.channel==='wechat'?'微信右上角 · 游戏更多 · 进入评分或推荐入口（以实际菜单为准）':'当前渠道暂无评价入口');
  });
  row(791,'home','添加我的小程序',this.platform.canFavorite?'打开引导':'查看方式',()=>{
   if(this.platform.canFavorite)void this.action(async()=>{if(!await this.platform.favorite())this.notice('未打开收藏引导，请稍后重试')});
   else this.notice(this.platform.channel==='wechat'?'点击微信右上角 · 选择添加到我的小程序（若菜单提供）':'当前渠道暂无添加入口');
  });
  row(867,'arrow','添加到桌面',this.platform.canShortcut?'打开添加':'查看方式',()=>{
   if(this.platform.canShortcut)void this.action(async()=>{if(!await this.platform.shortcut())this.notice('未添加桌面快捷方式')});
   else this.notice(this.platform.channel==='wechat'?'若微信更多菜单提供“添加到桌面”，可在那里手动添加':'当前设备暂无桌面添加入口');
  });
  row(943,'gear','接单条件','去设置',()=>{this.settingsParent=true;this.settings()});
  this.refBtn(p,'完成',88,1032,564,84,'refGold',()=>this.returnFromUtility(),37,'#68401e','check');
  this.refText(p,'偏好保存在本机 · 游戏推荐不含任何奖励',74,1128,592,33,21,'#8d765c',false,Label.HorizontalAlign.CENTER);
 }
 private settings(){
  if(this.page!=='settings'&&this.page!=='game-settings'){this.settingsParent=false;this.utilityOrigin=this.page==='dispatch'?'dispatch':'lobby'}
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
   ['reward','模拟酬劳',['不限','高酬'],['any','high'],'coin']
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
     locked?undefined:()=>void this.action(async()=>{draft[key]=values[j];const r=await this.service.command('preferences',{preferences:draft});this.settings();if(!r.ok)this.notice(r.message)}),undefined,26);
   });
  });
  this.text(p,'条件只影响下一单 · 凌晨5点刷新拒接次数',75,986,590,60,24,'#907153',true);
  this.clayButton(p,'完成设置',91,1080,558,91,'gold',()=>this.returnFromUtility(),'check',35);
 }
 private gear(selected=C.equippedGear(this.s)){
  if(this.page!=='gear')this.utilityOrigin=this.page==='dispatch'?'dispatch':'lobby';
  this.page='gear';this.shade();
  const root=this.modal,level=C.gearFor(this.s.xp),g=C.GEAR[selected],next=C.GEAR[level+1],equipped=C.equippedGear(this.s),locked=selected>level,fixed=this.s.equippedGear===selected,queued=C.currentGear(this.s)!==equipped;
  this.shell(root,58,256,624,938,'outer',48);
  this.candy(root,'mintBlock',186,177,368,143);
  this.raised(root,'装备成长 · Lv.'+(selected+1),200,193,340,45,31,'#256c40','#fff4ad');
  this.raised(root,g.name,195,235,350,65,46,'#256c40','#ffe98b');
  this.icon(root,'star',173,251,58);this.icon(root,'star',565,209,38);
  this.closeCard(276);
  this.refBtn(root,'职业成长',112,296,224,48,'refTeal',undefined,24,'#fffdf5');
  this.refBtn(root,'主题装备',365,296,224,48,'refCream',()=>this.themedGear(),24);
  // Share frame matches exactly the exported 5:4 region. It contains real
  // studio output, not an icon stand-in or an image of the whole phone screen.
  const frame=this.refCard(root,100,347,540,432,30,'refHoney');frame.name='EquipmentShareFrame';
  this.panel(root,114,361,512,402,'#fff3d9',29,'#fff8e8');
  this.icon(root,'spark',148,398,35);this.icon(root,'spark',592,395,29);
  this.refText(root,GAME_TITLE+' · 装备图鉴',178,370,384,41,27,'#a06e37',true,Label.HorizontalAlign.CENTER);
  this.refText(root,'Lv.'+(selected+1)+' '+g.name,176,410,388,43,35,'#604123',true,Label.HorizontalAlign.CENTER);
  const preview=this.nodeAt(root,'Studio',370,558,473,273);
  this.studioSprite(preview,this.world.inspect(selected),473,273);
  // Browsing buttons intentionally remain outside the capture crop.
  if(selected>0)this.box(root,'‹',40,527,58,62,()=>this.gear(selected-1));
  if(selected<C.GEAR.length-1)this.box(root,'›',642,527,58,62,()=>this.gear(selected+1));
  this.icon(root,'star',143,693,34);this.icon(root,'star',597,697,29);
  this.refBtn(root,selected>level?'未解锁 · '+g.xp+' EXP':selected===equipped?(queued?'下单使用':'当前装备'):'已解锁',236,666,268,48,selected>level?'refCream':'refTeal',undefined,24,selected>level?'#9c7953':'#fffdf5');
  this.refText(root,g.model+' · '+g.bag,132,721,476,37,25,'#765435',true,Label.HorizontalAlign.CENTER);
  const xp=this.s.xp,target=next?.xp;
  this.surface(root,'track',109,794,522,56);
  const width=508*Math.min(1,target?xp/target:1);
  if(width>0)this.surface(root,'greenBar',116,800,width,44);
  this.softShadow(this.text(root,target?'经验 '+xp+' / '+target+' · 下一级 '+next.name:'经验 '+xp+' · 已满级',116,798,508,46,24,INK,true),'#ffffffbf',2,1);
  const trait=VEHICLE_TRAITS[selected];
  this.refCard(root,100,858,540,112,24,'refCream');
  this.icon(root,'spark',134,885,38);
  this.refText(root,trait.name+' · '+trait.fit,159,865,460,34,27,'#327b63',true);
  this.refText(root,trait.detail,114,900,512,30,22,'#684526',true);
  this.refText(root,trait.limit,114,933,512,29,20,'#976d50');
  const chooseLabel=locked?'尚未激活':selected===equipped?(fixed?(queued?'下单使用':'当前已装备'):'固定使用'):'使用这套装备';
  this.clayButton(root,chooseLabel,100,982,540,76,locked||fixed?'stone':'mint',!locked&&!fixed?()=>void this.action(async()=>{
   const result=await this.service.command('equipment-gear',{gear:selected});
   if(!result.ok){this.notice(result.message);return}
   this.world.setGear(C.currentGear(this.s),C.currentTheme(this.s));
   if(this.page==='gear')this.gear(selected);
   this.notice(result.nextOrder?'已选择 · 完成本单后生效':'已装备 · '+g.model);
  }):undefined,'check',31);
  if(this.platform.canEquipmentShare){
   this.clayButton(root,'分享装备',99,1074,263,75,'blue',()=>this.shareEquipment(selected),'message',29);
   this.clayButton(root,this.utilityOrigin==='dispatch'?'返回接单':'返回大厅',378,1074,263,75,'gold',()=>this.returnFromUtility(),'check',28);
  }else if(this.platform.canShareCard&&this.platform.channel==='douyin'){
   this.clayButton(root,'分享游戏',99,1074,263,75,'blue',()=>this.shareCard('我的骑手装备：'+g.name),'message',29);
   this.clayButton(root,this.utilityOrigin==='dispatch'?'返回接单':'返回大厅',378,1074,263,75,'gold',()=>this.returnFromUtility(),'check',28);
  }else this.clayButton(root,this.utilityOrigin==='dispatch'?'返回接单':'返回大厅',100,1074,540,75,'gold',()=>this.returnFromUtility(),'check',30);
  this.text(root,queued?'配送中：新装备将在下一单生效':'经验激活装备 · 已激活可自由切换',92,1153,556,34,20,'#85644c');

 }

 private themedGear(selected:ThemeId=activeTheme(this.s)){
  if(this.page!=='gear')this.utilityOrigin=this.page==='dispatch'?'dispatch':'lobby';
  this.page='gear';this.shade();
  const root=this.modal,level=C.equippedGear(this.s),g=C.GEAR[level],theme=themeSpec(selected),active=activeTheme(this.s),unlocked=this.s.xp>=theme.xp;
  const idx=THEMES.indexOf(theme),trait=THEME_TRAITS[selected],queued=C.currentTheme(this.s)!==active;
  this.shell(root,58,256,624,938,'outer',48);
  this.candy(root,'mintBlock',186,177,368,143);
  this.raised(root,'主题装备 · 图鉴',200,193,340,45,31,'#256c40','#fff4ad');
  this.raised(root,theme.name,195,235,350,65,46,'#256c40','#ffe98b');
  this.icon(root,'star',173,251,58);this.icon(root,'star',565,209,38);
  this.closeCard(276);
  this.refBtn(root,'职业成长',112,296,224,48,'refCream',()=>this.gear(),24);
  this.refBtn(root,'主题装备',365,296,224,48,'refTeal',undefined,24,'#fffdf5');
  const frame=this.refCard(root,100,347,540,432,30,'refHoney');frame.name='EquipmentShareFrame';
  this.panel(root,114,361,512,402,'#fff3d9',29,'#fff8e8');
  this.icon(root,'spark',148,398,35);this.icon(root,'spark',592,395,29);
  this.refText(root,GAME_TITLE+' · 主题收藏',178,370,384,41,26,'#a06e37',true,Label.HorizontalAlign.CENTER);
  this.refText(root,theme.name+' · Lv.'+(level+1),176,410,388,43,35,'#604123',true,Label.HorizontalAlign.CENTER);
  const preview=this.nodeAt(root,'ThemeStudio',370,558,473,273);
  this.studioSprite(preview,this.world.inspect(level,selected),473,273);
  if(idx>0)this.box(root,'‹',40,527,58,62,()=>this.themedGear(THEMES[idx-1].id));
  if(idx<THEMES.length-1)this.box(root,'›',642,527,58,62,()=>this.themedGear(THEMES[idx+1].id));
  this.refBtn(root,selected===active?(queued?'下单使用':'当前穿戴'):unlocked?'已解锁':'需 '+theme.xp+' EXP',236,666,268,48,unlocked?'refTeal':'refCream',undefined,24,unlocked?'#fffdf5':'#9c7953');
  this.refText(root,theme.mark,132,721,476,37,25,'#765435',true,Label.HorizontalAlign.CENTER);
  // Five individual theme selectors with their own enamel color swatches and unlock state.
  THEMES.forEach((t,i)=>{
   const x=90+i*114,selectedNow=t.id===selected,open=this.s.xp>=t.xp;
   const tile=this.refCard(root,x,798,104,115,23,selectedNow?'refHoney':'refCream');
   tile.name='ThemeSelect:'+t.id;this.press(tile,()=>this.themedGear(t.id));
   this.panel(root,x+25,809,54,38,'#'+t.primary.toString(16).padStart(6,'0'),16,'#fff8e8');
   this.refText(root,t.short,x+2,850,100,30,25,'#654426',true,Label.HorizontalAlign.CENTER);
   this.refText(root,t.id===active?(queued?'下单使用':'穿戴中'):open?'已拥有':t.xp+' EXP',x+1,882,102,24,18,open?GREEN:'#9a7857',true,Label.HorizontalAlign.CENTER);
  });
  const activeOrder=this.service.pick(),modeOffer=this.utilityOrigin==='dispatch'&&!activeOrder.accepted?C.modeOffer(this.s,(['normal','urgent','pair'] as const)[this.dispatchTab],this.service.now()):null;
  const order=modeOffer?.order?modeOffer:activeOrder,deadline=C.timingFor(order.order,order.index,level).deadline,applicable=themeApplicable(selected,order,climateFor(order),deadline);
  this.refText(root,trait.name+' · '+(applicable?'当前订单适配':'适用 '+trait.condition),95,917,550,30,24,applicable?'#378d79':'#765537',true,Label.HorizontalAlign.CENTER);
  this.refText(root,trait.detail,95,947,550,30,20,'#765537',true,Label.HorizontalAlign.CENTER);
  this.clayButton(root,selected===active?(queued?'下单使用':'已穿戴'):unlocked?'穿戴主题':'经验不足',104,981,532,83,selected===active||!unlocked?'stone':'mint',unlocked&&selected!==active?()=>void this.action(async()=>{
   const result=await this.service.command('equipment-theme',{theme:selected});
   if(!result.ok){this.notice(result.message);return}
   this.world.setGear(C.currentGear(this.s),C.currentTheme(this.s));
   if(this.page==='gear')this.themedGear(selected);
   this.notice(result.nextOrder?'已选择 · 完成本单后生效':'已穿戴 · '+theme.name);
  }):undefined,'check',34);
  if(this.platform.canEquipmentShare)this.clayButton(root,'分享主题',104,1081,258,75,'blue',()=>this.shareEquipment(level,selected),'message',28);
  else if(this.platform.canShareCard&&this.platform.channel==='douyin')this.clayButton(root,'分享主题',104,1081,258,75,'blue',()=>this.shareCard('我的主题装备：'+theme.name),'message',28);
  this.clayButton(root,this.utilityOrigin==='dispatch'?'返回接单':'返回大厅',this.platform.canEquipmentShare||(this.platform.canShareCard&&this.platform.channel==='douyin')?378:104,1081,this.platform.canEquipmentShare||(this.platform.canShareCard&&this.platform.channel==='douyin')?258:532,75,'gold',()=>this.returnFromUtility(),'check',27);
 }
 private shareEquipment(level:number,theme?:ThemeId){
  const g=C.GEAR[level],runtime=globalThis as any;
  // The adapter exposes the actual screen canvas; fall back to Creator's canvas.
  const source=[runtime.GameGlobal?.canvas,runtime.canvas,(game as any).canvas].find(c=>typeof c?.toTempFilePathSync==='function');
  if(!this.platform.shareEquipment(source,EQUIPMENT_CROP,'我的装备 · '+(theme?themeSpec(theme).name:g.name)))this.notice('当前设备未能生成装备截图，请稍后重试');
 }
 private reportBusy=false;
 private async shareReport(report:ReportArt){
  if(this.reportBusy)return;this.reportBusy=true;
  try{const result=await this.platform.publishReport(report);
   if(this.page==='history'&&(result==='error'||result==='unavailable'))this.notice('未能打开图片分享，请稍后重试');
   else if(this.page==='history'&&result==='saved')this.notice('已生成战绩图片');
  }finally{this.reportBusy=false}
 }
 private reportGroups(day:string|null,settled:any[]):ShareGroup[]{
  if(day)return [5,11,17,23].map((h,i)=>{
   const subset=settled.filter((r:any)=>{const hour=new Date(r.at+8*3600000).getUTCHours();return Math.floor(((hour+19)%24)/6)===i});
   return {label:String(h).padStart(2,'0')+':00',complete:subset.reduce((n:number,r:any)=>n+(r.deliveredCount??(r.complete?1:0)),0),safe:this.safeCount(subset)};
  });
  const last=Array.from({length:4},(_,i)=>C.dayKey(this.service.now()-(3-i)*86400000));
  return last.map(d=>{const subset=settled.filter((r:any)=>r.day===d);return {label:d.slice(5),complete:subset.reduce((n:number,r:any)=>n+(r.deliveredCount??(r.complete?1:0)),0),safe:this.safeCount(subset)}});
 }
 private career(tab=0){
  this.page='history';
  const p=this.businessPage(2),stats=C.stats(this.s),level=C.gearFor(this.s.xp);
  this.bizTitle(p,'总战绩');
  this.refBtn(p,'Lv.'+(level+1)+' '+C.GEAR[level].name,288,135,260,48,'refTeal',undefined,25,'#fffdf5');
  this.refCard(p,35,218,670,285,33,'refBlue');
  this.refText(p,'生涯永久总战绩',72,243,374,49,33,'#fffdf6',true);
  this.refBtn(p,'永久累计',387,254,142,42,'refCoral',undefined,23,'#fffdf6');
  this.softShadow(this.refText(p,this.money(stats.income),73,303,430,98,77,'#fffef8',true),'#165d8b8c',3,2);
  this.refText(p,'模拟净收入',74,395,312,36,25,'#e9f9fa',true);
  this.icon(p,'cup',618,321,117);this.icon(p,'spark',650,251,42);
  if(this.platform.canPoster)this.refBtn(p,'晒战绩',500,389,172,52,'refCream',()=>void this.shareReport({
   title:'生涯荣誉战报',subtitle:'我的最佳单次记录 · '+tabs[tab]+' · 最长零洒 '+(this.s.bestStreak||0),income:this.money(stats.income),penalty:this.money(stats.penalty),
   orders:stats.orders,safe:this.safeCount(this.s.ledger),refused:stats.refused,late:stats.late,distance:(stats.distance/1000).toFixed(2)+' km',violations:stats.violations,exp:stats.exp,level:'Lv.'+(level+1)+' '+C.GEAR[level].name,
   groups:this.reportGroups(null,this.s.ledger),rows:rows.map((r:any,i:number)=>({title:(i+1)+' · '+r.food,detail:r.day+' · '+r.place,value:[this.money(r.income),r.quality+'%',r.distance+'m'][tab]})),pageLabel:'个人最佳 TOP 3',kind:'career'
  }),25,'#745336','message');
  const safe=this.safeCount(this.s.ledger);
  this.panel(p,67,441,606,45,'#ffffff35',12);
  this.refText(p,'完单 '+stats.orders+' · 最长零洒 '+(this.s.bestStreak||0)+' · 安全单 '+safe,75,442,590,43,25,'#fffdf8',true,Label.HorizontalAlign.CENTER);
  this.refCard(p,35,530,670,70,28,'refCream');
  const tabs=['模拟收入','送餐最稳','最远配送'];
  tabs.forEach((t,i)=>tab===i?this.refBtn(p,t,44+i*221,537,210,56,'refBlue',undefined,26,'#fffdf4','star'):this.refSegment(p,t,44+i*221,537,210,56,()=>this.career(i),26));
  this.refText(p,'我的最佳单次记录',42,620,540,43,27,'#67543f',true);
  const key=['income','quality','distance'][tab];
  const rows=this.s.ledger.filter((r:any)=>r.complete).slice().sort((a:any,b:any)=>b[key]-a[key]||b.at-a.at).slice(0,3);
  for(let i=0;i<3;i++){
   const y=674+i*118,r=rows[i];
   this.refCard(p,38,y,664,102,23);
   this.icon(p,(['first','second','third'] as const)[i],101,y+50,76);
   this.refText(p,String(i+1),78,y+18,46,52,33,'#fff9df',true,Label.HorizontalAlign.CENTER);
   if(r){
    this.icon(p,this.foodIcon(r.food),173,y+51,66);
    this.refText(p,r.food,215,y+10,300,45,31,'#332820',true);
    this.refText(p,r.day,215,y+57,280,33,23,'#857966');
    const score=[this.money(r.income),r.quality+'%',r.distance+'m'][tab];
    this.refText(p,score,500,y+9,176,78,36,'#dc7856',true,Label.HorizontalAlign.RIGHT);
   }else{
    this.refText(p,'等待新纪录',161,y+15,408,69,29,'#8b7a65',true);
    this.refText(p,'—',583,y+15,88,69,33,'#b6a38b',false,Label.HorizontalAlign.RIGHT);
   }
  }
  this.refCard(p,38,1035,664,140,27,'refHoney');
  this.icon(p,'helmet',107,1101,91);
  this.refText(p,'我的累计战绩',164,1056,342,50,33,'#51381e',true);
  this.refText(p,'EXP '+this.s.xp+' · '+C.GEAR[level].name,165,1106,348,40,25,'#765537');
  this.refText(p,stats.orders+' 单',504,1059,167,78,37,'#a0602b',true,Label.HorizontalAlign.RIGHT);
 }
 private historySheet(header:Node,contentBottom:number,showDetails:boolean){
  const viewport=this.nodeAt(header,'HistoryViewport',W/2,HISTORY_TOP,W,HISTORY_BOTTOM-HISTORY_TOP);
  viewport.active=false;
  this.historyViewport=viewport.getComponent(UITransform)!;
  this.historyViewport.setAnchorPoint(.5,1);
  this.anchorControls();
  viewport.addComponent(Mask);
  const content=this.nodeAt(viewport,'HistoryContent',W/2,H/2,W,contentBottom-HISTORY_TOP);
  content.getComponent(UITransform)!.setAnchorPoint(.5,1);
  // Retain the original design coordinates inside the top-aligned scroll content.
  const sheet=this.nodeAt(content,'HistorySheet',W/2,H-HISTORY_TOP,W,H);
  const scroll=viewport.addComponent(ScrollView);
  scroll.horizontal=false;scroll.vertical=true;scroll.inertia=true;scroll.elastic=false;
  scroll.cancelInnerEvents=true;scroll.content=content;
  viewport.active=true;
  if(showDetails){
   const offset=Math.min(HISTORY_DETAILS_Y-HISTORY_TOP-12,scroll.getMaxScrollOffset().y);
   scroll.scrollToOffset(new Vec2(0,offset),0);
  }
  return sheet;
 }
 private eventHistory(r:any,day:string|null,index:number,detailPage=0){
  this.shade();const p=this.modal;
  const entries=[...(r.eventResultText?[{title:r.eventPlotTitle||r.eventTitle||'骑手奇遇',tag:r.eventCash?'模拟 '+(r.eventCash>0?'+':'')+r.eventCash:r.eventPhase==='parked'?'停车交付':'骑行途中',text:r.eventResultText}]:[]),
   ...(Array.isArray(r.roadEvents)?r.roadEvents.map((v:any)=>({title:v.plotTitle||{gate:'门岗通行',elder:'道路礼让',football:'足球突发',tipsy:'醉汉避让',box:'纸箱盲盒',duck:'鸭鸭来碰瓷',police:'交警临检',signal:'信号灯通行',zebra:'斑马线礼让',turn:'机动车右转',door:'车门突发',driver:'后车追尾险情'}[v.kind]||'道路事件',tag:v.cash?'模拟 '+(v.cash>0?'+':'')+v.cash:'耗时 '+v.seconds+' 秒'+(v.loss?' · 餐损 '+v.loss+'%':''),text:v.text})):[])];
  if(r.weatherBonus>0)entries.push({title:'恶劣天气补贴',tag:'模拟 +'+r.weatherBonus,text:(r.weatherName||'雨天')+'配送完成，平台补贴已自动入账。'});
  if(r.dailyRewardBonus>0)entries.push({title:'每日冲单达标奖',tag:'模拟 +'+r.dailyRewardBonus,text:(r.dailyRewards||[]).map((m:any)=>'完成 '+m.orders+' 单，奖励 +'+m.bonus).join(' · ')+'，奖励已计入净收入。'});
  const lastPage=Math.max(0,Math.ceil(entries.length/4)-1);detailPage=Math.max(0,Math.min(lastPage,detailPage));
  const list=entries.slice(detailPage*4,detailPage*4+4),height=250+list.length*160,top=Math.max(165,(H-height)/2);
  this.refCard(p,36,top,668,height,35);this.refCard(p,75,top-48,590,94,30,'refGold');
  this.refText(p,r.eventResultText||r.roadEvents?.length?'奇遇回放':r.weatherBonus>0||r.dailyRewardBonus>0?'订单明细':'奇遇回放',89,top-31,562,65,40,'#754e22',true,Label.HorizontalAlign.CENTER);
  if(lastPage){this.refBtn(p,'‹',76,top+12,65,45,'refCream',()=>this.eventHistory(r,day,index,detailPage-1),29,'#6e4c25');this.refText(p,(detailPage+1)+'/'+(lastPage+1),153,top+12,432,42,24,'#946d43',true,Label.HorizontalAlign.CENTER);this.refBtn(p,'›',599,top+12,65,45,'refCream',()=>this.eventHistory(r,day,index,detailPage+1),29,'#6e4c25')}
  list.forEach((v,i)=>{
   const y=top+66+i*160;this.refCard(p,72,y,596,146,25,'refCream');
   this.icon(p,'message',110,y+35,36);
   this.refText(p,v.title,136,y+8,300,44,29,'#5a422b',true);
   this.refText(p,v.tag,410,y+9,235,40,23,'#946d43',true,Label.HorizontalAlign.RIGHT);
   this.text(p,v.text,90,y+58,554,77,27,'#5a422b',true,Label.HorizontalAlign.LEFT);
  });
  if(r.penalty>0){
   this.refBtn(p,'返回记录',88,top+height-108,272,88,'refCream',()=>this.history(day,index,true),32,'#6e4c25');
   this.refBtn(p,'扣减明细 ›',380,top+height-108,272,88,'refGold',()=>this.deductionDetails(r,()=>this.eventHistory(r,day,index,detailPage)),30,'#6e4c25');
  }else this.refBtn(p,'返回记录',88,top+height-108,564,88,'refGold',()=>this.history(day,index,true),35,'#6e4c25');
 }
 private history(day:string|null=this.currentDate(),index=0,showDetails=false){
  this.page='history';
  const today=this.currentDate(),header=this.businessPage(1);
  const days=[...new Set([today,...this.s.ledger.map((r:any)=>r.day),...C.dispatchState(this.s).refusals.map((r:any)=>r.day)])].sort().reverse(),st=C.stats(this.s,day);
  const settled=this.s.ledger.filter((r:any)=>!day||r.day===day);
  this.bizTitle(header,'我的统计');
  this.refCard(header,462,127,243,62,22,'refCream');
  if(day)this.refBtn(header,'今日',466,131,116,54,'refGold',()=>this.history(today),27,'#543616');else this.refSegment(header,'今日',466,131,116,54,()=>this.history(today),27);
  if(!day)this.refBtn(header,'生涯',584,131,116,54,'refGold',()=>this.history(null),27,'#543616');else this.refSegment(header,'生涯',584,131,116,54,()=>this.history(null),27);
  const rows=[...settled.map((r:any)=>({...r,kind:'settle'})),...C.dispatchState(this.s).refusals.filter((r:any)=>!day||r.day===day).map((r:any)=>({...r,kind:'reject'}))].sort((a,b)=>b.at-a.at);
  const maxPage=Math.max(0,Math.ceil(rows.length/HISTORY_PAGE_SIZE)-1);
  index=Math.min(Math.max(0,index),maxPage);
  const page=rows.slice(index*HISTORY_PAGE_SIZE,(index+1)*HISTORY_PAGE_SIZE);
  const pagerY=page.length?HISTORY_FIRST_ROW+page.length*HISTORY_STEP+5:1135;
  const p=this.historySheet(header,pagerY+62,showDetails);
  this.image(p,'refSunset',370,343,700,266);
  this.icon(p,'chart',82,260,47);
  this.refText(p,day?'当日模拟战绩':'生涯模拟战绩',115,240,405,52,32,'#633d22',true);
  this.softShadow(this.refText(p,this.money(st.income),65,294,452,100,77,'#fffef7',true),'#92612d9c',3,2);
  this.refText(p,'模拟净收入 · 扣减 '+this.money(st.penalty),68,386,433,34,25,'#664121',true);
  this.icon(p,'spark',653,267,61);this.icon(p,'refBike',620,420,70);
  if(this.platform.canPoster)this.refBtn(p,'晒战绩',507,322,167,58,'refCream',()=>void this.shareReport({
   title:day?'我的每日战报':'我的生涯战报',subtitle:(day?day:'全部营业日')+' · 05:00 更新 · 实际游戏记录',income:this.money(st.income),penalty:this.money(st.penalty),orders:st.orders,safe:this.safeCount(settled),refused:st.refused,late:st.late,distance:(st.distance/1000).toFixed(2)+' km',violations:st.violations,exp:st.exp,level:'Lv.'+(C.gearFor(this.s.xp)+1)+' '+C.GEAR[C.gearFor(this.s.xp)].name,
   groups,rows:page.map((r:any)=>({title:r.food+' · '+r.place,detail:(day?'':r.day.slice(5)+' ')+this.displayTime(r.at)+' '+(r.kind==='reject'?'拒接':r.mode==='pair'?'拼单 '+r.deliveredCount+'/2':r.complete?(r.lateSeconds?'超时送达':'已送达'):'未完成')+(r.eventResultText?' · '+r.eventTitle:''),value:r.kind==='reject'?'拒接':(r.income>0?'+':'')+this.money(r.income),bad:r.kind==='reject'||r.income<0})),pageLabel:'第 '+(index+1)+' / '+(maxPage+1)+' 页',kind:day?'day':'career'
  }),27,'#735035','message');
  this.panel(p,64,425,498,35,'#ffefd38e',17);
  this.refText(p,'完单 '+st.orders+' 单 · 安全 '+this.safeCount(settled)+' · 超时 '+st.late+' · 拒接 '+st.refused,69,425,488,35,25,'#674321',true,Label.HorizontalAlign.CENTER);
  this.refText(p,'天气补贴 +'+this.money(st.weatherBonus)+'  ·  冲单奖励 +'+this.money(st.dailyRewardBonus),72,462,596,30,22,'#674321',true,Label.HorizontalAlign.CENTER);
  this.refCard(p,35,497,670,390,27);
  this.icon(p,'chart',73,540,44);
  this.refText(p,day?'当日跑单数据':'最近四个营业日',104,511,360,55,32,'#322c24',true);
  this.refText(p,'完单 / 安全单',462,519,215,41,23,'#756854',true,Label.HorizontalAlign.RIGHT);
  const groups=this.reportGroups(day,settled);
  const max=Math.max(1,...groups.map(g=>g.complete));
  const base=720;
  this.panel(p,68,base,603,2,'#d6cfc0',0);
  groups.forEach((g,i)=>{
   const x=94+i*149;
   const hs=116*g.complete/max,ss=116*g.safe/max;
   if(hs>0)this.refCard(p,x,base-hs,45,hs,Math.min(11,hs/2),'refGold');
   if(ss>0)this.refCard(p,x+54,base-ss,45,ss,Math.min(11,ss/2),'refTeal');
   if(hs>0)this.refText(p,String(g.complete),x-7,base-hs-30,59,28,23,'#725429',true,Label.HorizontalAlign.CENTER);
   if(ss>0)this.refText(p,String(g.safe),x+47,base-ss-30,59,28,23,'#426c68',true,Label.HorizontalAlign.CENTER);
   this.refText(p,g.label,x-14,727,128,36,24,'#746d61',false,Label.HorizontalAlign.CENTER);
  });
  if(!settled.length)this.refText(p,'完成配送后显示实际跑单数据',94,640,552,50,26,'#9a8973',true,Label.HorizontalAlign.CENTER);
  this.panel(p,65,774,610,2,'#e2dacd',0);
  const metrics:[Icon,string,string][]=[['pin','配送里程',(st.distance/1000).toFixed(2)+'km'],['routeSafe','违规次数',st.violations+' 次'],['star','累计经验',st.exp+' EXP']];
  metrics.forEach(([ico,label,value],i)=>{
   const x=58+i*206;if(i)this.panel(p,x,793,2,75,'#e3dacb',0);
   this.icon(p,ico,x+31,809,33);
   this.refText(p,label,x+52,791,144,35,24,'#756c5e',false);
   this.refText(p,value,x,828,204,43,32,'#332921',true,Label.HorizontalAlign.CENTER);
  });
  this.refText(p,'跑单明细',37,HISTORY_DETAILS_Y,230,49,32,'#332921',true);
  if(day){
   const j=days.indexOf(day);
   this.refBtn(p,'‹',309,904,49,50,j<days.length-1?'refCream':'stone',j<days.length-1?()=>this.history(days[j+1] as string):undefined,30,'#795a3f');
   this.refText(p,day===today?'今日':day,362,908,246,44,25,'#77604b',true,Label.HorizontalAlign.CENTER);
   this.refBtn(p,'›',615,904,49,50,j>0?'refCream':'stone',j>0?()=>this.history(days[j-1] as string):undefined,30,'#795a3f');
  }else this.refText(p,'全部日期',423,907,246,44,25,'#77604b',true,Label.HorizontalAlign.RIGHT);
  if(!page.length){
   this.refCard(p,38,962,664,150,22);
   this.icon(p,'parcel',125,1035,92);
   this.refText(p,'暂无记录',200,982,456,50,31,'#67543b',true);
   this.refText(p,'跑完第一单后，战绩会自动记录',200,1032,465,46,26,'#887a68');
  }
  page.forEach((r,i)=>{
   const y=HISTORY_FIRST_ROW+i*HISTORY_STEP;
   const row=this.refCard(p,38,y,664,77,21);
   if(r.eventResultText||r.roadEvents?.length||r.weatherBonus>0||r.dailyRewardBonus>0){row.name='EventHistoryRow';this.press(row,()=>this.eventHistory(r,day,index))}
   else if(r.kind==='settle'&&r.penalty>0){row.name='DeductionHistoryRow';this.press(row,()=>this.deductionDetails(r,()=>this.history(day,index,true)))}
   this.icon(p,r.kind==='reject'?'warning':this.foodIcon(r.food),91,y+39,61);
   this.refText(p,r.food+' · '+r.place,132,y+5,409,37,27,'#322820',true);
   const status=r.kind==='reject'?'拒接':r.mode==='pair'?'拼单 '+r.deliveredCount+'/2':r.complete?(r.lateSeconds?'超时送达':'已送达'):'未完成';
   const hasRewards=r.weatherBonus>0||r.dailyRewardBonus>0,hasStory=!!(r.eventResultText||r.roadEvents?.length);
   const detail=(hasRewards?' · 补贴/奖励 ›':r.penalty>0&&!hasStory?' · 扣减明细 ›':'');
   this.refText(p,(day?'':r.day.slice(5)+' ')+this.displayTime(r.at)+detail+' '+status+(!hasRewards&&hasStory?(r.penalty>0?' · 奇遇/扣减 ›':r.eventResultText?' · '+r.eventTitle+' ›':' · 道路奇遇 ›'):'').toString(),132,y+42,423,30,23,'#7d7063');
   const score=r.kind==='reject'?'拒接':(r.income>0?'+':'')+this.money(r.income);
   const rated=r.kind==='settle'&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5;
   this.refText(p,score,545,y+(rated?5:9),132,rated?35:59,rated?28:30,r.kind==='reject'||r.income<0?'#d47758':'#332921',true,Label.HorizontalAlign.RIGHT);
   if(rated||r.companyFineCredit)this.refText(p,(rated?r.rating+'星':'')+(r.companyFineCredit?' · 代缴+'+r.companyFineCredit:r.ratingBonus?' +'+r.ratingBonus:''),545,y+45,132,26,21,r.rating===5?'#9e741e':'#8c7c67',true,Label.HorizontalAlign.RIGHT);
  });
  this.refBtn(p,'上一页',38,pagerY,169,50,index>0?'refCream':'stone',index>0?()=>this.history(day,index-1,true):undefined,25,'#7b6754');
  this.refText(p,(index+1)+' / '+(maxPage+1),220,pagerY,300,50,24,'#907b60',true,Label.HorizontalAlign.CENTER);
  this.refBtn(p,'下一页',533,pagerY,169,50,index<maxPage?'refCream':'stone',index<maxPage?()=>this.history(day,index+1,true):undefined,25,'#7b6754');
 }
 update(dt:number){if(this.hidden)return;if(this.page==='rank'){if(this.rankTab==='daily'&&this.rankSlot!==Math.floor((this.service.now()+3*3600000)/600000))this.showRank('daily');else if(this.rankTab==='friend')this.updateRankCanvas(dt)}if((this.page==='lobby'||this.page==='dispatch')&&!this.busy&&this.lastDay!==C.dayKey(this.service.now())){if(this.page==='dispatch')this.dispatch();else this.lobby()}
  if(this.page==='daily-reward'&&this.lastDay!==C.dayKey(this.service.now()))this.dailyDeliveryRewards();
  if(this.page==='run'&&this.run){const k=this.run.tick(dt,this.world.trafficTime);this.sounds.update(this.run,dt);this.world.update(this.run,dt);this.updateControls(dt,this.run);this.refreshHUD(dt);if(this.run.pickedThisFrame.some(p=>this.run!.pickupChainFor(p)===5))this.platform.vibrate('light');for(const pickup of this.run.pickedThisFrame)this.pickupFeedback(pickup);this.updateXPFeedback(dt);this.updatePilotFeedback(dt,this.run);if(k==='police')this.policeNotice();else if(k==='road')this.gateChoice();else if(k==='event')this.event();else if(k==='pickup')this.pairPickup();else if(k==='handoff')this.pairHandoff();else if(k==='complete'||k==='failed')this.finish(k==='complete')}
  else if(this.page==='event'&&this.mini&&this.pointer){
   const v=this.mini,result=v.step(Math.min(.1,dt));
   this.pointer.setPosition(-265+530*v.value,H/2-897,0);
   if(this.progressText)this.progressText.string=v.kind==='timing'?'绿色区域内安全确认':'稳定时间 '+v.stable.toFixed(1)+' / 3 秒';
   if(result!==null)this.resolve(result);
  }
  if(this.run?.pilot&&(this.page==='event'||this.page==='reveal'))this.run.eventSeconds+=Math.max(0,Math.min(.1,dt));
  const punch=this.plotPunch;if(punch?.node.isValid){punch.age+=Math.min(.1,dt);const t=Math.min(1,punch.age/.48),scale=1-.16*Math.exp(-6*t)+.11*Math.sin(t*Math.PI*2)*Math.exp(-3*t);punch.node.setScale(t===1?1:scale,t===1?1:scale,1);punch.node.setPosition(punch.x+(punch.bad?9*Math.sin(t*30)*(1-t):0),punch.y,0);if(t>=1)this.plotPunch=undefined}
  this.world.animate(dt,this.run);
 }
}
