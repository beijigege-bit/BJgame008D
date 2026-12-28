import {AudioClip,AudioSource,Node,resources} from 'cc';
import {createPlatform,RiderPlatform} from './RiderPlatform';
import type {RideRun} from './RideRun';

const MUTE_KEY='rider-sfx-muted',MUSIC_KEY='rider-music-muted';
const volumes={
    tap:.28, xp:.40, xp_chain2:.43, xp_chain3:.47, bell:.45, turn:.55, boost:.45, bump:.62, water:.72,
    event:.45, clear:.36, miss:.45, delivery:.38, upgrade:.46,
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
        if(this.audible) this.sources.get(key)?.play();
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
        if(run.impact) this.play(run.impact.type==='water'?'water':'bump');
        if(run.pickedThisFrame.length){
            const chain=run.feelTrial?run.pickupChainThisFrame:0;
            this.play(chain>=3?'xp_chain3':chain===2?'xp_chain2':'xp');
        }
        this.lane=run.lane;
        this.accelerating=run.held;
        this.setPace(run.speed);
    }
}
