import {Camera,Color,EffectAsset,Layers,Material,Mesh,MeshRenderer,Node,RenderTexture,utils,screen,Vec3} from 'cc';
import type {RideRun,Obstacle} from './RideRun';
import {ClayMesh} from './ClayMesh';
import * as courier from './Courier';
import {block,obstacle,parking,LANE,BLOCK,BLOCKS,route} from './Street';

type Leg={side:number, thigh:Node, shin:Node, boot:Node, crank?:Node};
const DEG=180/Math.PI;
const laneX=(lane:number)=>(lane-1)*LANE;

export class RiderWorld {
    root:Node;
    camera:Camera;
    rider:Node;
    private head:Node;
    private torso:Node;
    private shadow:Node;
    private road:Node[]=[];
    private distant:Node[]=[];
    private wheels:Node[]=[];
    private legs:Leg[]=[];
    private obstacles=new Map<Obstacle,Node>();
    private materials:Material[]=[];
    private meshes=new Map<string,Mesh>();
    private gear=-1;
    private stopPad?:Node;
    private focus=new Vec3();
    private showcase?:Node;
    private preview?:RenderTexture;

    constructor(parent:Node,clay:EffectAsset|null) {
        this.root=this.part('ClayCity3D',parent);
        this.camera=this.part('ChaseCamera',this.root).addComponent(Camera);
        this.camera.priority=0;
        this.camera.visibility=Layers.Enum.DEFAULT;
        this.camera.clearColor=new Color(185,221,233,255);
        this.camera.clearFlags=Camera.ClearFlag.SOLID_COLOR;
        this.camera.near=.15;
        this.camera.far=100;

        for(let technique=0;technique<2;technique++){
            const mat=new Material();
            mat.initialize(clay?{effectAsset:clay,technique}:
                {effectName:'builtin-unlit',technique,defines:{USE_VERTEX_COLOR:true}});
            this.materials.push(mat);
        }
        const sky=new ClayMesh();
        sky.gloss=-1;
        sky.box(0xb9ddea,0,18,-65,200,81,1);
        this.model(this.root,'Sky',()=>sky);
        for(let i=0;i<BLOCKS;i++){
            const tile=this.part('StreetTile'+i,this.root);
            this.road.push(tile);
            const {m,shade}=block(i);
            this.model(tile,'Block'+i,()=>m);
            this.model(tile,'StreetShade'+i,()=>shade,true);
            this.distant.push(this.model(this.root,'Distant'+i,()=>block(i,true).m));
        }
        const decal=new ClayMesh();
        decal.shadow(.62,.023,-.16,2.28,2.86,.28,-.39);
        decal.shadow(1.29,.022,-.31,1.51,1.41,.24);
        decal.shadow(.55,.021,.56,1.92,1.26,.31,-.29);
        decal.shadow(.055,.024,0,.844,2.665,.48);
        for(const z of [-.88,.86]) decal.shadow(0,.025,z,.362,.719,.64);
        this.shadow=this.model(this.root,'Contact',()=>decal,true);
        this.rider=this.part('Rider',this.root);
        this.showLobby(0);
    }

    private part(name:string,parent:Node){
        const n=new Node(name);
        n.layer=Layers.Enum.DEFAULT;
        parent.addChild(n);
        return n;
    }

    private cache(key:string,m:ClayMesh){
        this.meshes.set(key,utils.createMesh(m,undefined,{calculateBounds:true}));
    }

    private model(parent:Node,key:string,make?:()=>ClayMesh,transparent=false) {
        if(!this.meshes.has(key) && make) this.cache(key,make());
        const node=this.part(key,parent);
        const renderer=node.addComponent(MeshRenderer);
        renderer.mesh=this.meshes.get(key)!;
        renderer.setMaterial(this.materials[transparent?1:0],0);
        return node;
    }

