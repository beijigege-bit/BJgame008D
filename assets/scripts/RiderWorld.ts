import {Camera,Color,EffectAsset,isValid,Layers,Material,Mesh,MeshRenderer,Node,RenderTexture,utils,screen,Vec3} from 'cc';
import type {RideRun,Obstacle,ExperiencePickup,PilotGate} from './RideRun';
import {FEEL,damp} from './RideFeel';
import {ClayMesh} from './ClayMesh';
import * as courier from './Courier';
import type {ThemeId} from './RiderThemes.ts';
import {block,obstacle,parking,worldLaneX,travelWorldX,ridingLean,trafficFixture,trafficSignalLamp,trafficDoorLeaf,LANE,BLOCK,BLOCKS,route,trafficBody,trafficWheel,experienceStar,experienceShadow,pilotMarker,weatherWetTile,weatherLampTile,weatherLightPools,weatherHeadlamps,weatherRainGroup,weatherWindowTile,weatherBusLights} from './Street';
import {CITY_ACTORS,actorPose} from './CityMotion';
import type {StreetActor} from './CityMotion';
import * as life from './CityActors';
import type {RoadTrip,Leg as RoadLeg,District,Hazard} from './RoadTrip';
import {post,barrier,districtTile} from './RoadDistrict';
import {makeModel,motion} from './RoadModels';
import type {ModelId} from './RoadModels';
import {buildEventStage} from './EventStage';
import type {EventActor} from './EventStage';
import {climateFor,climatePalette,lobbyClimate,themeAt} from './RiderClimate';
import type {Climate,SceneTheme} from './RiderClimate';

type Leg={side:number, thigh:Node, shin:Node, boot:Node, crank?:Node};
type Mobile={spec:StreetActor,node:Node,body:Node,wheels:Node[],limbs:Node[],tail?:Node,rotor?:Node};
type EventMotion={spec:EventActor,node:Node};
const DEG=180/Math.PI;
// One fixed visual scale keeps the rider, scenery, obstacles and stop pad together.
// Order time, collision windows and the 25 km/h speed cap stay in RideRun.
const STREET_UNITS_PER_METRE = 0.72;
const VISIBLE_AHEAD = 48;
const STUDIO_LAYER=1<<10;
const laneX=worldLaneX;
// A tiny shared luminous-looking clay accent: no per-particle textures, lights or meshes.
function xpRing(hex:number){const m=new ClayMesh(),p:[number,number,number][]=[];m.gloss=.68;
    for(let i=0;i<=28;i++){const a=2*Math.PI*i/28;p.push([.54*Math.cos(a),0,.54*Math.sin(a)])}
    m.tube(hex,p,.024,6);return m}
function xpSpark(hex:number){const m=new ClayMesh();m.gloss=.7;
    m.ball(hex,0,0,0,.14,.40,.12,8);m.ball(hex,0,0,0,.33,.115,.11,8);return m}

export class RiderWorld {
    root:Node;
    camera:Camera;
    rider:Node;
    private head:Node;
    private torso:Node;
    private shadow:Node;
    private road:Node[]=[];
    private distant:Node[]=[];
    private climate:Climate=lobbyClimate;
    private climateDistance=Infinity;
    private climateSignature='';
    private sceneryTiles=new Map<string,{near:Node,far:Node}>();
    private wetTiles:Node[]=[];
    private lampTiles:{bulb:Node,pool:Node}[]=[];
    private windowTiles=new Map<string,Node>();
    private rainNodes:Node[]=[];
    private headlamps:Node[]=[];
    get environment(){return this.climate}
    get environmentTheme(){return themeAt(this.climate,this.playerAt,this.climateDistance)}
    private wheels:Node[]=[];
    private legs:Leg[]=[];
    private obstacles=new Map<Obstacle,Node>();
    private materials:Material[]=[];
    private meshes=new Map<string,Mesh>();
    private gear=-1;
    private equipmentTheme:ThemeId='classic';
    private stopPad?:Node;
    private focus=new Vec3();
    private showcase?:Node;
    private studioCamera?:Camera;
    private preview?:RenderTexture;
    private city:Mobile[]=[];
    private elapsed=0;
    get trafficTime(){return this.elapsed}
    private playerAt=0;
    private portraitFit=1;
    private rush=0;
    private worldScale=STREET_UNITS_PER_METRE;
    private impactPulse=0;
    private impactStrength=1;private cameraLane=0;private drivePose=0;private feelVisual=false;
    private impactVisual?:{obstacle:Obstacle;age:number};
    private pilotMarkers:{gate:PilotGate,node:Node,lane:number,at:number}[]=[];
    private riding=false;
    private cargo?:Node;
    private soup?:Node;
    private duck?:Node;
    private eventMotion:EventMotion[]=[];
    private eventMeshes:string[]=[];
    private showroomTurntable?:Node;
    private showroomDuck?:Node;
    private eventClock=0;
    private lastLean=0;
    private obstacleVisual=new Map<Obstacle,Node>();
    private experienceNodes=new Map<ExperiencePickup,{node:Node,star:Node,ring:Node,glints:Node[]}>();
    private experienceBursts:{pickup:ExperiencePickup,node:Node,stars:Node[],ring:Node,flash:Node,front:Node,age:number,chain:number}[]=[];

