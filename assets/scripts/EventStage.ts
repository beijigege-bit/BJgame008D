/** Fifteen miniature soft-clay delivery encounters. All geometry is native and indexed.
 * The stage has no labels, fonts or textures. Props tell the story; event text stays in UI.
 * Each actor is authored at its own origin so its animation cannot move the stage.
 */
import {ClayMesh} from './ClayMesh';
import type {Point} from './ClayMesh';

export type EventMotion='spin'|'bob'|'sway'|'slide';
export type EventAxis='x'|'y'|'z';
export interface EventActor {
    key:string;mesh:ClayMesh;x:number;y:number;z:number;
    motion:EventMotion;amplitude:number;speed:number;axis?:EventAxis;yaw?:number;phase?:number;
}
export interface EventStage {base:ClayMesh; actors:EventActor[]}
type ActorBuilder=(key:string,x:number,y:number,z:number,motion:EventMotion,amplitude:number,speed:number,
    draw:(m:ClayMesh)=>void,axis?:EventAxis,yaw?:number,phase?:number)=>void;
const cream=0xffecd0, ivory=0xfff8e6, butter=0xffc44b, honey=0xe99c32;
const mint=0x9acdb0, teal=0x509f91, sky=0x9ac9d9, blue=0x547f9d;
const terra=0xd98b68, coral=0xe5795e, tan=0xc49673, ink=0x4c4f55;
const slate=0x7e999b, light=0xcee1d8, rose=0xf0ab9d;
const wood=0xa57454, green=0x83ad60, pale=0xd9dfad;