    setGear(level:number){
        if(level===this.gear) return;
        this.gear=level;
        this.rider.destroyAllChildren();
        this.legs=[];
        this.wheels=[];
        const bike=level===0;
        this.model(this.rider,'Vehicle'+level,()=>courier.chassis(level));
        if(level===1) this.model(this.rider,'Glass',courier.glass,true);
        this.torso=this.model(this.rider,'Hoodie',courier.jacket);
        this.head=this.model(this.torso,level===3?'Panda':'Kitten',()=>courier.helmet(level===3));
        for(const side of [-1,1]){
            const wheel=this.model(this.rider,bike?'BicycleWheel':'MotorWheel',()=>courier.wheel(bike));
            wheel.setPosition(0,bike?.43:.33,side*(bike?.81:.913));
            this.wheels.push(wheel);
            const thigh=this.model(this.rider,'Denim',()=>courier.leg(true));
            const shin=this.model(this.rider,'Cuff',()=>courier.leg(false));
            const boot=this.model(this.rider,bike?'Pedal':'Shoe',()=>courier.sneaker(bike));
            let crank:Node|undefined;
            if(bike){
                crank=this.model(this.rider,'Crank',()=>{
                    const m=new ClayMesh();
                    m.tube(0x696164,[[0,0,0],[0,-.157,0]],.027);
                    return m;
                });
                crank.setPosition(side*.167,.46,-.06);
            }
            this.legs.push({side,thigh,shin,boot,crank});
        }
    }

    // Two-link inverse kinematics keep the knees bent forward and shoes on the pedals.
    private pose(travel:number,lean:number){
        const bike=this.gear===0;
        const spin=travel/(bike?.43:.33);
        for(const w of this.wheels) w.setRotationFromEuler(-spin*DEG,0,0);
        const bob=Math.sin(travel*3.7);
        this.torso.setPosition(0,.012*bob,0);
        this.head.setRotationFromEuler(.64*bob,-lean*.46,0);
        for(const {side,thigh,shin,boot,crank} of this.legs){
            const a=side*(bike?.229:.312), angle=.85-travel/1.04+(side<0?Math.PI:0);
            const y=bike?.592-.157*Math.cos(angle):.558;
            const z=bike?-.012-.157*Math.sin(angle):-.261;
            const hipY=1.158,hipZ=.086;
            const tilt=Math.atan2(hipZ-z,hipY-y);
            const knee=Math.acos(Math.min(1,Math.hypot(hipY-y,hipZ-z)/.85));
            thigh.setPosition(a,hipY,hipZ);
            thigh.setRotationFromEuler((tilt+knee)*DEG,0,0);
            shin.setPosition(a,hipY-.425*Math.cos(tilt+knee),hipZ-.425*Math.sin(tilt+knee));
            shin.setRotationFromEuler((tilt-knee)*DEG,0,0);
            boot.setPosition(a,y,z);
            crank?.setRotationFromEuler(angle*DEG,0,0);
        }
    }

    private clearObstacles(){
        this.stopPad?.destroy();
        this.stopPad=undefined;
        for(const n of this.obstacles.values()) n.destroy();
        this.obstacles.clear();
    }

    private scroll(pos:number){
        // Each block wraps independently behind the camera, never swapping a visible building.
        const span=this.road.length*BLOCK;
        for(let i=0;i<this.road.length;i++){
            const forward=span-1.5*BLOCK;
            const z=(pos+span+forward-i*BLOCK)%span-forward;
            const far=z < -26;
            this.road[i].active=!far && z<14;
            this.distant[i].active=far;
            (far?this.distant[i]:this.road[i]).setPosition(0,0,z);
        }
    }

    frame(running:boolean){
        const size=screen.windowSize;
        const fit=Math.max(1,size.height/size.width*740/1334);
        this.camera.fov=2*Math.atan((running?.544:.487)*fit)*DEG;
    }