    constructor(parent:Node,clay:EffectAsset|null) {
        this.root=this.part('ClayCity3D',parent,Layers.Enum.DEFAULT);
        this.camera=this.part('ChaseCamera',this.root).addComponent(Camera);
        this.camera.priority=1; // Offscreen studio first, street second, UI last.
        this.camera.visibility=Layers.Enum.DEFAULT;
        this.camera.clearColor=new Color(185,221,233,255);
        this.camera.clearFlags=Camera.ClearFlag.SOLID_COLOR;
        this.camera.near=.15;
        this.camera.far=100;

        for(let slot=0;slot<4;slot++){
            const technique=slot%2, mat=new Material();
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
        this.buildCity();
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

    private part(name:string,parent:Node,layer=parent.layer){
        const n=new Node(name);
        n.layer=layer;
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
        renderer.setMaterial(this.materials[(parent.layer===STUDIO_LAYER?2:0)+(transparent?1:0)],0);
        return node;
    }

    /** World lighting does not tint the offscreen vehicle/event studio. */
    private setClimate(plan:Climate,length=Infinity){
        this.climate=plan;this.climateDistance=length;
        const sig=[plan.weather,plan.period,...plan.themes].join('|');
        if(sig===this.climateSignature)return;
        this.climateSignature=sig;
        const p=climatePalette(plan),rgba=(v:number[],a=255)=>new Color(v[0],v[1],v[2],a);
        this.camera.clearColor=rgba(p.sky);
        for(let i=0;i<2;i++){
            this.materials[i].setProperty('climateTint',rgba(p.tint));
            this.materials[i].setProperty('climateSky',rgba(p.sky));
            this.materials[i].setProperty('climateHaze',rgba(p.haze,Math.round(p.fog*255)));
        }
        // Keep at most the two zones required by this assignment, plus the
        // original lobby/market tiles. Release unused meshes before next order.
        for(const [key,tile] of this.sceneryTiles)if(!plan.themes.includes(key.split(':')[1] as SceneTheme)){
            tile.near.active=tile.far.active=false;tile.near.destroy();tile.far.destroy();
            this.sceneryTiles.delete(key);
            for(const [name,mesh] of this.meshes)if(name===key||name.startsWith(key+':')){mesh.destroy();this.meshes.delete(name)}
        }
        for(const [key,n] of this.windowTiles)if(!plan.themes.includes(key.split(':')[1] as SceneTheme)){
            n.active=false;n.destroy();this.windowTiles.delete(key);this.meshes.get(key)?.destroy();this.meshes.delete(key);
        }
        for(const n of this.windowTiles.values())n.active=false;
        for(const n of this.headlamps)n.active=p.night;
        for(const n of this.rainNodes)n.destroy();
        this.rainNodes=[];
        for(const [k,mesh] of this.meshes)if(k.startsWith('WeatherRain:')){mesh.destroy();this.meshes.delete(k)}
        if(p.wet){
            for(let i=0;i<3;i++){
                const key='WeatherRain:'+i;
                const node=this.model(this.root,key,()=>weatherRainGroup(101+i*37,plan.weather==='storm'),true);
                this.rainNodes.push(node);
            }
        }
        // Lazy-build shared road decals only when the climate needs them.
        if(p.wet&&!this.wetTiles.length)for(let i=0;i<BLOCKS;i++)this.wetTiles.push(this.model(this.root,'WetRoad:'+i,()=>weatherWetTile(i)));
        if(p.night&&!this.lampTiles.length)for(let i=0;i<BLOCKS;i++){
            this.lampTiles.push({bulb:this.model(this.root,'NightLamp:'+i,()=>weatherLampTile(i)),pool:this.model(this.root,'NightPool:'+i,()=>weatherLightPools(i),true)});
        }
        for(const n of this.wetTiles)n.active=false;
        for(const n of this.lampTiles)n.bulb.active=n.pool.active=false;
    }
    private sceneTile(theme:SceneTheme,i:number){
        const key='Scenery:'+theme+':'+i;
        let tile=this.sceneryTiles.get(key);
        if(!tile){
            const near=this.part(key,this.root),{m,shade}=block(i,false,false,theme);
            this.model(near,key,()=>m);this.model(near,key+':Shade',()=>shade,true);
            const far=this.model(this.root,key+':Far',()=>block(i,true,false,theme).m);
            tile={near,far};this.sceneryTiles.set(key,tile);
        }
        return tile;
    }
    private warmWindows(theme:SceneTheme,i:number){
        const key='WarmWindows:'+theme+':'+i;
        let n=this.windowTiles.get(key);
        if(!n){n=this.model(this.root,key,()=>weatherWindowTile(i,theme));this.windowTiles.set(key,n)}
        return n;
    }
    private animateRain(){
        const cam=this.camera.node.position,storm=this.climate.weather==='storm';
        for(let i=0;i<this.rainNodes.length;i++){
            const phase=(this.elapsed*(storm?11:7)+i*3.23)%9;
            this.rainNodes[i].setPosition(cam.x+phase*(storm?.19:.09)-.5,6-phase,cam.z-12-i*7);
        }
    }

    setGear(level:number,theme:ThemeId='classic'){
        if(level===this.gear&&theme===this.equipmentTheme) return;
        this.gear=level;this.equipmentTheme=theme;
        const themed=theme!=='classic',suffix=themed?':'+theme:'';
        this.rider.destroyAllChildren();
        this.legs=[];
        this.wheels=[];
        const bike=level===0;
        this.cargo=undefined;this.soup=undefined;this.duck=undefined;
        this.model(this.rider,'VehicleBase'+level+suffix,()=>courier.chassis(level,false,theme));
        if(bike){
            this.cargo=this.model(this.rider,'SwingBag'+suffix,()=>{const m=courier.cargo(0,theme);for(let i=0;i<m.positions.length;i+=3){m.positions[i+1]-=1;m.positions[i+2]-=.84}return m});
            this.cargo.setPosition(0,1,.84);
        }else{
            this.model(this.rider,'Cargo'+level+suffix,()=>courier.cargo(level,theme));
            if(level===1&&!themed){
                this.soup=this.model(this.rider,'MovingSoup',courier.soup);this.soup.setPosition(0,1.32,.925);
                this.model(this.rider,'Glass',courier.glass,true);
            }
        }
        if(level===3&&!themed){
            const mount=this.model(this.rider,'DuckMount',courier.propellerMount);
            mount.setPosition(.285,1.586,-.59);
            this.duck=this.model(mount,'DuckPropeller',courier.propeller);
            this.duck.setPosition(0,.106,-.23);
        }
        this.torso=this.model(this.rider,'Hoodie'+suffix,()=>courier.jacket(theme));
        this.head=this.model(this.torso,(level===3?'Panda':'Kitten')+suffix,()=>courier.helmet(level===3,theme));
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

    trip?:RoadTrip;
    private localTiles=new Map<string,{near:Node,far:Node}>();
    private guests:{kind:ModelId,root:Node,parts:{name:string,node:Node,y:number}[],leg?:RoadLeg,offset:number,side:number,prop?:boolean,hazard?:Hazard}[]=[];
    private policeAhead?:Node;
    private trafficNodes:{scene:import('./RoadTrip').TrafficScene;root:Node;red?:Node;green?:Node;actor?:Node;door?:Node}[]=[];
    private gateNodes:{leg:RoadLeg,root:Node,arms:Node[],extra?:Node}[]=[];

    private addGuest(kind:ModelId,leg?:RoadLeg,offset=0,side=1,prop=false,hazard?:Hazard){
        const root=this.part('Road:'+kind,this.root);
        const parts=makeModel(kind).map(p=>{
            const node=this.model(root,'Road:'+kind+':'+p.name,()=>p.m,p.shade);
            node.setPosition(...p.p);
            return {name:p.name,node,y:p.p[1]};
        });
        if(kind==='bus'||kind==='school'){const lamps=this.model(root,'NightBusLights:'+kind,()=>weatherBusLights(kind==='school'));lamps.active=this.climate.period==='night'||this.climate.period==='dusk'}
        root.active=false;this.guests.push({kind,root,parts,leg,offset,side,prop,hazard});
        return root;
    }
    private clearTrip(){
        this.trip=undefined;
        for(const pair of this.localTiles.values()){
            pair.near.active=pair.far.active=false;pair.near.destroy();pair.far.destroy();
        }
        this.localTiles.clear();
        for(const list of [this.guests,this.gateNodes,this.trafficNodes])for(const a of list){a.root.active=false;a.root.destroy()}
        this.guests=[];this.gateNodes=[];this.trafficNodes=[];
        if(this.policeAhead){this.policeAhead.active=false;this.policeAhead.destroy();this.policeAhead=undefined}
        for(const [key,mesh] of this.meshes)if(key.startsWith('District:')||key.startsWith('Merge:')||key.startsWith('TrafficFixture:')){
            mesh.destroy();this.meshes.delete(key);
        }
    }
    private beginTrip(run:RideRun){
        this.clearTrip();
        this.trip=run.enableRoadTrip();
        // The timed enforcement officer is independent of the harmless
        // scenic checkpoint; visual appears only on actual prolonged occupation.
        this.policeAhead=this.part('PoliceAhead',this.root);
        this.model(this.policeAhead,'TrafficFixture:police-ahead',()=>trafficFixture('checkpoint'));
        const officer=this.part('TimedPoliceOfficer',this.policeAhead);
        for(const p of makeModel('officer'))this.model(officer,'TrafficFixture:police-ahead:'+p.name,()=>p.m,p.shade).setPosition(...p.p);
        officer.setPosition(3.1,0,.5);officer.setRotationFromEuler(0,-70,0);
        this.policeAhead.active=false;
        // Replace two motor vehicles; keep their exact slots and speeds.
        this.addGuest('bus',undefined,1);
        this.addGuest('school',undefined,4);
        for(const leg of this.trip.legs){
            if(leg.area!=='country'){
                const root=this.part('Gate',this.root);
                this.model(root,'Road:post:'+leg.area,()=>post(leg.area==='campus'));
                const arms=[-1,1].map(s=>{
                    const arm=this.model(root,'Road:arm:'+s,()=>barrier(s));
                    arm.setPosition(s*2.464,1.026,.722);return arm;
                });
                this.addGuest('officer',leg,5,-1);
                root.active=false;this.gateNodes.push({leg,root,arms});
            }
            if(leg.area==='estate'){
                this.addGuest('child',leg,9,1);
                this.addGuest('football',leg,10,1);
                this.addGuest('grandma',leg,24,-1);
                this.addGuest('tipsy',leg,43,1);
            }else if(leg.area==='campus'){
                this.addGuest('officer',leg,8,-1);
                this.addGuest('tipsy',leg,28,1);
                this.addGuest('officer',leg,52,1);
            }else{
                this.addGuest('grandma',leg,12,-1);
                this.addGuest('child',leg,34,1);
                this.addGuest('football',leg,35,1);
            }
        }
        for(const h of this.trip.hazards){
            if(h.kind==='football'){this.addGuest('football',undefined,0,h.side,false,h);this.addGuest('child',undefined,0,h.side,false,h)}
            else this.addGuest(h.kind==='elder'?'grandma':'tipsy',undefined,0,h.side,false,h);
        }
        for(const scene of this.trip.trafficScenes){
            const root=this.part('TrafficScene:'+scene.kind,this.root),prefix='TrafficFixture:'+scene.kind;
            this.model(root,prefix,()=>trafficFixture(scene.kind));
            const n:{scene:typeof scene;root:Node;red?:Node;green?:Node;actor?:Node;door?:Node}={scene,root};
            if(scene.kind==='signal'){
                n.red=this.model(root,prefix+':red',()=>trafficSignalLamp(true));n.green=this.model(root,prefix+':green',()=>trafficSignalLamp(false));
            }
            if(scene.kind==='zebra'||scene.kind==='checkpoint'||scene.kind==='signal'){
                n.actor=this.part('TrafficPedestrian:'+scene.kind,root);
                for(const p of makeModel(scene.kind==='checkpoint'?'officer':'grandma')){
                    this.model(n.actor,prefix+':person:'+p.name,()=>p.m,p.shade).setPosition(...p.p);
                }
            }
            if(scene.kind==='turn'||scene.kind==='door'){
                n.actor=this.part('ConflictVehicle',root);
                this.model(n.actor,prefix+':car',()=>trafficBody('compact',scene.kind==='turn'?1:0).m);
                for(const x of [-.75,.75])for(const z of [-1.04,1.04])this.model(n.actor,prefix+':wheel',trafficWheel).setPosition(x,.27,z);
                if(scene.kind==='door'){n.door=this.model(n.actor,prefix+':door',trafficDoorLeaf);n.door.setPosition(-.86,0,-.64)}
            }
            root.active=false;this.trafficNodes.push(n);
        }
    }
    private trafficRun?:RideRun;
    private updateGuests(){
        const t=this.elapsed,pos=this.playerAt;
        if(this.policeAhead){
            const at=this.trafficRun?.policeAheadAt;
            this.policeAhead.active=at!==undefined;
            if(at!==undefined)this.onLane(this.policeAhead,1,at,pos);
        }
        for(const n of this.trafficNodes){
            const h=n.scene,remain=h.at-pos;
            n.root.active=remain<50&&remain>-13;if(!n.root.active)continue;
            this.onLane(n.root,1,h.at,pos);
            const u=Math.max(0,Math.min(1,(17-remain)/10));
            if(n.red)n.red.active=!h.done;if(n.green)n.green.active=h.done;
            if(n.actor){
                if(h.kind==='checkpoint'){n.actor.setPosition(3.1,0,.5);n.actor.setRotationFromEuler(0,-70,0)}
                else if(h.kind==='signal'||h.kind==='zebra'){
                    n.actor.setPosition(h.done?-9.1:3.3-u*4.5,0,0);n.actor.setRotationFromEuler(0,90,0);
                }else if(h.kind==='turn'){
                    n.actor.setPosition(h.done?4.8:-4.3+u*2.8,0,h.done?-4:0);
                    n.actor.setRotationFromEuler(0,180-u*84,0);
                }else {
                    n.actor.setPosition(-3.65,0,0);n.actor.setRotationFromEuler(0,180,0);
                    // Right-hand door opens toward the cycle strip. Its hinge is
                    // attached to the visible body, and closes after handling.
                    n.door?.setRotationFromEuler(0,h.done?90:90+u*80,0);
                }
            }
        }
        for(const {leg,root,arms,extra} of this.gateNodes){
            const dz=leg.entry-pos;
            root.active=dz<49&&dz>-12;
            if(!root.active)continue;
            this.onLane(root,1,leg.entry,pos);
            const u=leg.opening;
            arms[0].setRotationFromEuler(0,0,87*u);
            arms[1].setRotationFromEuler(0,0,-87*u);
            if(extra){extra.active=u<.98;extra.setPosition(.6+2.6*u,0,1.06);extra.setRotationFromEuler(0,85,6*Math.sin(t*4))}
        }
        for(const a of this.guests){
            const {kind:k,root,leg,offset,side,prop,hazard}=a;
            let travel=0;
            if(hazard&&this.trip){
                const p=this.trip.hazardPose(hazard,k as 'grandma'|'child'|'football'|'tipsy',pos);
                root.active=p.visible;if(!root.active)continue;
                const path=route(p.at);root.setPosition(path.x+p.lat*path.cos,k==='football'?0:.025,pos-p.at-p.lat*path.sin);
                root.setRotationFromEuler(0,path.yaw*DEG+90*hazard.side,0);travel=p.phase*5;
            }else if(!leg){
                const p=this.trafficRun?.motorPose(CITY_ACTORS[offset],t,pos)??actorPose(CITY_ACTORS[offset],t,pos);
                const at=p.at;
                root.active=p.active&&!this.offStreet(at,5)&&!this.trip?.trafficBlocksTraffic(at);
                if(!root.active)continue;
                root.setPosition(p.x,0,p.z);root.setRotationFromEuler(0,p.yaw,0);travel=p.travel;
            }else{
                const ball=k==='football',kid=k==='child',officer=k==='officer',old=k==='grandma';
                const walk=(offset===4?0:kid||ball?1.42:old?.58:.81)*t;
                travel=prop?leg.opening*2.8:officer?0:ball?walk+.26*Math.sin(t*6):walk;
                const start=leg.entry+offset+travel;
                const at=prop?leg.entry-1.49:start+Math.ceil((Math.max(leg.entry+3,pos-14)-start)/72)*72;
                root.active=at<leg.exit-3&&at-pos<47&&at-pos>-12&&(!prop||leg.opening<.99);
                if(!root.active)continue;
                const lane=prop?1.24+leg.opening*1.77:side*(ball?2.98:kid?3.66:3.39);
                const path=route(at);
                root.setPosition(path.x+lane*path.cos,prop?0:.101,pos-at-lane*path.sin);
                root.setRotationFromEuler(0,path.yaw*DEG+(prop?-90:officer?180-36*side:0),0);
            }
            for(const p of a.parts){
                const r=motion(k,p.name,t,travel);
                p.node.setRotationFromEuler(r.x,r.y,r.z);
                if(p.name==='body')p.node.setPosition(0,p.y+r.bob,0);
            }
        }
    }
    private offStreet(at:number,margin:number){
        return this.trip?.legs.some(l=>at>=l.entry-margin&&at<l.exit+margin);
    }
    private localTile(area:District,i:number){
        const name='District:'+area+i;
        let tile=this.localTiles.get(name);
        if(!tile){
            const near=this.part(name,this.root),{m,shade}=districtTile(area,i);
            this.model(near,name,()=>m);this.model(near,name+':Shade',()=>shade,true);
            const far=this.model(this.root,name+':Far',()=>districtTile(area,i,true).m);
            tile={near,far};this.localTiles.set(name,tile);
        }
        return tile;
    }

    private mergeTile(i:number,theme:SceneTheme='market'){
        const name='Merge:'+theme+':'+i;
        let tile=this.localTiles.get(name);
        if(!tile){
            const near=this.part(name,this.root),{m,shade}=block(i,false,true,theme);
            this.model(near,name,()=>m);this.model(near,name+':Shade',()=>shade,true);
            const far=this.model(this.root,name+':Far',()=>block(i,true,true,theme).m);
            tile={near,far};this.localTiles.set(name,tile);
        }
        return tile;
    }

    private buildCity(){
        for(const spec of CITY_ACTORS){
            const node=this.part('City:'+spec.id,this.root);
            const body=this.part('Body',node),mobile:Mobile={spec,node,body,wheels:[],limbs:[]};
            const kind=spec.kind,v=spec.variant;
            if(kind==='compact'||kind==='van'||kind==='taxi'){
                const key='Traffic:'+kind+':'+v;
                if(!this.meshes.has(key)){
                    const {m,shade}=trafficBody(kind,v);
                    this.cache(key,m);this.cache(key+':Shade',shade);
                }
                this.model(body,key);
                this.model(node,key+':Shade',undefined,true);
                const lamps=this.model(body,'NightHeadlamps',weatherHeadlamps);lamps.active=false;this.headlamps.push(lamps);
                for(const side of [-1,1])for(const axle of [-1,1]){
                    const w=this.model(body,'TrafficWheel',trafficWheel);
                    w.setPosition(side*.787,.31,axle*.983);mobile.wheels.push(w);
                }
            }else if(kind==='pedestrian'){
                this.model(body,'Pedestrian:'+v,()=>life.pedestrian(v));
                this.model(node,'PedestrianShade',life.pedestrianShade,true);
                for(const side of [-1,1]){
                    const leg=this.model(body,'WalkingLeg',life.pedestrianLeg);leg.setPosition(side*.103,.622,0);
                    const arm=this.model(body,'WalkingArm:'+v,()=>life.pedestrianArm(v));arm.setPosition(side*.213,.997,0);
                    mobile.limbs.push(leg,arm);
                }
            }else if(kind==='dog'){
                this.model(body,'Dog:'+v,()=>life.dogBody(v));this.model(node,'DogShade',life.dogShade,true);
                for(const side of [-1,1])for(const f of [-1,1]){
                    const leg=this.model(body,'DogLeg',life.dogLeg);
                    leg.setPosition(side*.141,.302,f*.254);mobile.limbs.push(leg);
                }
                mobile.tail=this.model(body,'DogTail',life.dogTail);mobile.tail.setPosition(0,.583,.36);
            }else{
                this.model(body,'PinwheelStand',life.pinwheelStand);
                mobile.rotor=this.model(body,'PinwheelBlade:'+v,()=>life.pinwheelBlade(v));
                mobile.rotor.setPosition(0,.72,-.041);
            }
            this.city.push(mobile);
        }
    }

    private updateCity(){
        for(const a of this.city){
            const p=(a.spec.kind==='compact'||a.spec.kind==='van'||a.spec.kind==='taxi')?this.trafficRun?.motorPose(a.spec,this.elapsed,this.playerAt)??actorPose(a.spec,this.elapsed,this.playerAt):actorPose(a.spec,this.elapsed,this.playerAt);
            const at=p.at;
            a.node.active=p.active&&!this.offStreet(at,4)&&(!(a.spec.kind==='compact'||a.spec.kind==='van'||a.spec.kind==='taxi')||!this.trip?.trafficBlocksTraffic(at))&&!(this.trip&&(a.spec===CITY_ACTORS[1]||a.spec===CITY_ACTORS[4]));
            if(!a.node.active)continue;
            const k=a.spec.kind;
            a.node.setPosition(p.x,k==='pinwheel'?3.05:((k==='pedestrian'||k==='dog') ? .153 : 0),p.z);
            a.node.setRotationFromEuler(0,p.yaw+(k==='pinwheel'?90:0),0);
            for(const w of a.wheels)w.setRotationFromEuler(p.wheel,0,0);
            if(k==='pedestrian'){
                const swing=Math.sin(p.gait)*26;const bob=Math.abs(Math.sin(p.gait))*.022;
                a.body.setPosition(0,bob,0);
                for(let i=0;i<4;i++)a.limbs[i].setRotationFromEuler((i===0||i===3?swing:-swing),0,0);
            }else if(k==='dog'){
                a.body.setPosition(0,Math.abs(Math.sin(p.gait))*.019,0);
                for(let i=0;i<4;i++)a.limbs[i].setRotationFromEuler(Math.sin(p.gait+(i===0||i===3?0:Math.PI))*32,0,0);
                a.tail?.setRotationFromEuler(0,Math.sin(p.gait*1.55)*28,0);
            }else if(k==='pinwheel')a.rotor?.setRotationFromEuler(0,0,(this.elapsed*112+a.spec.phase*50)%360);
        }
    }

    /** Called every foreground frame, even in lobby and lightbox previews. */
    animate(dt:number,run?:RideRun){
        if(this.showcase)this.syncStudioTarget();
        const step=Math.max(0,Math.min(.1,dt));
        this.elapsed+=step;
        this.animateRain();
        if(this.trip){
            for(const l of this.trip.legs)if(l.done&&l.opening<1)l.opening=Math.min(1,l.opening+step*1.8);
            this.updateGuests();
        }
        this.updateCity();
        const t=this.elapsed;
        if(!this.riding){
            this.torso?.setPosition(0,.009*Math.sin(t*2.2),0);
            this.head?.setRotationFromEuler(.7*Math.sin(t*1.7),1.4*Math.sin(t*1.2),0);
        }
        const pace=run&&!run.finished?Math.max(0,Math.min(1,run.speed/25)):0;
        this.impactPulse=Math.max(0,this.impactPulse-step*2.25);
        const jolt=this.impactPulse*this.impactStrength*Math.sin(t*29);
        const swing=this.riding?Math.sin(t*6.5)*2.2*pace+this.lastLean*(run?.pilot?.stage ? .36:.27)+jolt*13:Math.sin(t*1.9)*.8;
        this.cargo?.setRotationFromEuler(0,0,swing);
        this.soup?.setRotationFromEuler(Math.sin(t*5.4)*pace*2+jolt*8,0,-swing*.75);
        this.duck?.setRotationFromEuler(0,0,(t*(this.riding?280+pace*420:105))%360);
        const impact=this.impactVisual;
        if(impact){
            impact.age+=step;
            const n=this.obstacles.get(impact.obstacle),body=this.obstacleVisual.get(impact.obstacle);
            if(impact.age>=.28||!n?.isValid||!body?.isValid){if(n?.isValid)n.active=false;this.impactVisual=undefined}
            else{
                const k=impact.age/.28,decay=1-k;
                if(impact.obstacle.type==='water'){const spread=1+.16*Math.sin(Math.PI*k);body.setScale(spread,1,spread)}
                else if(impact.obstacle.type!=='bump'){body.setPosition(.12*decay*Math.sin(k*15),.19*Math.sin(Math.PI*k),0);body.setRotationFromEuler(7*decay*Math.sin(k*12),0,19*decay*Math.sin(k*10))}
            }
        }
        for(const [hazard,body] of this.obstacleVisual){
            if(!body.isValid||hazard.hit)continue;
            if(hazard.type==='goose'){
                // Keep collision placement on its original lane; only visual body waddles.
                body.setPosition(.08*Math.sin(t*4.4+hazard.at),.018*Math.abs(Math.sin(t*8.8)),0);
                body.setRotationFromEuler(0,8*Math.sin(t*4.4+hazard.at),2.5*Math.sin(t*8.8));
            }else if(hazard.type==='cart'){
                // Small, predictable motion wholly inside the blocked lane.
                const approach=Math.max(0,Math.min(1,(hazard.at*this.worldScale-this.playerAt)/20));
                // Cart rolls along the occupied lane toward its marked crossing. At the
                // actual collision distance its body reaches exactly the registered gate.
                body.setPosition(.18*Math.sin(t*2.5+hazard.at)*approach,.025*Math.abs(Math.sin(t*5))*approach,-2.8*approach);
                body.setRotationFromEuler(0,5*Math.sin(t*2.5+hazard.at),1.5*Math.sin(t*5));
            }else if(hazard.type==='barrier'){
                body.setRotationFromEuler(0,0,.7*Math.sin(t*2.2+hazard.at));
            }else if(hazard.type==='water'){
                const scale=1+.013*Math.sin(t*2.6+hazard.at);body.setScale(scale,1,scale);
            }
        }
        for(const [pickup,v] of this.experienceNodes)if(v.node.active){
            const phase=t*4+pickup.at*.13;
            v.star.setPosition(0,1.07+.12*Math.sin(phase),0);
            // A broad face is visible throughout the spin, avoiding a nearly invisible edge-on pickup.
            v.star.setRotationFromEuler(0,58*Math.sin(t*3+pickup.at*.17),8*Math.sin(phase));
            const pulse=1.23+.10*Math.sin(phase);v.star.setScale(pulse,pulse,pulse);
            const halo=1+.10*Math.sin(phase);v.ring.setScale(halo,1,halo);
            v.glints.forEach((n,j)=>{const a=phase+j*Math.PI;
                n.setPosition(.52*Math.cos(a),1.10+.30*Math.sin(a),.11);n.setRotationFromEuler(0,0,25*Math.sin(a));
                const size=.35+.35*Math.pow(Math.max(0,Math.sin(a+.8)),2);n.setScale(size,size,size);
            });
        }
        for(let i=this.experienceBursts.length-1;i>=0;i--){
            const b=this.experienceBursts[i];b.age+=step;const k=Math.min(1,b.age/.49);
            if(k>=1){b.node.destroy();this.experienceBursts.splice(i,1);continue}
            this.onLane(b.node,b.pickup.lane,b.pickup.at*this.worldScale,this.playerAt);
            // Pickup burst follows the rider just long enough to remain legible during forward motion.
            const follow=.82*Math.min(1,b.age/.15),p=b.node.position,q=this.rider.position;
            b.node.setPosition(p.x+(q.x-p.x)*follow,0,p.z+(q.z-p.z)*follow);
            // The collected 3D star actually travels toward the camera, facing
            // the viewer the whole way. The UI sprite takes over at 160ms;
            // the model never crosses the near plane or fills the viewport.
            const frontTime=Math.min(1,b.age/.16),near=.43*(1-(1-frontTime)**2);
            const origin=b.node.position,cam=this.camera.node.position,yaw=route(b.pickup.at*this.worldScale).yaw;
            const dx=cam.x-origin.x,dz=cam.z-origin.z,dy=cam.y-1.14;
            const localX=Math.cos(yaw)*dx-Math.sin(yaw)*dz,localZ=Math.sin(yaw)*dx+Math.cos(yaw)*dz;
            b.front.setPosition(localX*near,1.14+dy*near+.18*frontTime,localZ*near);
            b.front.setRotationFromEuler(-Math.atan2(dy,Math.hypot(dx,dz))*DEG,Math.atan2(dx,dz)*DEG-yaw*DEG,-8+16*frontTime);
            const approachSize=1.18+.13*frontTime;b.front.setScale(approachSize,approachSize,approachSize);
            b.front.active=frontTime<1;
            const e=1-(1-k)**2,boost=b.chain===5?1.32:b.chain>=3?1.10:1;
            const ripple=(.7+e*1.7)*boost;
            b.ring.setPosition(0,.065,0);b.ring.setScale(ripple,Math.max(.02,1-k),ripple);
            b.ring.active=k<.58;
            const flashSize=1.52*boost*Math.max(0,1-k/.30);
            b.flash.setPosition(0,1.20,0);b.flash.setScale(flashSize,flashSize,flashSize);b.flash.active=k<.30;
            b.stars.forEach((n,j)=>{const a=j*Math.PI*2/b.stars.length,spread=(.20+.95*e)*boost;
                n.setPosition(Math.cos(a)*spread,1.16+Math.sin(a)*spread*.60+k*.46,-.3*Math.sin(a*1.4)*e);
                const size=(.76+.1*(j%2))*(1-k)**.65;n.setScale(size,size,size);n.setRotationFromEuler(0,j*23,k*135+j*26);
            });
        }
        this.showroomTurntable?.setRotationFromEuler(0,8*Math.sin(t*.55),0);
        this.showroomDuck?.setRotationFromEuler(0,0,t*105%360);
        this.eventClock+=step;
        for(const actor of this.eventMotion){
            const {spec:a,node}=actor,w=Math.sin(this.eventClock*a.speed+(a.phase??0)),turn=(this.eventClock*a.speed*a.amplitude*12)%360;
            const axis=a.axis||(a.motion==='slide'?'x':a.motion==='sway'?'z':'y'),yaw=a.yaw||0;
            let x=a.x,y=a.y,z=a.z,rx=0,ry=yaw,rz=0;
            if(a.motion==='bob')y+=a.amplitude*w;
            if(a.motion==='slide'){if(axis==='x')x+=a.amplitude*w;else if(axis==='y')y+=a.amplitude*w;else z+=a.amplitude*w}
            if(a.motion==='spin'||a.motion==='sway'){
                const v=a.motion==='spin'?turn:w*a.amplitude;
                if(axis==='x')rx=v;else if(axis==='y')ry+=v;else rz=v;
            }
            node.setPosition(x,y,z);node.setRotationFromEuler(rx,ry,rz);
        }
    }

    // Two-link inverse kinematics keep the knees bent forward and shoes on the pedals.
    private pose(travel:number,lean:number,drive=0){
        const bike=this.gear===0;
        const spin=travel/(bike?.43:.33);
        for(const w of this.wheels) w.setRotationFromEuler(-spin*DEG,0,0);
        const bob=Math.sin(travel*2.4);
        this.torso.setPosition(0,.012*bob,0);
        this.torso.setRotationFromEuler(-drive*4.5,0,0);
        this.head.setRotationFromEuler(.64*bob,-lean*.32,0);
        this.lastLean=lean;
        for(const {side,thigh,shin,boot,crank} of this.legs){
            const a=side*(bike?.229:.312), angle=.85-travel/1.42+(side<0?Math.PI:0);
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
        for(const mark of this.pilotMarkers)mark.node.destroy();this.pilotMarkers=[];this.impactPulse=0;this.impactVisual=undefined;this.impactStrength=1;this.drivePose=0;this.cameraLane=0;this.feelVisual=false;
        for(const n of this.obstacles.values()) n.destroy();
        this.obstacles.clear();
        this.obstacleVisual.clear();
        for(const o of this.experienceNodes.values())o.node.destroy();
        this.experienceNodes.clear();
        this.clearExperienceFeedback();
    }

    clearExperienceFeedback(){
        for(const b of this.experienceBursts)if(b.node.isValid)b.node.destroy();
        this.experienceBursts=[];
    }

    private scroll(pos:number){
        // Each block is assigned its theme by the ABSOLUTE tile centre and
        // wraps behind the camera; no visible building is ever replaced.
        const span=this.road.length*BLOCK,wetWeather=this.climate.weather==='rain'||this.climate.weather==='storm',night=this.climate.period==='night'||this.climate.period==='dusk';
        for(let i=0;i<this.road.length;i++){
            const forward=span-1.5*BLOCK;
            const z=(pos+span+forward-i*BLOCK)%span-forward,at=pos-z;
            const far=z < -26,visible=z<14;
            const leg=this.trip?.section(at),merge=!leg&&this.trip?.mergeTile(at);
            const theme=themeAt(this.climate,at,this.climateDistance);
            const wanted=leg?'District:'+leg.area+i:merge?'Merge:'+theme+':'+i:'';
            const scene=!leg&&!merge&&theme!=='market'?'Scenery:'+theme+':'+i:'';
            for(const [key,tile] of this.localTiles){
                if(key.endsWith(String(i))&&(key!==wanted||!visible))tile.near.active=tile.far.active=false;
            }
            for(const [key,tile] of this.sceneryTiles){
                if(key.endsWith(':'+i)&&(key!==scene||!visible))tile.near.active=tile.far.active=false;
            }
            const windowKey='WarmWindows:'+theme+':'+i;
            for(const [key,n] of this.windowTiles)if(key.endsWith(':'+i)&&(key!==windowKey||!night||!visible||leg))n.active=false;
            if(night&&visible&&!leg){const n=this.warmWindows(theme,i);n.active=true;n.setPosition(0,0,z)}
            const wet=this.wetTiles[i];if(wet){wet.active=wetWeather&&visible&&!far&&!leg;if(wet.active)wet.setPosition(0,0,z)}
            const lamp=this.lampTiles[i];if(lamp){lamp.bulb.active=night&&visible&&!far&&!leg;lamp.pool.active=lamp.bulb.active;if(lamp.bulb.active){lamp.bulb.setPosition(0,0,z);lamp.pool.setPosition(0,0,z)}}
            if(leg||merge||scene){
                this.road[i].active=this.distant[i].active=false;
                if(visible){
                    const tile=leg?this.localTile(leg.area,i):merge?this.mergeTile(i,theme):this.sceneTile(theme,i);
                    tile.near.active=!far;tile.far.active=far;
                    (far?tile.far:tile.near).setPosition(0,0,z);
                }
                continue;
            }
            this.road[i].active=!far&&visible;
            this.distant[i].active=far&&visible;
            (far?this.distant[i]:this.road[i]).setPosition(0,0,z);
        }
    }

    frame(running:boolean){
        const size=screen.windowSize;
        this.portraitFit=size.width?Math.max(1,size.height/size.width*740/1334):1;
        if(!running)this.rush=0;
        this.camera.fov=2*Math.atan((running ? .544+(this.feelVisual?.092:.064)*this.rush : .487)*this.portraitFit)*DEG;
    }

    // Reuse one camera and one texture across equipment, events and reveals.
    // Configure the target before enabling the camera so it never starts on the street window.
    private openStudio(name:string){
        this.hidePreview();
        if(!this.preview){
            this.preview=new RenderTexture();
            this.preview.reset({width:832,height:480});
        }
        if(!this.studioCamera){
            const node=this.part('StudioCamera',this.root,STUDIO_LAYER);
            node.active=false;
            const camera=this.studioCamera=node.addComponent(Camera);
            camera.visibility=STUDIO_LAYER;
            camera.priority=0;
            camera.clearFlags=Camera.ClearFlag.SOLID_COLOR;
            camera.clearColor=new Color(0,0,0,0);
            camera.near=.1;camera.far=18;
            camera.targetTexture=this.preview;
        }
        const group=this.showcase=this.part(name,this.root,STUDIO_LAYER);
        return {group,camera:this.studioCamera};
    }

    private syncStudioTarget(){
        const camera=this.studioCamera,texture=this.preview;
        if(!isValid(camera,true)||!isValid(camera.node,true)||!texture)return;
        if(camera.targetTexture!==texture)camera.targetTexture=texture;
        // Editor preview can redirect the render window without changing targetTexture.
        const output=camera.camera,target=texture.window;
        if(!output||!target)return;
        const redirected=output.window!==target;
        if(redirected)output.changeTargetWindow(target);
        if(redirected||output.width!==target.width||output.height!==target.height){
            output.setFixedSize(target.width,target.height);
        }
    }

    private showStudio(){
        this.studioCamera!.node.active=true;
        this.syncStudioTarget();
        return this.preview!;
    }

    inspect(level:number,theme:ThemeId='classic') {
        const themed=theme!=='classic',suffix=themed?':'+theme:'';
        const {group,camera}=this.openStudio('VehicleStudio');
        camera.fov=35;
        camera.node.setPosition(-3.79,2.05,-2.79);
        camera.node.lookAt(new Vec3(0,.59,0));
        if(themed){camera.node.setPosition(-4.95,3.1,4.8);camera.node.lookAt(new Vec3(0,1.26,0));}
        const set=this.showroomTurntable=this.part('Turntable',group);
        this.model(set,'Vehicle'+level+suffix,()=>courier.chassis(level,true,theme));
        if(level===1&&!themed) this.model(set,'Glass',courier.glass,true);
        for(const side of [-1,1]){
            const bike=level===0;
            const wheel=this.model(set,bike?'BicycleWheel':'MotorWheel',()=>courier.wheel(bike));
            wheel.setPosition(0,bike?.43:.33,side*(bike?.81:.913));
        }
        if(level===3&&!themed){const mount=this.model(set,'DuckMount',courier.propellerMount);mount.setPosition(.285,1.586,-.59);this.showroomDuck=this.model(set,'DuckPropeller',courier.propeller);this.showroomDuck.setPosition(.285,1.692,-.82)}
        if(themed){
            const torso=this.model(set,'Hoodie'+suffix,()=>courier.jacket(theme));
            this.model(torso,(level===3?'Panda':'Kitten')+suffix,()=>courier.helmet(level===3,theme));
            for(const side of [-1,1]){
                const bike=level===0,a=side*(bike?.229:.312),y=bike?.592:.558,z=bike?-.012:-.261,hipY=1.158,hipZ=.086;
                const tilt=Math.atan2(hipZ-z,hipY-y),knee=Math.acos(Math.min(1,Math.hypot(hipY-y,hipZ-z)/.85));
                const thigh=this.model(set,'Denim',()=>courier.leg(true)),shin=this.model(set,'Cuff',()=>courier.leg(false)),boot=this.model(set,bike?'Pedal':'Shoe',()=>courier.sneaker(bike));
                thigh.setPosition(a,hipY,hipZ);thigh.setRotationFromEuler((tilt+knee)*DEG,0,0);
                shin.setPosition(a,hipY-.425*Math.cos(tilt+knee),hipZ-.425*Math.sin(tilt+knee));shin.setRotationFromEuler((tilt-knee)*DEG,0,0);boot.setPosition(a,y,z);
            }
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
        return this.showStudio();
    }

    /** The same render target also displays full 3D micro-stages for each funny order event. */
    inspectEvent(id:string,reveal:boolean){
        const {group,camera}=this.openStudio('EventStudio'+id);
        camera.fov=36;
        camera.node.setPosition(3.7,4.4,6.4);
        camera.node.lookAt(new Vec3(0,.8,0));
        const stage=buildEventStage(id,reveal);
        const prefix='EventMesh:'+id+':'+(reveal?'reveal:':'setup:');
        this.model(group,prefix+'base',()=>stage.base);this.eventMeshes.push(prefix+'base');
        for(const spec of stage.actors){
            const key=prefix+spec.key,node=this.model(group,key,()=>spec.mesh);
            node.setPosition(spec.x,spec.y,spec.z);
            node.setRotationFromEuler(0,spec.yaw||0,0);
            this.eventMeshes.push(key);this.eventMotion.push({spec,node});
        }
        this.eventClock=0;
        return this.showStudio();
    }

    hidePreview(){
        // Cocos can destroy the child camera before RiderEntry.onDestroy runs.
        const camera=this.studioCamera;
        if(isValid(camera,true)&&isValid(camera.node,true))camera.node.active=false;
        else this.studioCamera=undefined;
        this.showroomTurntable=undefined;
        this.showroomDuck=undefined;
        this.eventMotion=[];
        if(isValid(this.showcase,true)){
            this.showcase.active=false;
            this.showcase.destroy();
        }
        this.showcase=undefined;
        for(const key of this.eventMeshes){this.meshes.get(key)?.destroy();this.meshes.delete(key)}
        this.eventMeshes=[];
    }

    showLobby(level:number,assignment?:{index:number;assignmentId?:string;plotSeed?:string;order?:any},theme:ThemeId='classic'){
        this.hidePreview();
        this.clearObstacles();
        this.setGear(level,theme);
        this.clearTrip();this.trafficRun=undefined;this.riding=false;this.playerAt=0;this.worldScale=STREET_UNITS_PER_METRE;
        this.setClimate(assignment?climateFor(assignment):lobbyClimate);
        this.scroll(0);
        this.pose(0,0);
        this.rider.setPosition(0,0,0);
        // The camera always looks at the rider's rear quarter. No front portrait.
        this.rider.setRotationFromEuler(0,34,0);
        this.head.setRotationFromEuler(0,0,0);
        this.shadow.setPosition(0,0,0);
        this.shadow.setRotationFromEuler(0,34,0);
        // Frame the portrait between the top bar and the three main controls.
        this.frame(false);
        this.camera.node.setPosition(-1.92,3.96,7.37);
        this.camera.node.lookAt(new Vec3(0,1.303,0));
        this.updateCity();
    }

    start(run:RideRun){
        this.hidePreview();
        this.riding=true;
        this.clearObstacles();
        this.worldScale=run.worldScale;this.feelVisual=run.feelTrial;
        this.setClimate(climateFor(run),run.order.distance*run.worldScale);
        this.beginTrip(run);this.trafficRun=run;
        for(const o of run.obstacles){
            const n=this.part(o.type,this.root);
            this.obstacles.set(o,n);
            if(!this.meshes.has(o.type)){
                const {m,shade}=obstacle(o.type);
                this.cache(o.type,m);
                if(shade.indices.length) this.cache(o.type+'Shade',shade);
            }
            const body=this.model(n,o.type);this.obstacleVisual.set(o,body);
            if(this.meshes.has(o.type+'Shade')) this.model(n,o.type+'Shade',undefined,true);
        }
        for(const pickup of run.pickups){
            const node=this.part('Experience:'+pickup.id,this.root);
            const star=this.model(node,'ExperienceStar',experienceStar);
            star.setPosition(0,1.07,0);star.setScale(1.23,1.23,1.23);
            this.model(node,'ExperienceShadow',experienceShadow,true);
            const ring=this.model(node,'ExperiencePickupRing',()=>xpRing(0x58dbbf));ring.setPosition(0,.035,0);
            const glints=[this.model(node,'ExperienceGlint',()=>xpSpark(0xffeea7)),this.model(node,'ExperienceGlint')];
            this.experienceNodes.set(pickup,{node,star,ring,glints});
        }
        for(const gate of run.pilot?.gates||[]){
            const lanes=gate.kind==='slow'?[0,1,2]:[gate.lane];
            for(const lane of lanes){
                // Two readable road markers precede the gate. Far marker gives a full reaction beat.
                for(const offset of [18,8]){
                    const at=gate.at*this.worldScale-offset;
                    const node=this.model(this.root,gate.kind==='slow'?'PilotSlowMarker':'PilotSafeMarker',()=>pilotMarker(gate.kind==='slow'));
                    this.pilotMarkers.push({gate,node,lane,at});
                }
            }
        }
        this.stopPad=this.model(this.root,'DesignatedParking',parking);
        this.frame(true);
        this.update(run);this.updateGuests();
    }

    private onLane(node:Node,lane:number,at:number,pos:number){
        const path=route(at), x=laneX(lane);
        node.setPosition(path.x+x*path.cos,0,pos-at-x*path.sin);
        node.setRotationFromEuler(0,path.yaw*DEG,0);
    }

    update(run:RideRun,dt=1/60){
        const pos=run.distance*this.worldScale, x=travelWorldX(run.x);
        this.playerAt=pos;
        this.scroll(pos);
        const lean=ridingLean(x,run.lane,!!run.pilot);
        if(run.impact){
            this.impactPulse=1;this.impactStrength=run.feelTrial?(run.impact.type==='water'?.70:run.impact.type==='bump'?1.18:1.12):1;
            // Keep ordinary props visible for a short physical reaction. No
            // human/animal injury animation; their existing safety scene owns it.
            if(run.feelTrial&&this.obstacles.has(run.impact)&&run.impact.type!=='goose')
                this.impactVisual={obstacle:run.impact,age:0};
        }
        const shake=this.impactPulse*this.impactStrength*Math.sin(this.elapsed*34)*(run.feelTrial?.19:.12);
        const path=route(pos);
        const heading=path.yaw*DEG+lean*1.7;
        const px=path.x+x*path.cos,pz=-x*path.sin;
        this.rider.setPosition(px,0,pz);
        this.rider.setRotationFromEuler(0,heading,lean);
        this.shadow.setPosition(px,0,pz);
        this.shadow.setRotationFromEuler(0,heading,0);
        const pace=Math.max(0,Math.min(1,(run.speed-15)/10));
        this.drivePose=run.feelTrial?damp(this.drivePose,run.held?Math.max(.32,pace):pace,dt,.09):0;
        this.pose(pos,lean,this.drivePose);
        const rush=run.feelTrial?Math.max(pace,this.drivePose*.7):pace;
        const changed=this.feelVisual!==run.feelTrial;this.feelVisual=run.feelTrial;
        if(changed||Math.abs(rush-this.rush)>.001){
            this.rush=rush;
            this.camera.fov=2*Math.atan((.544+(run.feelTrial?.092:.064)*rush)*this.portraitFit)*DEG;
        }
        // Keep the chase camera behind the active lane. Side framing is confined to the lobby.
        // Preserve the sharper pilot follow on the bike strip, but the adjacent
        // motor lane is much farther left. Recenter enough to retain the
        // rider and nearby traffic in the portrait frame during the seam.
        const motorView=x< -LANE-.02||this.cameraLane< -LANE;
        if(motorView){
            const target=x*(x< -LANE-.02?.78:(run.feelTrial?FEEL.followRatio:.76));
            this.cameraLane=damp(this.cameraLane,target,dt,.085);
            this.cameraLane=Math.max(x-1.45,Math.min(x+1.45,this.cameraLane));
        }else this.cameraLane=run.feelTrial?damp(this.cameraLane,x*FEEL.followRatio,dt,FEEL.followTau):x*.76;
        const offset=this.cameraLane,aim=offset;
        this.camera.node.setPosition(path.x+offset*path.cos+9.36*path.sin+shake,5.33-.35*rush+Math.abs(shake)*.6,9.36*path.cos-offset*path.sin);
        this.focus.set(path.x+aim*path.cos,2.36,-aim*path.sin);
        this.camera.node.lookAt(this.focus);
        if(this.stopPad){
            this.onLane(this.stopPad,run.targetLane,run.targetStop*this.worldScale,pos);
            this.stopPad.active=(run.targetStop-run.distance)*this.worldScale<VISIBLE_AHEAD;
        }
        for(const [pickup,v] of this.experienceNodes){
            const at=pickup.at*this.worldScale;
            v.node.active=!pickup.passed&&at-pos<VISIBLE_AHEAD&&at>=pos;
            if(v.node.active)this.onLane(v.node,pickup.lane,at,pos);
        }
        for(const pickup of run.pickedThisFrame){
            // Hard bound protects low-end phones even if a long frame crosses several pickups.
            if(this.experienceBursts.length>=4)this.experienceBursts.shift()!.node.destroy();
            const chain=run.pickupChainFor(pickup),node=this.part('ExperienceBurst',this.root);
            this.onLane(node,pickup.lane,pickup.at*this.worldScale,pos);
            const stars:Node[]=[];
            for(let i=0;i<(chain===5?12:chain>=3?10:8);i++){
                const n=this.model(node,i%2?'ExperienceSparkGold':'ExperienceSparkMint',()=>xpSpark(i%2?0xffe27d:0xa8ffdc));
                n.setPosition(0,1.18,0);n.setScale(.75,.75,.75);stars.push(n)
            }
            const ring=this.model(node,'ExperienceBurstRing',()=>xpRing(0xffd95b));ring.setPosition(0,.065,0);
            const flash=this.model(node,'ExperienceSparkGold');flash.setPosition(0,1.18,0);flash.setScale(1.52,1.52,1.52);
            const front=this.model(node,'ExperienceStar',experienceStar);front.name='ExperienceFrontFlight';
            front.setPosition(0,1.14,0);front.setScale(1.18,1.18,1.18);
            this.experienceBursts.push({pickup,node,stars,ring,flash,front,age:0,chain});
        }
        for(const mark of this.pilotMarkers){
            mark.node.active=!mark.gate.passed&&mark.at>=pos&&mark.at-pos<VISIBLE_AHEAD;
            if(mark.node.active)this.onLane(mark.node,mark.lane,mark.at,pos);
        }
        for(const [o,n] of this.obstacles){
            const at=o.at*this.worldScale;
            n.active=(!o.hit||this.impactVisual?.obstacle===o) && at-pos<VISIBLE_AHEAD;
            if(n.active) this.onLane(n,o.lane,at,pos);
        }
    }

    /** The exact 3D pickup position projected to the same UI layer as the flying feedback. */
    experienceUI(pickup:ExperiencePickup,ui:Node,front=false){
        const at=pickup.at*this.worldScale,path=route(at),x=laneX(pickup.lane);
        const p=new Vec3(path.x+x*path.cos,1.14,this.playerAt-at-x*path.sin);
        if(front){
            const cam=this.camera.node.position,near=.43,q=this.rider.position;
            // Same follow factor and endpoint as the real 3D approach.
            p.set(p.x+(q.x-p.x)*.82,p.y,p.z+(q.z-p.z)*.82);
            p.set(p.x+(cam.x-p.x)*near,p.y+(cam.y-p.y)*near+.18,p.z+(cam.z-p.z)*near);
        }
        return this.camera.convertToUINode(p,ui);
    }

    destroy(){
        this.hidePreview();
        this.studioCamera=undefined;
        this.clearTrip();
        if(isValid(this.root,true))this.root.destroy();
        this.preview?.destroy();
        this.preview=undefined;
        for(const m of this.materials) m.destroy();
        for(const m of this.meshes.values()) m.destroy();
        this.materials.length=0;
        this.meshes.clear();
    }
}