function platform(m:ClayMesh,color:number=cream){
    m.box(0xb9a48c,0,-.105,0,4.38,.21,3.25,.28,3);
    m.box(color,0,.075,0,4.48,.245,3.32,.32,4);
    m.box(ivory,0,.207,0,4.31,.047,3.13,.26,3);
}
function floor(m:ClayMesh,color:number,x=0,z=0,w=4.1,d=2.91){
    m.box(color,x,.245,z,w,.07,d,.12,2);
}
function leaf(m:ClayMesh,x:number,y:number,z:number,c:number=green,s=1){
    m.ball(c,x,y,z,.49*s,.7*s,.46*s,12);
    m.ball(0xa5c67c,x-.1*s,y+.093*s,z-.06*s,.28*s,.4*s,.25*s,10);
}
function plant(m:ClayMesh,x:number,y:number,z:number,s=1){
    m.lathe(terra,[[y,0,0,z,x],[y+.025*s,.17*s,.17*s,z,x],[y+.28*s,.22*s,.22*s,z,x],[y+.3*s,0,0,z,x]],14);
    m.ring(cream,x,y+.27*s,z,.203*s,.035*s,true,16,6);
    m.tube(wood,[[x,y+.28*s,z],[x,y+.68*s,z]],.034*s,8);
    for(let i=0;i<5;i++){
        const a=i*2.4;
        leaf(m,x+.16*s*Math.cos(a),y+(.52+i*.025)*s,z+.16*s*Math.sin(a),i%2?green:mint,.58*s);
    }
}
function window(m:ClayMesh,x:number,y:number,z:number,w:number,h:number){
    m.box(wood,x,y,z,w+.13,h+.13,.095,.05,2);
    m.box(sky,x,y,z+.064,w,h,.045,.035,2);
    m.box(ivory,x,y,z+.095,.065,h,.035,.02);
    m.box(ivory,x,y,z+.095,w,.062,.035,.02);
    m.box(0xe7f0dd,x-w*.24,y+h*.25,z+.098,w*.22,.07,.015,.022);
    m.box(cream,x,y-h/2-.08,z+.085,w+.22,.14,.21,.04);
}
function wall(m:ClayMesh,c:number=cream,w=3.75,h=2.35){
    m.box(c,0,h*.5+.26,-1.3,w,h,.19,.105,3);
    m.box(ivory,0,h+.31,-1.29,w+.08,.125,.25,.045,2);
    m.box(wood,0,.365,-1.17,w,.13,.055,.02);
}
function packet(m:ClayMesh,x:number,y:number,z:number,s=1,c=butter){
    m.box(c,x,y+.26*s,z,.55*s,.52*s,.41*s,.075*s,3);
    m.box(cream,x,y+.475*s,z,.53*s,.12*s,.43*s,.045*s);
    m.tube(wood,[[x-.13*s,y+.505*s,z],[x-.13*s,y+.65*s,z],[x+.13*s,y+.65*s,z],[x+.13*s,y+.505*s,z]],.028*s,8);
    m.ball(ivory,x,y+.27*s,z+.216*s,.21*s,.19*s,.024*s,12);
    m.box(terra,x,y+.275*s,z+.23*s,.10*s,.035*s,.018*s,.01);
}
function parcel(m:ClayMesh,x:number,y:number,z:number,s=1){
    m.box(0xe0aa6f,x,y+.19*s,z,.59*s,.38*s,.52*s,.065*s,2);
    m.box(cream,x,y+.195*s,z,.105*s,.39*s,.53*s,.02*s);
    m.box(ivory,x+.18*s,y+.23*s,z+.264*s,.15*s,.10*s,.02*s,.014);
    for(let i=0;i<4;i++)m.box(ink,x+.13*s+i*.026*s,y+.23*s,z+.278*s,.011*s,.066*s,.012*s);
}
function phone(m:ClayMesh,x:number,y:number,z:number,s=1,tint=teal){
    m.box(ink,x,y+.43*s,z,.46*s,.86*s,.10*s,.065*s,3);
    m.box(0xe9f1db,x,y+.43*s,z+.055*s,.39*s,.68*s,.026*s,.045*s);
    m.box(tint,x,y+.63*s,z+.073*s,.33*s,.21*s,.017*s,.035*s);
    for(let i=0;i<3;i++)m.box(0xb5c7ba,x-.045*s,y+(.43-i*.081)*s,z+.073*s,.24*s,.025*s,.012*s,.009*s);
    m.ball(ivory,x,y+.125*s,z+.08*s,.07*s,.052*s,.012*s,10);
}
function badge(m:ClayMesh,x:number,y:number,z:number,check=true,s=1){
    m.ball(check?teal:butter,x,y,z,.45*s,.45*s,.14*s,20);
    if(check)m.tube(ivory,[[x-.11*s,y,z+.065*s],[x-.025*s,y-.075*s,z+.08*s],[x+.13*s,y+.115*s,z+.065*s]],.035*s,10);
    else{
        m.box(ink,x,y+.035*s,z+.076*s,.047*s,.15*s,.026*s,.019*s);
        m.ball(ink,x,y-.085*s,z+.081*s,.056*s,.056*s,.022*s,12);
    }
}
function backRider(m:ClayMesh,s=1){
    // Hood, helmet, hair and back patch only, no human facial geometry.
    m.ball(blue,-.15*s,.23*s,0,.27*s,.46*s,.3*s,12);
    m.ball(blue,.15*s,.23*s,0,.27*s,.46*s,.3*s,12);
    for(const x of [-.15,.15])m.box(ink,x*s,.07*s,-.03*s,.28*s,.13*s,.36*s,.055*s);
    m.ball(honey,0,.69*s,0,.62*s,.72*s,.44*s,16);
    m.ball(butter,0,.76*s,.06*s,.62*s,.62*s,.44*s,16);
    for(const x of [-.32,.32])m.ball(butter,x*s,.67*s,0,.23*s,.48*s,.25*s,12);
    m.ball(wood,0,1.035*s,-.02*s,.29*s,.26*s,.29*s,14);
    m.ball(ink,0,1.24*s,-.05*s,.57*s,.49*s,.51*s,16);
    m.ball(butter,0,1.31*s,-.035*s,.645*s,.57*s,.62*s,20);
    m.ball(honey,0,1.31*s,.265*s,.235*s,.18*s,.035*s,16);
    m.box(ivory,0,.73*s,.285*s,.27*s,.12*s,.028*s,.02*s);
    m.ball(terra,0,1.215*s,.27*s,.13*s,.07*s,.025*s,12);
}
function backPerson(m:ClayMesh,c:number=blue,s=1){
    for(const x of [-.14,.14]){
        m.ball(ink,x*s,.23*s,0,.255*s,.47*s,.255*s,12);
        m.box(ink,x*s,.065*s,-.025*s,.24*s,.125*s,.30*s,.045*s);
    }
    m.ball(c,0,.66*s,0,.57*s,.68*s,.43*s,16);
    for(const x of [-.3,.3])m.ball(c,x*s,.62*s,0,.19*s,.48*s,.24*s,12);
    m.ball(tan,0,1.055*s,0,.29*s,.27*s,.29*s,14);
    m.ball(ink,0,1.22*s,.045*s,.48*s,.48*s,.42*s,16);
}
function tiltedTree(m:ClayMesh,tilt:number,color:number=green,s=1){
    m.tube(wood,[[0,0,0],[.12*tilt*s,.42*s,.025*s],[.32*tilt*s,.88*s,-.10*s],[.43*tilt*s,1.15*s,0]],
        [.095*s,.093*s,.07*s,.045*s],10);
    m.tube(wood,[[.24*tilt*s,.74*s,0],[.48*tilt*s,.83*s,-.25*s]],.044*s,8);
    for(let i=0;i<5;i++){
        const a=i*2.4;
        m.ball(i%2?mint:color,.43*tilt*s+Math.cos(a)*.19*s,1.18*s+Math.sin(a)*.13*s,.10*s+Math.sin(a)*.22*s,.68*s,.62*s,.64*s,14);
    }
    m.ring(tan,0,.025*s,0,.23*s,.034*s,true,16,7);
}
function bowl(m:ClayMesh,s=1,soup=true){
    m.lathe(ivory,[[0,0,0],[.03*s,.26*s,.26*s],[.13*s,.35*s,.35*s],[.39*s,.56*s,.56*s],[.48*s,.6*s,.6*s],
        [.51*s,.59*s,.59*s],[.49*s,.53*s,.53*s],[.36*s,.45*s,.45*s]],28);
    m.ring(terra,0,.485*s,0,.568*s,.034*s,true,28,8);
    m.ball(0xe58138,0,.396*s,0,1.01*s,.12*s,1.01*s,20);
    if(soup)for(let i=0;i<9;i++){
        const a=i*2.4,r=(.19+i%3*.107)*s;
        m.ball([butter,cream,0x9eb35b,coral][i%4],Math.cos(a)*r,.465*s,Math.sin(a)*r,.18*s,.10*s,.145*s,12);
    }
    m.box(terra,0,.25*s,.4*s,.19*s,.09*s,.055*s,.04*s);
}
function tea(m:ClayMesh,s=1){
    m.lathe(0xdca66b,[[0,0,0],[.04*s,.3*s,.3*s],[.18*s,.32*s,.32*s],[.8*s,.42*s,.42*s],[.89*s,.43*s,.43*s],[.9*s,0,0]],24);
    m.lathe(cream,[[.255*s,.321*s,.321*s],[.3*s,.33*s,.33*s],[.5*s,.365*s,.365*s],[.54*s,.377*s,.377*s]],24);
    m.ball(terra,0,.4*s,.357*s,.245*s,.21*s,.03*s,14);
    m.tube(teal,[[.12*s,.85*s,-.05*s],[.17*s,1.20*s,-.035*s],[.28*s,1.39*s,-.04*s]],.047*s,10);
    m.ring(ivory,0,.9*s,0,.405*s,.044*s,true,28,8);
    m.ball(0xffe1a9,0,.915*s,0,.83*s,.10*s,.83*s,24);
    for(let i=0;i<7;i++){
        const a=i*2.4,r=.21*s;
        m.ball(0x73524c,Math.cos(a)*r,.11*s,.27*s+Math.sin(a)*.07*s,.095*s,.09*s,.09*s,10);
    }
}
function table(m:ClayMesh,x:number,y:number,z:number,w=1.8,d=1.0){
    m.box(wood,x,y,z,w,.12,d,.075,3);
    for(const a of [-1,1])for(const b of [-1,1])m.box(tan,x+a*(w/2-.15),y*.5,z+b*(d/2-.11),.13,y-.08,.13,.034);
}
function goose(m:ClayMesh){
    m.ball(ivory,0,.42,-.05,.63,.5,.85,18);
    m.ball(cream,-.23,.45,-.08,.25,.36,.56,14);
    m.ball(cream,.23,.45,-.08,.25,.36,.56,14);
    m.tube(ivory,[[0,.44,.24],[0,.64,.29],[.02,.89,.32],[.07,1.05,.34]],[.19,.14,.12,.135],12);
    m.ball(ivory,.07,1.07,.42,.42,.39,.40,18);
    m.ball(honey,.06,1.01,.655,.24,.105,.29,16);
    for(const x of [-.14,.14]) {
        m.ball(honey,x,.09,.06,.25,.10,.34,14);
        m.tube(honey,[[x,.14,.03],[x,.34,.01]],.04,8);
        m.ball(ink,x+.05,1.105,.535,.055,.06,.045,10);
    }
}
function cat(m:ClayMesh,standing:boolean){
    const h=standing?.40:.235,c=0xe6984d;
    m.ball(c,0,h,0,.70,.43,.82,18);
    m.ball(cream,0,h+.04,.295,.50,.29,.37,14);
    m.ball(c,0,h+.24,.34,.57,.44,.47,18);
    for(const x of [-.19,.19]){
        m.lathe(c,[[h+.36,.12,.11,.34,x],[h+.57,.074,.067,.32,x],[h+.67,0,0,.31,x]],12);
        for(const z of [-.24,.23]) m.ball(cream,x,standing?.13:.075,z,.22,standing?.24:.12,.29,12);
    }
    m.tube(c,[[.24,h,-.30],[.44,h+.12,-.41],[.52,h+.37,-.33],[.40,h+.47,-.24]],[.073,.066,.057,.046],10);
    for(let i=0;i<3;i++)m.tube(0xbb713f,[[-.23,h+.14,-.22+i*.16],[0,h+.225,-.22+i*.16],[.23,h+.14,-.22+i*.16]],.028,9);
    m.ball(ink,-.14,h+.28,.54,.067,.057,.025,10);m.ball(ink,.14,h+.28,.54,.067,.057,.025,10);
    m.ball(coral,0,h+.18,.565,.08,.052,.03,10);
}
function door(m:ClayMesh,x:number,c:number,z=-1.14){
    m.box(c,x,1.09,z,1.04,1.74,.13,.065,3);
    m.box(wood,x,1.08,z+.09,.83,1.56,.065,.043,2);
    m.box(cream,x,1.16,z+.131,.65,1.15,.024,.036,2);
    m.box(tan,x,1.16,z+.152,.55,1.05,.017,.03);
    m.ball(honey,x+.31,.96,z+.185,.094,.094,.079,14);
    m.box(ivory,x,1.823,z+.137,.41,.20,.038,.035);
}
function doorPlate(m:ClayMesh,x:number,kind:number){
    const z=-.968,y=1.83;
    m.box(ivory,x,y,z,.55,.23,.035,.035,3);
    // Small raised numerals, built entirely out of rounded strokes.
    const characters=kind===0?'101':kind===1?'101A':'101甲';
    const width=characters.length*.096;
    const seg=(glyph:string,l:number)=>{
        const rod=(a:number,b:number,c:number,d:number)=>m.tube(ink,[[l+a,y+b,z+.027],[l+c,y+d,z+.027]],.0095,7);
        if(glyph==='1'){rod(.017,-.062,.017,.062);rod(-.012,.040,.017,.062);return;}
        if(glyph==='0'){rod(-.029,.057,.029,.057);rod(.029,.057,.029,-.057);rod(.029,-.057,-.029,-.057);rod(-.029,-.057,-.029,.057);return;}
        if(glyph==='A'){rod(-.034,-.062,0,.066);rod(0,.066,.034,-.062);rod(-.02,-.018,.02,-.018);return;}
        // 甲: box, internal division, vertical stem.
        rod(-.036,.064,.036,.064);rod(.036,.064,.036,-.032);
        rod(.036,-.032,-.036,-.032);rod(-.036,-.032,-.036,.064);
        rod(-.036,.015,.036,.015);rod(0,.064,0,-.070);
    };
    [...characters].forEach((c,i)=>seg(c,x-width/2+(i+.5)*.096));
}
function lane(m:ClayMesh, color=0x8da7a3){
    floor(m,color,0,0,4.1,2.9);
    for(const x of [-1.87,1.87])m.box(cream,x,.286,0,.18,.03,2.79,.02);
    for(let z=-1.05;z<=1.15;z+=.6)m.box(ivory,0,.29,z,.056,.024,.29,.009);
}
function levelBar(m:ClayMesh,s=1){
    m.box(0xe7ba42,0,0,0,1.48*s,.28*s,.27*s,.055*s,3);
    m.box(ink,0,.014*s,.144*s,.61*s,.155*s,.024*s,.032*s);
    m.box(light,0,.014*s,.161*s,.51*s,.111*s,.018*s,.04*s);
    m.ball(0x7ca34c,0,.014*s,.176*s,.12*s,.081*s,.020*s,14);
    for(let x of [-.105,.105])m.box(ink,x*s,.015*s,.19*s,.022*s,.12*s,.014*s);
}
function gift(m:ClayMesh,x:number,y:number,z:number,s=1,c=rose){
    m.box(c,x,y+.23*s,z,.62*s,.46*s,.57*s,.053*s,3);
    m.box(c,x,y+.46*s,z,.67*s,.12*s,.62*s,.031*s,2);
    m.box(cream,x,y+.24*s,z,.10*s,.50*s,.59*s,.018*s);
    m.box(cream,x,y+.46*s,z,.66*s,.12*s,.1*s,.016*s);
    for(const k of [-1,1])m.tube(cream,[[x,y+.52*s,z],[x+k*.19*s,y+.70*s,z],[x+k*.24*s,y+.55*s,z],[x,y+.52*s,z]],.028*s,10);
}
function cake(m:ClayMesh){
    m.lathe(terra,[[0,0,0],[.025,.61,.61],[.075,.61,.61],[.095,0,0]],24);
    m.lathe(rose,[[.08,0,0],[.1,.52,.52],[.42,.52,.52],[.47,0,0]],24);
    m.lathe(ivory,[[.38,.525,.525],[.47,.55,.55],[.52,.49,.49],[.525,0,0]],24);
    for(let i=0;i<10;i++){
        const a=i*Math.PI*2/10;
        m.ball(cream,.49*Math.cos(a),.39,.49*Math.sin(a),.14,.17,.14,12);
        m.ball(coral,.35*Math.cos(a),.55,.35*Math.sin(a),.16,.14,.16,12);
    }
    for(const x of [-.23,0,.23]){
        m.tube(butter,[[x,.53,0],[x,.81,0]],.031,10);
        m.ball(coral,x,.845,0,.075,.13,.075,12);
    }
}
function note(m:ClayMesh,x:number,y:number,z:number,c=cream){
    m.box(c,x,y,z,.58,.76,.055,.045,3);
    m.box(tan,x,y+.22,z+.04,.34,.052,.022,.018);
    for(let i=0;i<4;i++)m.box(ink,x-.055,y+.08-i*.10,z+.04,.32-i%2*.043,.025,.016,.009);
}