    // A separate camera renders the actual unlocked or previewed vehicle into the equipment card.
    inspect(level:number) {
        this.hidePreview();
        const group=this.showcase=this.part('VehicleStudio',this.root);
        const layer=1<<10;
        const camera=this.part('StudioCamera',group).addComponent(Camera);
        camera.visibility=layer;
        camera.priority=1;
        camera.clearFlags=Camera.ClearFlag.SOLID_COLOR;
        camera.clearColor=new Color(0,0,0,0);
        camera.fov=32;
        camera.near=.1;
        camera.far=18;
        camera.node.setPosition(-3.79,2.05,-2.79);
        camera.node.lookAt(new Vec3(0,.663,0));
        const set=this.part('Turntable',group);
        this.model(set,'Vehicle'+level,()=>courier.chassis(level));
        if(level===1) this.model(set,'Glass',courier.glass,true);
        for(const side of [-1,1]){
            const bike=level===0;
            const wheel=this.model(set,bike?'BicycleWheel':'MotorWheel',()=>courier.wheel(bike));
            wheel.setPosition(0,bike?.43:.33,side*(bike?.81:.913));
        }
        this.model(set,'Plinth',()=>{
            const m=new ClayMesh();
            m.lathe(0xffeccb,[[-.16,0,0],[-.156,1.55,1.55],[-.115,1.64,1.64],[-.045,1.64,1.64],[0,1.56,1.56],[0,0,0]],56);
            return m;
        });
        this.model(set,'StudioShade',()=>{
            const m=new ClayMesh();
            m.shadow(0,.016,0,1.26,2.86,.41);
            for(const z of [-.84,.84]) m.shadow(0,.014,z,.47,.736,.55);
            return m;
        },true);
        for(const child of set.children) child.layer=layer;
        if(!this.preview){
            this.preview=new RenderTexture();
            this.preview.reset({width:832,height:480});
        }
        camera.targetTexture=this.preview;
        return this.preview;
    }

    hidePreview(){
        if(this.showcase){
            this.showcase.active=false;
            this.showcase.destroy();
            this.showcase=undefined;
        }
    }

    showLobby(level:number){
        this.hidePreview();
        this.clearObstacles();
        this.setGear(level);
        this.scroll(0);
        this.pose(0,0);
        this.rider.setPosition(0,0,0);
        this.rider.setRotationFromEuler(0,121,0);
        this.head.setRotationFromEuler(0,31,0);
        this.shadow.setPosition(0,0,0);
        this.shadow.setRotationFromEuler(0,121,0);
        // Frame the portrait between the top bar and the three main controls.
        this.frame(false);
        this.camera.node.setPosition(-1.92,3.96,7.37);
        this.camera.node.lookAt(new Vec3(0,1.303,0));
    }

    start(run:RideRun){
        this.clearObstacles();
        for(const o of run.obstacles){
            const n=this.part(o.type,this.root);
            this.obstacles.set(o,n);
            if(!this.meshes.has(o.type)){
                const {m,shade}=obstacle(o.type);
                this.cache(o.type,m);
                if(shade.indices.length) this.cache(o.type+'Shade',shade);
            }
            this.model(n,o.type);
            if(this.meshes.has(o.type+'Shade')) this.model(n,o.type+'Shade',undefined,true);
        }
        this.stopPad=this.model(this.root,'DesignatedParking',parking);
        this.frame(true);
        this.update(run);
    }

    private onLane(node:Node,lane:number,at:number,pos:number){
        const path=route(at), x=laneX(lane);
        node.setPosition(path.x+x*path.cos,0,pos-at-x*path.sin);
        node.setRotationFromEuler(0,path.yaw*DEG,0);
    }

    update(run:RideRun){
        const pos=run.distance/3, x=run.x*LANE/2.25;
        this.scroll(pos);
        const lean=Math.max(-11,Math.min(11,(x-laneX(run.lane))*10));
        const path=route(pos);
        const heading=path.yaw*DEG+lean*1.7;
        const px=path.x+x*path.cos,pz=-x*path.sin;
        this.rider.setPosition(px,0,pz);
        this.rider.setRotationFromEuler(0,heading,lean);
        this.shadow.setPosition(px,0,pz);
        this.shadow.setRotationFromEuler(0,heading,0);
        this.pose(pos,lean);
        // Keep the chase camera behind the active lane. Side framing is confined to the lobby.
        const offset=x*.76, aim=x*.76;
        this.camera.node.setPosition(path.x+offset*path.cos+9.36*path.sin,5.33,9.36*path.cos-offset*path.sin);
        this.focus.set(path.x+aim*path.cos,2.36,-aim*path.sin);
        this.camera.node.lookAt(this.focus);
        if(this.stopPad){
            this.onLane(this.stopPad,run.stopLane,run.order.distance/3,pos);
            this.stopPad.active=run.order.distance-run.distance<90;
        }
        for(const [o,n] of this.obstacles){
            const z=(run.distance-o.at)/3;
            n.active=!o.hit && z>-46;
            if(n.active) this.onLane(n,o.lane,o.at/3,pos);
        }
    }

    destroy(){
        this.root.destroy();
        this.preview?.destroy();
        for(const m of this.materials) m.destroy();
        for(const m of this.meshes.values()) m.destroy();
    }
}
