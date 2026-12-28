import {AudioClip,AudioSource,Node,resources} from 'cc';
import {createPlatform,RiderPlatform} from './RiderPlatform';
import type {RideRun} from './RideRun';

const MUTE_KEY='rider-sfx-muted',MUSIC_KEY='rider-music-muted';
const volumes={
    tap:.28, xp:.58, xp_chain2:.60, xp_chain3:.62, xp_chain4:.65, xp_chain5:.68, bell:.45, turn:.55, boost:.45, bump:.62, water:.72,
    event:.45, clear:.36, miss:.45, delivery:.38, upgrade:.46,
    order_in:.48, order_accept:.46, duck_quack:.55, goose_honk:.52, box_hit:.58, gate_up:.38, motor_horn:.47,
    rolling:.105, wind:.045,
};
type Clip=keyof typeof volumes;
type Cue=Exclude<Clip,'rolling'|'wind'>;

/** One reusable source per cue lets mute and app hide stop even short sounds. */
export class RiderAudio {
    private sources=new Map<Clip,AudioSource>();
    private muted=false;
    private musicMuted=false;
    private musicSource?:AudioSource;
    private musicRequested=false;
    private hidden=false;
    private disposed=false;
    private riding=false;
    private lane=1;
    private accelerating=false;
    private pace=0;
    private clock=0;
    private nextBoost=0;
    private nextTurn=0;
    private activeRun?:RideRun;
    private heardAnimals=new WeakSet<object>();
    private heardGates=new WeakSet<object>();
    private nextAnimal={duck_quack:0,goose_honk:0};
    private lastOffer?:string;

    private platform:RiderPlatform;
    constructor(parent:Node,platform:RiderPlatform=createPlatform()) {
        this.platform=platform;
        this.muted=platform.get(MUTE_KEY)==='1';
        this.musicMuted=platform.get(MUSIC_KEY)==='1';
        const bank=new Node('RiderSounds');
        parent.addChild(bank);
        resources.load('sfx/music',AudioClip,(err,clip)=>{
            if(this.disposed||!bank.isValid||err||!clip)return;
            const n=new Node('Music');bank.addChild(n);const source=n.addComponent(AudioSource);
            source.playOnAwake=false;source.loop=true;source.clip=clip;source.volume=.18;this.musicSource=source;
            this.syncMusic();
        });
        for(const key of Object.keys(volumes) as Clip[]){
            resources.load('sfx/'+key,AudioClip,(err,clip)=>{
                if(this.disposed || !bank.isValid) return;
                if(err || !clip){
                    console.warn('Cannot load rider sound',key,err);
                    return;
                }
                const n=new Node(key);
                const source=n.addComponent(AudioSource);
                source.playOnAwake=false;
                source.loop=key==='rolling'||key==='wind';
                source.volume=volumes[key];
                bank.addChild(n);
                source.clip=clip;
                this.sources.set(key,source);
                // A delayed loop may join the ride, but never replay a missed button or impact.
                if(source.loop){
                    this.mix();
                    if(this.riding && this.audible) source.play();
                }
            });
        }
    }

    get enabled(){return !this.muted}
    get musicEnabled(){return !this.musicMuted}
    /** First user gesture starts music, allowing browsers' autoplay limits. */
    ensureMusic(){this.musicRequested=true;this.syncMusic()}
    toggleMusic(){this.musicMuted=!this.musicMuted;this.platform.set(MUSIC_KEY,this.musicMuted?'1':'0');this.ensureMusic()}
    private syncMusic(){
        const source=this.musicSource;if(!source)return;
        if(this.musicMuted||this.hidden||this.disposed||!this.musicRequested)source.stop();
        else if(!source.playing)source.play();
    }
    private get audible(){return !this.muted && !this.hidden && !this.disposed}

    play(key:Cue){
        const source=this.sources.get(key);
        if(!this.audible||!source)return false;
        source.play();return true;
    }

    /** The assignment id, not the selected tab or UI redraw, owns arrival. */
    orderArrived(assignmentId:string,accepted:boolean){
        if(accepted||this.lastOffer===assignmentId)return;
        // The muted player must not hear a stale notification on unmute.
        if(!this.audible||this.play('order_in'))this.lastOffer=assignmentId;
    }