export const EVENT_STAGE_IDS=Array.from({length:15},(_,i)=>'E'+String(i+1).padStart(2,'0'));
export function buildEventStage(id:string,reveal:boolean):EventStage {
    if(!EVENT_STAGE_IDS.includes(id)&&!['COLLISION_BOX','COLLISION_DUCK'].includes(id))throw Error('unknown encounter '+id);
    const m=new ClayMesh(),actors:EventActor[]=[];
    const actor:ActorBuilder=(key,x,y,z,motion,amplitude,speed,draw,axis,yaw,phase)=>{
        const mesh=new ClayMesh();draw(mesh);
        actors.push({key,mesh,x,y,z,motion,amplitude,speed,axis,yaw,phase});
    };
    platform(m);
    switch(id){
        case 'COLLISION_BOX': {
            floor(m,0xa5b7af);m.box(0xe8d6b7,0,.287,-1.06,4.06,.12,.58,.05,3);
            for(const x of [-1.45,-.45,.55,1.55])m.box(ivory,x,.289,.12,.48,.018,.075,.02);
            actor('rider',-1.18,.30,.46,'bob',.018,1.5,v=>backRider(v,.88),undefined,-24);
            actor('bag',-.33,.30,.81,'sway',2,1.35,v=>packet(v,0,0,0,1.05),'z');
            actor('carton',.83,.29,-.15,'sway',reveal?1.1:5.2,1.3,v=>{
                // Hollow carton, bent lid flaps, packing tape and a shipping label.
                v.box(0xbf8d59,0,.065,0,1.04,.13,.86,.045,3);
                for(const x of [-.47,.47])v.box(0xe3b37b,x,.39,0,.11,.67,.86,.036,3);
                for(const z of [-.39,.39])v.box(0xd8a26a,0,.39,z,1.03,.67,.10,.035,3);
                for(const x of [-.69,.69])v.box(0xe8bd87,x,.73,0,.43,.07,.86,.03,3);
                v.box(ivory,.21,.49,.452,.32,.17,.02,.024);
                for(let i=0;i<6;i++)v.box(ink,.10+i*.043,.49,.468,.018,.104,.01,.004);
                parcel(v,0,.13,0,.80);
            },'z',-16);
            for(let i=0;i<3;i++)actor('looseBox'+i,.48+i*.48,.29,reveal?.54:.88-i*.49,'bob',.026,1.1+i*.2,v=>parcel(v,0,0,0,.53+i*.12),undefined,19*i);
            actor('response',1.43,1.76,-.55,'bob',.075,1.7,v=>badge(v,0,0,0,reveal,1.04));
            break;
        }
        case 'COLLISION_DUCK': {
            floor(m,0x9eb4af);m.box(0xe8d6b7,0,.29,-.82,4.05,.10,.91,.06,3);
            m.box(mint,0,.36,-1.27,4.05,.15,.39,.065,3);plant(m,-1.55,.42,-1.15,.60);
            actor('rider',-1.23,.30,.49,'bob',.018,1.5,v=>backRider(v,.91),undefined,-22);
            actor('bag',-.38,.30,.86,'sway',1.8,1.2,v=>packet(v,0,0,0,1.04),'z');
            actor('duck',reveal?1.32:.72,.30,reveal?-.56:.28,'slide',reveal?.23:.10,1.8,v=>{
                const c=ivory;v.ball(c,0,.40,-.05,.87,.72,1.04,24);
                for(const x of [-1,1]){
                    v.ball(cream,x*.33,.47,-.16,.30,.41,.69,18);
                    v.ball(honey,x*.18,.10,.09,.25,.14,.35,16);
                    v.ball(ink,x*.19,.89,.48,.067,.075,.064,14);
                }
                v.ball(c,0,.78,.28,.54,.54,.51,24);
                v.ball(honey,0,.72,.56,.38,.14,.32,20);
                v.ball(c,0,.53,-.51,.32,.33,.29,18);
            },'x',reveal?51:-20);
            actor('response',1.29,1.71,-.58,'bob',.075,1.7,v=>badge(v,0,0,0,reveal,1.04));
            if(reveal){m.ball(0xd7a654,1.50,.34,.62,.58,.17,.58,20);m.ball(0xcce9ee,1.50,.43,.62,.41,.028,.41,20)}
            break;
        }
        case 'E01': { // Wrong tree directions, then the address marker.
            floor(m,0xd0e1ad);m.box(0xe6d6b8,0,.286,.46,3.15,.028,.66,.09);
            for(let i=0;i<3;i++)actor('tree'+i,(i-1)*1.36,.29,-.64,'sway',2.4+i*.4,.7+i*.1,v=>tiltedTree(v,i===1?-1:1,i===1?mint:green,.89),'z');
            m.box(wood,-.65,.73,.78,1.25,.86,.12,.07,3);
            m.box(ivory,-.65,.75,.85,1.11,.70,.055,.035);
            m.tube(teal,[[-1.06,.53,.887],[-.81,.67,.89],[-.95,.86,.89],[-.65,.94,.89],[-.37,.8,.89],[-.46,.55,.89]],.033,9);
            for(let j=0;j<3;j++)m.ball(coral,-.97+j*.33,1.01-j%2*.21,.9,.08,.09,.039,10);
            actor('rider',1.13,.29,.65,'bob',.017,1.7,v=>backRider(v,.86),undefined,-14);
            actor('address',-.03,1.38,.51,'bob',.062,2.3,v=>{badge(v,0,0,0,reveal,.86);v.box(wood,0,-.33,0,.065,.31,.055,.02)},'y');
            break;
        }
        case 'E02': { // Lobby doors and moving two panels (not just a background decal).
            floor(m,light);wall(m,0xc5d9cf);
            m.box(wood,0,1.38,-1.10,2.45,2.12,.19,.10,3);
            m.box(ink,0,1.32,-.98,2.12,1.93,.13,.07,3);
            for(const x of [-1,1])actor('door'+x,x*(reveal?.79:.47),1.32,-.85,'slide',reveal?.015:.31,1.2,v=>{
                v.box(0xa7c3b8,0,0,0,.94,1.88,.14,.05,3);
                v.box(ivory,-.18,.45,.078,.055,1.08,.025,.012);
                v.box(0x759e9f,0,-.57,.082,.78,.52,.02,.025);
            },'x',undefined,x<0?Math.PI:0);
            m.box(ink,0,2.53,-.87,.73,.25,.13,.04);
            m.ball(butter,-.21,2.53,-.78,.10,.10,.035,12);
            m.tube(ivory,[[.0,2.45,-.77],[.0,2.59,-.77],[.12,2.51,-.77]],.035,8);
            m.box(ink,1.49,1.25,-.99,.22,.54,.07,.04);
            m.ball(teal,1.49,1.31,-.94,.13,.13,.04,12);
            plant(m,-1.65,.29,-.02,.75);
            actor('courier',-.62,.29,.63,'bob',.018,1.6,v=>backRider(v,.88),undefined,0);
            actor('takeaway',.76,.29,.73,'bob',.027,1.7,v=>packet(v,0,0,0,1.14));
            break;
        }
        case 'E03': { // Steady soup showcase and floating steam.
            floor(m,0xf3dbb4);table(m,0,.83,-.08,2.5,1.60);
            actor('soup',0,.91,-.07,'sway',reveal?1.4:4.2,1.35,v=>bowl(v,1.42),'z');
            for(let i=0;i<3;i++)actor('steam'+i,-.38+i*.37,1.89,-.04,'bob',.095+i*.025,1.1+i*.18,v=>v.tube(cream,[[0,-.22,0],[.10,-.065,0],[-.08,.12,0],[.05,.30,0]],.041,10),'y');
            m.tube(wood,[[1.27,.95,.73],[.75,.95,-.05]],.048,12);
            m.ball(wood,.65,.95,-.16,.29,.055,.41,12);
            actor('soupSeal',-1.56,.78,.61,'bob',.045,1.8,v=>badge(v,0,0,0,reveal,1.03));
            break;
        }
        case 'E04': { // Counter, robot order console and the very small breakfast.
            floor(m,0xd9e5c6);table(m,0,.66,-.06,3.10,1.62);
            actor('terminal',.60,.72,-.36,'sway',1.8,1.5,v=>{
                v.box(sky,0,.48,0,1.37,.94,.21,.12,3);
                v.box(ink,0,.49,.13,1.20,.75,.035,.08);
                v.box(0xd7ead2,0,.49,.154,1.07,.62,.018,.055);
                for(let i=0;i<4;i++)v.box(i%2?teal:blue,-.07,.68-.11*i,.17,.67-i%2*.14,.049,.015,.014);
                v.tube(blue,[[0,.01,0],[0,-.04,0]],.14,10);
                v.box(slate,0,-.02,0,.71,.11,.37,.06);
            },'z');
            actor('receipt',-.98,.80,-.15,'sway',reveal?5:13,1.2,v=>{
                for(let i=0;i<(reveal?1:3);i++)note(v,.03*i,.44+i*.16,-.05*i,i%2?ivory:cream);
            },'z');
            m.ball(cream,-.34,.825,.56,.56,.09,.49,16);
            m.ball(0xf7d7ad,-.34,.96,.56,.43,.29,.42,20);
            for(let i=0;i<5;i++)m.tube(tan,[[-.34,.99,.56],[-.34+.11*Math.sin(i*1.26),1.052,.56+.11*Math.cos(i*1.26)]],.012,7);
            actor('confirm',1.5,1.67,.15,'bob',.07,1.8,v=>badge(v,0,0,0,reveal,.91));
            break;
        }
        case 'E05': { // Full signal booth + lifting barrier.
            lane(m);m.box(cream,-1.4,1.03,-.74,.96,1.54,.94,.12,3);window(m,-1.4,1.19,-.221,.61,.62);
            m.box(terra,-1.4,1.82,-.74,1.16,.17,1.12,.07,3);
            m.box(wood,-1.09,.57,-.221,.26,.56,.045,.03);
            m.box(0xe7d8a8,-.62,.78,.38,.24,.95,.29,.07,3);
            m.ball(teal,-.61,1.22,.39,.21,.21,.18,16);
            actor('barrier',-.59,1.195,.38,'sway',reveal?4:22,1.35,v=>{
                // Hinge at origin; vector points across right traffic lane. Reveal is open.
                const a=reveal?1.18:.12;
                for(let j=0;j<10;j++){
                    const p=j*.178,q=(j+1)*.178;
                    v.tube(j%2?ivory:coral,[[p*Math.cos(a),p*Math.sin(a),0],[q*Math.cos(a),q*Math.sin(a),0]],.062,12);
                }
            },'z');
            actor('rider',.68,.29,.99,'bob',.014,1.7,v=>backRider(v,.77));
            actor('gateCode',1.57,.94,-.61,'bob',.04,1.5,v=>phone(v,0,0,0,.95,reveal?teal:terra));
            break;
        }
        case 'E06': { // Goose walking safely across marked lane.
            lane(m,0x9aada2);
            for(let i=0;i<5;i++)m.box(ivory,0,.287,-.24+i*.16,3.38,.025,.086,.012);
            actor('goose',reveal?.78:-.2,.29,.14,'slide',.43,.75,goose,'x',reveal?68:23);
            actor('courier',-1.28,.29,1.02,'bob',.018,1.6,v=>backRider(v,.81));
            plant(m,1.78,.29,-1.05,.75);
            actor('gooseRespect',1.41,1.55,-.28,'bob',.04,1.4,v=>badge(v,0,0,0,reveal,.85));
            break;
        }
        case 'E07': { // Meeting room with takeaway left outside, through window.
            floor(m,0xf1ddbd);wall(m,0xd2dfcc);
            window(m,-.52,1.53,-1.17,2.02,1.35);
            m.box(slate,1.14,1.21,-1.16,.70,1.84,.12,.07);
            m.box(cream,1.14,1.39,-1.08,.53,.91,.04,.04);
            m.ball(butter,1.37,1.10,-1.07,.08,.08,.05);
            table(m,0,.69,-.13,2.5,.88);
            m.box(ink,.3,.78,-.25,.60,.07,.48,.04);
            m.box(sky,.3,1.05,-.43,.60,.48,.08,.05);
            for(let i=0;i<2;i++)actor('colleague'+i,-.77+i*1.25,.29,-.65,'bob',.018,1.2+i*.2,v=>backPerson(v,i?teal:blue,.70),undefined,160);
            actor('delivery',1.25,.29,.92,'bob',.025,1.5,v=>packet(v,0,0,0,1.12));
            actor('quiet',-.95,1.06,.82,'bob',.036,1.6,v=>phone(v,0,0,0,.83,reveal?teal:blue));
            break;
        }
        case 'E08': { // Signal + crossing; no reward for running the light.
            lane(m,0x839a99);
            for(let i=0;i<7;i++)m.box(ivory,-1.56+i*.52,.29,-.38,.28,.025,.72,.027);
            m.tube(slate,[[1.37,.28,-.52],[1.37,2.25,-.52]],.062,12);
            m.box(ink,1.37,1.94,-.52,.43,1.06,.33,.095,3);
            const lamps=[0xd83e3b,0xd3b66b,0x3eb176];
            for(let i=0;i<3;i++){
                const active=reveal?i===2:i===0;
                m.ball(active?lamps[i]:0x737a72,1.37,2.25-i*.31,-.34,.25,.25,.092,16);
                if(active)actor('signalPulse',1.37,2.25-i*.31,-.28,'bob',.008,2.0,v=>v.ball(lamps[i],0,0,0,.12,.12,.033,12));
            }
            actor('pedestrian',-.7,.29,-.38,'slide',.40,.7,v=>backPerson(v,rose,.82),'x',-90);
            actor('waiting',.14,.29,1.02,'bob',.013,1.7,v=>backRider(v,.87));
            break;
        }
        case 'E09': { // Cat manager at the doormat.
            floor(m,0xecd2ac);wall(m,0xf1d4ab,3.75,2.2);
            door(m,0.30,blue);m.box(terra,.30,.29,-.25,1.56,.045,1.07,.09,3);
            for(let i=0;i<4;i++)m.box(cream,.30,.32,-.62+i*.24,1.33,.025,.057,.025);
            actor('cat',reveal?.77:.32,.33,reveal?-.56:-.19,'bob',reveal?.047:.016,1.8,v=>cat(v,reveal),undefined,reveal?140:22);
            plant(m,-1.32,.29,-.5,1.10);
            actor('safeParcel',-1.14,.29,.72,'bob',.02,1.4,v=>parcel(v,0,0,0,1.10));
            break;
        }
        case 'E10': { // Large full cup plus real animated spirit level.
            floor(m,0xd9e5c8);table(m,0,.76,-.10,2.71,1.65);
            actor('milkTea',0,.86,-.14,'sway',reveal?1.3:6.2,1.5,v=>tea(v,1.27),'z');
            actor('levelTest',0,1.21,.94,'sway',reveal?.4:3,1.5,v=>levelBar(v,1.21),'z');
            m.box(cream,-1.18,.85,-.10,.37,.08,.55,.045);
            actor('iceSticker',1.38,1.58,-.02,'bob',.055,1.8,v=>{
                v.ball(sky,0,0,0,.45,.45,.10,18);v.tube(ivory,[[-.10,-.1,.059],[.1,.1,.059]],.026,8);
                v.tube(ivory,[[-.10,.10,.059],[.1,-.10,.059]],.026,8);
            });
            break;
        }
        case 'E11': { // Three "departments" with one person and three pairs of glasses.
            floor(m,0xe5dfc7);wall(m,0xc9daca);
            table(m,0,.86,-.07,2.82,1.18);
            actor('employee',.1,.29,-.76,'bob',.025,1.7,v=>backPerson(v,blue,.85),undefined,0);
            const cols=[terra,teal,blue];
            for(let i=0;i<3;i++){
                m.box(cols[i],-1.02+i*1.02,.95,.36,.77,.14,.32,.04,3);
                actor('glasses'+i,-1.02+i*1.02,1.08,.40,'sway',6,1.2+i*.2,v=>{
                    for(const x of [-.11,.11]){
                        v.ball(ink,x,0,0,.22,.17,.055,14);
                        v.ball(sky,x,0,.032,.166,.117,.024,14);
                    }
                    v.tube(ink,[[-.028,0,0],[.03,0,0]],.025,8);
                },'z');
                m.tube(ivory,[[-1.27+i*1.02,.97,.53],[-.77+i*1.02,.97,.53]],.022,8);
            }
            actor('oneOrder',.06,.29,1.03,'bob',.025,1.4,v=>packet(v,0,0,0,1.18));
            if(reveal)actor('oneApproval',.15,1.78,.22,'bob',.045,1.5,v=>badge(v,0,0,0,true,.91));
            break;
        }
        case 'E12': { // Three bump strips, steady cup on a little rolling service tray.
            lane(m,0x9dacaa);
            for(let i=0;i<3;i++) {
                m.box(ink,0,.325,-.77+i*.58,3.1,.12,.33,.055,3);
                for(let j=0;j<8;j++)m.box(j%2?honey:ink,-1.35+j*.385,.39,-.77+i*.58,.365,.056,.28,.035);
            }
            actor('tray',0,.48,reveal?-.4:.35,'slide',.30,.88,v=>{
                v.box(teal,0,0,0,.98,.12,.83,.08,3);
                for(const x of [-.38,.38])for(const z of [-.28,.28])v.ball(ink,x,-.12,z,.21,.25,.25,12);
                tea(v,.8);
            },'z');
            for(let i=0;i<3;i++)actor('music'+i,-1.45+i*.42,1.64+i*.18,-.18,'bob',.055+i*.015,1.15+i*.16,v=>{
                v.ball([terra,teal,butter][i],0,-.13,0,.21,.16,.12,14);
                v.tube([terra,teal,butter][i],[[.09,-.13,0],[.09,.26,0],[.22,.18,0]],.043,9);
            });
            break;
        }
        case 'E13': { // Actual distinct three-frame door puzzle.
            floor(m,0xe6d3b0);wall(m,0xe5d6bb,3.97,2.12);
            const cols=[ivory,ink,blue];
            for(let i=0;i<3;i++){
                const x=(i-1)*1.27;door(m,x,cols[i]);
                doorPlate(m,x,i);
            }
            actor('lens',reveal?1.25:.20,1.38,-.32,'sway',reveal?2.4:10,1.1,v=>{
                v.ring(teal,0,0,0,.30,.065,false,24,10);
                // ClayMesh ring default yz plane, so rotate into camera plane.
                for(let k=0;k<v.positions.length;k+=3){const x=v.positions[k],z=v.positions[k+2];v.positions[k]=-z;v.positions[k+2]=x;const nx=v.normals[k],nz=v.normals[k+2];v.normals[k]=-nz;v.normals[k+2]=nx}
                v.tube(wood,[[.23,-.23,0],[.48,-.53,.01]],.063,12);
            },'z');
            actor('courier',-1.24,.29,.93,'bob',.015,1.7,v=>backRider(v,.81));
            break;
        }
        case 'E14': { // Moving umbrella roof, little falling rain beads with visible depth.
            floor(m,0xabcbd1);m.ball(sky,-1.20,.292,.62,.92,.025,.76,20);m.ball(sky,.99,.293,.67,1.21,.025,.79,20);
            for(let i=0;i<6;i++)actor('rain'+i,[-1.65,1.68,-1.05,1.26,.1,-.35][i],1.87+i%2*.29,[-.34,-.2,.60,.54,-.98,1.14][i],'bob',.22,.98+i*.14,v=>v.ball(0x72adc8,0,0,0,.065,.18,.065,10),'y');
            actor('umbrella',0,.34,.01,'sway',reveal?1.8:4.3,1.25,v=>{
                v.tube(wood,[[0,.17,0],[0,1.77,0]],.041,10);
                v.tube(wood,[[0,.18,0],[0,.05,.04],[.15,.05,.08]],.045,10);
                const radius=reveal?1.38:1.12;
                v.lathe(terra,[[1.51,radius,radius],[1.64,radius*.95,radius*.95],[1.84,radius*.71,radius*.71],[1.98,radius*.38,radius*.38],[2.03,0,0]],32);
                v.ring(cream,0,1.51,0,radius,.034,true,32,8);
                for(let i=0;i<8;i++){const a=i*Math.PI/4;v.tube(cream,[[0,2.034,0],[.59*radius*Math.cos(a),1.86,.59*radius*Math.sin(a)],[radius*Math.cos(a),1.52,radius*Math.sin(a)]],.02,8)}
            },'z');
            actor('courier',-.44,.29,.25,'bob',.011,1.2,v=>backRider(v,.82));
            actor('meal',.52,.29,.55,'bob',.027,1.5,v=>packet(v,0,0,0,.91));
            break;
        }
        case 'E15': { // Cake, parcel and party decorations, no human face.
            floor(m,0xf5dfc8);wall(m,0xe7b9a4,3.75,2.1);
            window(m,-.9,1.47,-1.1,1.29,1.12);
            for(let i=0;i<7;i++){
                const x=-1.68+i*.56,y=2.26-.13*Math.sin(i*Math.PI/6);
                m.tube(cream,[[x-.27,y+.02,-1.12],[x+.27,y+.02,-1.12]],.022,7);
                m.box([butter,teal,rose][i%3],x,y-.10,-1.10,.23,.20,.035,.03);
            }
            table(m,.48,.84,-.07,1.78,1.0);
            actor('cake',.48,.91,-.08,'spin',reveal?7:3,1,cake,'y');
            for(let i=0;i<3;i++)actor('balloon'+i,-1.51+i*.28,1.65+i%2*.26,-.25,'bob',.060,1.1+i*.3,v=>{
                v.ball([rose,butter,mint][i],0,0,0,.40,.50,.38,18);
                v.tube(wood,[[0,-.26,0],[-.05,-.52,0],[.03,-.78,.01]],.015,7);
                v.ball(ivory,-.105,.12,.16,.055,.09,.024,10);
            });
            gift(m,-1.03,.29,.83,.92,teal);gift(m,1.48,.29,.80,.8,rose);
            break;
        }
    }
    return {base:m,actors};
}
