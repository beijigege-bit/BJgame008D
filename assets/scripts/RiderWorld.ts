import {Camera,Color,DirectionalLight,Layers,Material,Mesh,MeshRenderer,Node,primitives,utils,Vec3} from 'cc';
import type {RideRun} from './RideRun';
export class RiderWorld{
 root:Node;camera:Camera;public rider:Node;private road:Node[]=[];private props:Node[]=[];private wheels:Node[]=[];private obstacles:Map<any,Node>=new Map();private materials=new Map<string,Material>();private meshes=new Map<string,Mesh>();private gear=-1;private stopPad?:Node;
 constructor(parent:Node){
  this.root=new Node('ClayCity3D');parent.addChild(this.root);
  const cam=this.part('ChaseCamera',this.root,0,7.2,10.2);this.camera=cam.addComponent(Camera);this.camera.priority=0;this.camera.visibility=Layers.Enum.DEFAULT;this.camera.clearColor=new Color(201,226,229,255);this.camera.clearFlags=Camera.ClearFlag.SOLID_COLOR;this.camera.fov=58;this.camera.near=.1;this.camera.far=100;
  const light=this.part('WarmSun',this.root,-10,18,10);light.setRotationFromEuler(-48,-40,0);const sun=light.addComponent(DirectionalLight);sun.color=new Color(255,242,216);sun.illuminance=65000;
  for(let j=0;j<9;j++){let n=this.part('StreetTile'+j,this.root,0,0,10-j*10);this.road.push(n);
   this.shape(n,'Road','box',0,-.18,0,7.7,.3,10,'#687c81');
   for(let k of [-1,1]){this.shape(n,'Pavement','box',k*5,-.03,0,2.3,.35,10,'#d8c7aa');this.shape(n,'Kerb','box',k*3.85,.02,0,.15,.19,10,'#f3e6ce');
    for(let i=0;i<2;i++){const x=k*(6.7+(i%2)*.45),z=2.2-i*4.6,h=2.5+(j+i*2)%4*.65;const b=this.part('Shop',n,x,0,z);
     const palette=['#f0c7a0','#b6d6c8','#e9d9b6','#d6c5e4'];this.shape(b,'Body','box',0,h*.5,0,2.7,h,3.3,palette[(j+i+(k===1?2:0))%4]);this.shape(b,'Roof','box',0,h+.12,0,2.9,.22,3.5,'#f4e6d1');
     this.shape(b,'Shopfront','box',-k*1.38,.75,0,.11,1.25,2.4,'#386c72');this.shape(b,'Awning','box',-k*1.57,1.5,0,.5,.15,2.55,'#e8a35f');
     for(let level=1.9;level<h-.2;level+=.85)for(let w of [-.73,.73])this.shape(b,'Window','box',-k*1.36,level,w,.07,.4,.48,'#92c7c9');
    }
    if(j%2===0){const tree=this.part('StreetTree',n,k*4.9,0,-3.55);this.shape(tree,'Trunk','cylinder',0,.65,0,.14,1.3,.14,'#ba9273');this.shape(tree,'Crown','sphere',0,1.55,0,1.35,1.8,1.35,'#83ae84');}
   }
   for(let x of [-1.25,1.25])for(let z of [-3,1])this.shape(n,'LaneMark','box',x,.005,z,.07,.025,1.55,'#f9edcf');
  }
  this.rider=this.part('Rider',this.root,0,0,0);this.setGear(0);this.showLobby(0);
 }
 private part(name:string,p:Node,x:number,y:number,z:number){const n=new Node(name);n.layer=Layers.Enum.DEFAULT;p.addChild(n);n.setPosition(x,y,z);return n}
 private mat(hex:string){let m=this.materials.get(hex);if(!m){m=new Material();m.initialize({effectName:'builtin-standard'});m.setProperty('mainColor',new Color().fromHEX(hex));m.setProperty('roughness',.86);m.setProperty('metallic',0);this.materials.set(hex,m)}return m}
 private shape(p:Node,name:string,kind:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,hex:string){
  let mesh=this.meshes.get(kind);if(!mesh){const data=kind==='sphere'?primitives.sphere(.5,{segments:10}):kind==='cylinder'?primitives.cylinder(.5,.5,1,{radialSegments:12}):kind==='cone'?primitives.cone(.5,1,{radialSegments:10}):primitives.box();mesh=utils.createMesh(data);this.meshes.set(kind,mesh)}
  const n=this.part(name,p,x,y,z);n.setScale(sx,sy,sz);const mr=n.addComponent(MeshRenderer);mr.mesh=mesh;mr.setMaterial(this.mat(hex),0);return n
 }
 setGear(level:number){if(level===this.gear)return;this.gear=level;this.rider.destroyAllChildren();this.wheels=[];const palette=['#d4d9d8','#f5a53b','#78c7ae','#f0ede2'],c=palette[level];
  for(let z of [-.75,.75]){const wheel=this.shape(this.rider,'Wheel','cylinder',0,.37,z,.75,.18,.75,'#34464a');wheel.setRotationFromEuler(0,0,90);this.wheels.push(wheel);const hub=this.shape(this.rider,'Hub','cylinder',0,.37,z,.39,.2,.39,'#c4d2d1');hub.setRotationFromEuler(0,0,90)}
  this.shape(this.rider,'Frame','box',0,.64,0,.22,.18,1.45,c);
  this.shape(this.rider,'Chassis',level?'sphere':'box',0,.7,.2,level ? .72 : .22,.38,1.04,c);
  for(let z of [-.65,.62])this.shape(this.rider,'Fork','box',0,.69,z,.13,.9,.14,'#9ab1b4');
  this.shape(this.rider,'Seat','sphere',0,1.05,.22,.65,.18,.55,'#34464a');
  this.shape(this.rider,'Body','sphere',0,1.53,.14,.78,.98,.61,'#f6bf3f');
  for(let side of [-1,1]){
   this.shape(this.rider,'Leg','sphere',side*.24,.83,.18,.26,.66,.3,'#43647b');
   const arm=this.shape(this.rider,'Arm','sphere',side*.34,1.47,-.18,.25,.64,.27,'#f3b840');arm.setRotationFromEuler(35,0,side*12);
   this.shape(this.rider,'Hand','sphere',side*.4,1.24,-.53,.22,.2,.22,'#e8b790');
  }
  this.shape(this.rider,'Neck','sphere',0,1.99,.05,.31,.25,.30,'#e8b790');
  this.shape(this.rider,'Head','sphere',0,2.25,.03,.72,.74,.68,'#efc7a3');
  this.shape(this.rider,'Helmet','sphere',0,2.48,.06,.83,.51,.79,level===3?'#eee7da':'#f6cf46');
  this.shape(this.rider,'Visor','box',0,2.39,-.35,.68,.12,.17,'#d4a139');
  this.shape(this.rider,'Handle','cylinder',0,1.25,-.62,.10,.83,.10,'#526869').setRotationFromEuler(0,0,90);
  this.shape(this.rider,'DeliveryBag',level?'box':'sphere',0,1.22,.75,level ? .95 : .55,level ? .8 : .55,.64,level===2?'#83cdb6':'#f4d264');
  if(level>0){this.shape(this.rider,'BagBand','box',0,1.25,1.079,.87,.14,.03,'#fef4dd');this.shape(this.rider,'Headlamp','sphere',0,.96,-.84,.35,.31,.16,'#fff5d2')}
 }
 clearObstacles(){this.stopPad?.destroy();this.stopPad=undefined;for(const n of this.obstacles.values())n.destroy();this.obstacles.clear()}
 showLobby(level:number){this.clearObstacles();this.setGear(level);this.rider.setPosition(0,0,0);this.rider.setRotationFromEuler(0,-38,0);this.camera.node.setPosition(5.3,4.4,7.4);this.camera.node.lookAt(new Vec3(0,1.5,-1.3))}
 start(run:RideRun){this.clearObstacles();this.setGear(this.gear);this.rider.setRotationFromEuler(0,0,0);
  for(const o of run.obstacles){let n=this.part(o.type,this.root,(o.lane-1)*2.25,.06,-o.at/3);this.obstacles.set(o,n);
   if(o.type==='cone'){this.shape(n,'Base','box',0,.04,0,.65,.08,.65,'#ffe2bd');this.shape(n,'Cone','cone',0,.45,0,.5,.84,.5,'#e98243');}
   else if(o.type==='water')this.shape(n,'Puddle','sphere',0,.04,0,1.3,.035,1.2,'#8cbbd3');
   else if(o.type==='bump'){this.shape(n,'Bump','box',0,.08,0,1.65,.16,.55,'#e8b24d');for(let i=-1;i<=1;i++)this.shape(n,'Stripe','box',i*.45,.17,0,.18,.025,.52,'#795e3c')}
   else if(o.type==='goose'){this.shape(n,'Goose','sphere',0,.28,0,.76,.5,.92,'#fff5db');this.shape(n,'Neck','sphere',0,.62,-.25,.23,.65,.23,'#fff5db');this.shape(n,'Beak','sphere',0,.88,-.38,.24,.11,.38,'#f5a64b')}
   else this.shape(n,'Parcel','box',0,.32,0,.75,.64,.65,'#c69e76');
  }
  this.stopPad=this.part('DesignatedParking',this.root,(run.stopLane-1)*2.25,.025,-run.order.distance/3);this.shape(this.stopPad,'Parking','box',0,0,0,1.95,.035,3.1,'#70bc88');this.shape(this.stopPad,'ParkingStripe','box',0,.03,1.28,1.95,.02,.1,'#f8edcf');this.update(run)
 }
 update(run:RideRun){const pos=run.distance/3;for(let i=0;i<this.road.length;i++)this.road[i].setPosition(0,0,10-i*10+((pos%10)+10)%10);
  this.rider.setPosition(run.x,0,0);this.rider.setRotationFromEuler(0,0,(run.x-(run.lane-1)*2.25)*-10);this.camera.node.setPosition(run.x*.35+.4,6.7,9.2);this.camera.node.lookAt(new Vec3(run.x*.25,.9,-9));
  if(this.stopPad){this.stopPad.setPosition((run.stopLane-1)*2.25,.025,(run.distance-run.order.distance)/3);this.stopPad.active=run.order.distance-run.distance<70}
  for(const [o,n] of this.obstacles){const z=(run.distance-o.at)/3;n.active=!o.hit&&z>-60;n.setPosition((o.lane-1)*2.25,.04,z)}
 }
 destroy(){this.root.destroy();for(const m of this.materials.values())m.destroy();for(const m of this.meshes.values())m.destroy()}
}