    animal(kind:'duck_quack'|'goose_honk'){
        if(this.clock<this.nextAnimal[kind])return;
        if(this.play(kind))this.nextAnimal[kind]=this.clock+1.5;
    }

    gateOpened(leg:object){
        if(this.heardGates.has(leg))return;
        this.heardGates.add(leg);this.play('gate_up');
    }

    toggle(){
        this.muted=!this.muted;
        this.platform.set(MUTE_KEY,this.muted?'1':'0');
        this.sync();
        if(!this.muted) this.play('tap');
    }

    hide(){this.hidden=true;this.sync();this.syncMusic()}
    show(){this.hidden=false;this.sync();this.syncMusic()}
    dispose(){this.disposed=true;this.sync();this.syncMusic();this.musicSource=undefined;this.sources.clear()}

    private sync(){
        for(const source of this.sources.values()){
            if(!this.audible) source.stop();
            else if(source.loop){
                if(this.riding) source.play();
                else source.stop();
            }
        }
    }

    startRide(run:RideRun){
        if(this.activeRun!==run){
            this.activeRun=run;this.heardAnimals=new WeakSet();this.heardGates=new WeakSet();
            this.nextAnimal={duck_quack:this.clock,goose_honk:this.clock};
            for(const leg of run.trip.legs)if(leg.done||leg.opening>.05)this.heardGates.add(leg);
        }
        this.lane=run.lane;
        this.accelerating=run.held;
        this.riding=true;
        this.nextBoost=this.nextTurn=this.clock;
        this.setPace(run.speed);
        this.sync();
    }

    stopRide(){
        if(!this.riding) return;
        this.riding=false;
        this.sync();
    }

    private setPace(speed:number){
        const pace=Math.min(1,Math.max(0,(speed-15)/10));
        if(Math.abs(this.pace-pace)<.005) return;
        this.pace=pace;
        this.mix();
    }

    private mix(){
        const rolling=this.sources.get('rolling'),wind=this.sources.get('wind');
        if(rolling) rolling.volume=volumes.rolling+this.pace*.035;
        if(wind) wind.volume=volumes.wind+this.pace*.115;
    }

    update(run:RideRun,dt:number){
        this.clock+=dt;
        if(run.lane!==this.lane && this.clock>=this.nextTurn){
            this.play('turn');
            this.nextTurn=this.clock+.11;
        }
        if(run.held && !this.accelerating && this.clock>=this.nextBoost){
            this.play('boost');
            this.nextBoost=this.clock+.55;
        }
        // One nearby call per actual duck obstacle. Use world distance, not
        // frame count. A collision immediately after a call cannot stack it.
        for(const o of run.obstacles){
            const ahead=(o.at-run.distance)*run.worldScale;
            if(o.type==='goose'&&!o.hit&&ahead>=0&&ahead<=14&&!this.heardAnimals.has(o)){
                this.heardAnimals.add(o);this.animal('duck_quack');
            }
        }
        for(const leg of run.trip.legs)if(leg.area!=='country'&&leg.opening>.05)this.gateOpened(leg);
        if(run.impact){
            const kind=run.impact.type;
            if(kind==='goose'){this.animal('duck_quack');this.play('bump')}
            else this.play(kind==='box'?'box_hit':kind==='motor'?'motor_horn':kind==='water'?'water':'bump');
        }
        if(run.pickedThisFrame.length){
            const chain=Math.max(...run.pickedThisFrame.map(p=>run.pickupChainFor(p)));
            const next:Cue=chain>=5?'xp_chain5':chain===4?'xp_chain4':chain===3?'xp_chain3':chain===2?'xp_chain2':'xp';
            // The sounds are short, distinct and restartable. Never stack a long
            // chime when a fast vehicle crosses two pickups in the same frame.
            for(const key of ['xp','xp_chain2','xp_chain3','xp_chain4','xp_chain5'] as const)this.sources.get(key)?.stop();
            this.play(next);
        }
        this.lane=run.lane;
        this.accelerating=run.held;
        this.setPace(run.speed);
    }
}
