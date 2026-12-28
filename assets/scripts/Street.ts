import {ClayMesh} from './ClayMesh';
import type {Point} from './ClayMesh';
import type {SceneTheme} from './RiderClimate';

// Three designated bicycle lanes; only open sections permit crossing into
// motor lanes as traffic violations; the farther lane is opposing traffic.
// Tighten the outer centers slightly to leave room for scooter mirrors and lean.
export const CYCLE_HALF_WIDTH=2.5;
export const LANE=1.40;
export const SIM_LANE=2.25;
export function limitLane(lane:number){return Number.isFinite(lane)?Math.max(0,Math.min(2,Math.round(lane))):1}
export function limitRideX(x:number){return Number.isFinite(x)?Math.max(-SIM_LANE,Math.min(SIM_LANE,x)):0}
export function simLaneX(lane:number){return (limitLane(lane)-1)*SIM_LANE}
export function worldLaneX(lane:number){return (limitLane(lane)-1)*LANE}
export function worldRideX(x:number){return limitRideX(x)*LANE/SIM_LANE}
export const MOTOR_LANE=-1;
export const MOTOR_WORLD_X=-4.3;
export const WRONG_LANE=-2;
export const WRONG_WORLD_X=-7.1;
export function limitTravelX(x:number){return Number.isFinite(x)?Math.max(-3*SIM_LANE,Math.min(SIM_LANE,x)):0}
export function travelSimX(lane:number){return lane===WRONG_LANE?-3*SIM_LANE:lane===MOTOR_LANE?-2*SIM_LANE:simLaneX(lane)}
export function travelWorldX(x:number){
    x=limitTravelX(x);
    return x>=-SIM_LANE?worldRideX(x):x>=-2*SIM_LANE?-LANE+(MOTOR_WORLD_X+LANE)*((-x-SIM_LANE)/SIM_LANE):MOTOR_WORLD_X+(WRONG_WORLD_X-MOTOR_WORLD_X)*((-x-2*SIM_LANE)/SIM_LANE);
}
export function travelSimFromWorld(x:number){
 return x>=-LANE?limitTravelX(x*SIM_LANE/LANE):x>=MOTOR_WORLD_X?-SIM_LANE-SIM_LANE*(-LANE-x)/(-LANE-MOTOR_WORLD_X):-2*SIM_LANE-SIM_LANE*(MOTOR_WORLD_X-x)/(MOTOR_WORLD_X-WRONG_WORLD_X);
}
export function motorRoadEnd(at:number){
    const span=BLOCK*BLOCKS,local=((at%span)+span)%span;
    return local>=18&&local<66?at+66-local:at;
}
/** Prevent the visual bike/scooter from leaning its wheel, mirrors or rider
 * across the painted edge while turning. Lean decreases toward either edge. */
export function ridingLean(x:number,lane:number,pilot:boolean){
    const edgeLimit=x< -LANE?7:Math.max(0,LANE-Math.abs(x))*10;
    const max=Math.min(pilot?18:11,edgeLimit);
    return Math.max(-max,Math.min(max,(x-(lane===WRONG_LANE?WRONG_WORLD_X:lane===MOTOR_LANE?MOTOR_WORLD_X:worldLaneX(lane)))*(pilot?15:10)));
}
export const BLOCK=12;
export const BLOCKS=6;
// Street tiles are centered at n*BLOCK. Two protected blocks then
// four open blocks repeat in both directions; the world scroll and
// its near/far meshes reuse this exact period. at is an absolute world distance
// (not order metres and not a recycled tile index).
export function roadSeparated(at:number):boolean {
    const tile=Math.floor((at+BLOCK/2)/BLOCK);
    return ((tile%BLOCKS)+BLOCKS)%BLOCKS < 2;
}
const frequency=2*Math.PI/(BLOCK*BLOCKS);
const amplitude=2.15;

// Coordinates are tied to absolute route distance, independent of camera and frame time.
// The curve and its tangent match exactly where the last block meets the first.
export function route(at:number) {
    const yaw=Math.atan(amplitude*frequency*Math.sin(frequency*at));
    return {x:amplitude*(Math.cos(frequency*at)-1),yaw,sin:Math.sin(yaw),cos:Math.cos(yaw)};
}

export function place(m:ClayMesh,origin:number,start=0,anchor?:number) {
    const p=m.positions,n=m.normals;
    const fixed=anchor===undefined?null:route(origin-anchor);
    for(let i=start;i<p.length;i+=3){
        const x=p[i],z=p[i+2],pivot=anchor??z;
        const {x:center,sin,cos}=fixed??route(origin-z);
        p[i]=center+x*cos+(z-pivot)*sin;
        p[i+2]=pivot-x*sin+(z-pivot)*cos;
        const nx=n[i],nz=n[i+2];
        n[i]=nx*cos+nz*sin;
        n[i+2]=-nx*sin+nz*cos;
    }
}
const ivory=0xfff1d6, white=0xfff9e9, iron=0x625956, sun=0xffbb28;
const leaves=[0x87b459,0xa3c762,0x739f58,0x95be60];
const walls=[0xffce98,0xe79774,0xffdc9e,0x98c8b2,0xe8b890,0xffce9c];
const trim=[0xf6885d,0x6cb098,0xf6ae43,0x5b988d,0xd87457,0xf18859];
const sides=[-1,1];

function bikeStencil(m:ClayMesh,x:number,z:number) {
    const y=.015;
    for(const s of sides) m.ring(white,x+s*.427,y,z,.222,.029,true,22,5);
    const seat:Point=[x-.162,y,z-.359], hub:Point=[x-.06,y,z], bars:Point=[x+.26,y,z-.427];
    m.tube(white,[[x-.427,y,z],seat,hub,[x-.427,y,z]],.032,6);
    m.tube(white,[hub,[x+.296,y,z-.313],[x-.142,y,z-.313]],.032,6);
    m.tube(white,[[x+.427,y,z],bars,[x+.398,y,z-.441]],.032,6);
    m.tube(white,[[x-.271,y,z-.401],[x-.048,y,z-.401]],.038,6);
}

function avenue(m:ClayMesh,shade:ClayMesh,index:number,separated:boolean,theme:SceneTheme='market') {
    const road=theme==='oldtown'?0x8e8a83:theme==='newtown'?0x697e89:theme==='countryside'?0x8e9280:0x827d7c;
    const cycle=theme==='oldtown'?0xc69b7c:theme==='newtown'?0x81b3c9:theme==='countryside'?0x8cbc8b:0x76a6a5;
    // Short strips keep the pavement and paint aligned along the bend.
    for(let i=0;i<12;i++){
        const z=i-5.5;
        const steps=4;
        for(let j=0;j<steps;j++){
            const v=z-.5+(j+.5)/steps;
            m.box(road,-5.75,-.071,v,6.5,.14,1/steps);
            m.box(cycle,0,-.07,v,CYCLE_HALF_WIDTH*2,.14,1/steps);
            // Solid edge and bollards where protected; dashed painted edge
            // on the open street, without a physical crossing obstacle.
            m.box(white,CYCLE_HALF_WIDTH-.06,.003,v,.12,.01,1/steps);
            if(separated||((i*steps+j)%12)<6)m.box(white,-CYCLE_HALF_WIDTH+.06,.003,v,.12,.01,1/steps);
            if(separated)m.box(ivory,-3.065,.002,v,.095,.013,1/steps);
        }
        for(const s of sides){
            if(i%3===0) m.box(0xa4ccc1,s*LANE/2,.002,z,.04,.009,.642);
            const curb=s===1?2.6:-8.9;
            m.box(0xd4bda4,curb+s*1.5,.022,z,3,.19,1);
            m.box(0xf0dabe,curb,.086,z,.204,.16,.99,.031,1);
            for(let j=0;j<3;j++) m.box((i+j+index)%4?0xeed6b8:0xe4c9ad,curb+s*(.526+j*.857),.128,z,.849,.042,.993);
        }
        if(i%3===0) m.box(white,-5.78,.003,z,.116,.012,1.28);
    }
    if(separated)for(let z=-5;z<6;z+=2){
        const x=-2.766;
        m.tube(sun,[[x,0,z],[x,.059,z]],.146,12);
        m.tube(sun,[[x,.04,z],[x,.507,z]],[.089,.075]);
        m.tube(white,[[x,.364,z],[x,.469,z]],[.085,.08]);
        m.ball(sun,x,.512,z,.15,.135,.15,10);
        shade.shadow(x+.154,.012,z-.04,.72,.264,.32,-.086);
    }
    if(!m.distant){bikeStencil(m,[0,LANE,-LANE][index],2.15);if(!separated)bikeStencil(m,0,-3.2)}
}

function shop(m:ClayMesh,shade:ClayMesh,z:number,id:number) {
    const x=5.31+(id%2)*.29, h=[5.63,6.46,5.01,7.26,6.4,5.2][id], accent=trim[id];
    m.box(walls[id],x+2.5,h/2,z,5,h,5.97,.104,1);
    m.box(0xb97f62,x+2.42,h-.152,z,5.18,.152,6);
    m.box(ivory,x+2.41,h+.025,z,5.32,.254,6.09,.072);
    m.box(ivory,x+2.45,2.817,z,5.23,.171,6,.038,1);
    m.box(0xc78258,x+1.16,h+.356,z-1.52,.71,.66,.81,.036,1);
    m.box(ivory,x+1.16,h+.688,z-1.52,.829,.143,.94,.036,1);
    for(const t of [-1.83,0,1.83]){
        const b=z+t, y=4.081;
        m.box(0xae7458,x-.018,y,b,.08,1.773,1.075);
        m.box(ivory,x-.067,y,b,.091,1.68,.985);
        m.box(0x73949b,x-.121,y,b,.026,1.482,.82);
        m.box(0x527179,x-.142,y+.421,b,.021,.569,.82);
        m.box(ivory,x-.173,y+.177,b,.068,.085,.84);
        m.box(ivory,x-.133,y+.877,b,.257,.193,1.14,.066);
        m.box(ivory,x-.133,y-.854,b,.291,.122,1.157,.04);
        if(t!==0 && id%3!==1){
            m.box(0xbb7046,x-.248,y-.779,b,.303,.273,.897,.062,1);
            for(let i=-1;i<=1;i++) m.ball(leaves[i+2],x-.289,y-.602,b+i*.267,.337,.367,.383,8);
        }
        if(h>6.2) {
            m.box(ivory,x-.05,5.57,b,.125,.803,.955);
            m.box(0x789295,x-.127,5.576,b,.04,.647,.79);
        }
    }
    for(const t of [.794,2.35,3.903]){
        m.box(ivory,x+t,4.081,z+2.986,1.036,1.695,.096);
        m.box(0x789296,x+t,4.081,z+3.043,.872,1.523,.039);
        m.box(ivory,x+t,4.211,z+3.071,.88,.077,.039);
    }
    m.box(0xb6774c,x-.105,1.331,z,.2,2.44,4.997);
    for(const t of [-1.593,0,1.593]){
        const door=t===0;
        m.box(ivory,x-.209,1.319,z+t,.094,2.283,1.447);
        m.box(0x34535d,x-.264,1.396,z+t,.042,1.932,1.294);
        m.box(0x59838a,x-.29,1.186,z+t,.023,1.431,1.294);
        m.box(0x81523e,x-.312,1.865,z+t,.092,.083,1.315);
        if(door){
            m.box(accent,x-.312,.594,z,.061,.727,1.282);
            m.tube(sun,[[x-.391,1.084,z+.469],[x-.391,1.424,z+.469]],.044);
        }else{
            m.box(ivory,x-.276,.47,z+t,.385,.132,1.508,.053,1);
            for(const s of sides) m.box(0xebaa72,x-.303,.73,z+t+s*.31,.139,.407,.471,.036,1);
            m.box(0x81523e,x-.355,1.17,z+t,.061,1.397,.051);
        }
    }
    const awning=2.49;
    for(let i=0;i<15;i++){
        const a=z+(i-7)*.34, c=i%2?ivory:accent;
        const start=m.positions.length;
        m.box(c,x-.616,awning,a,1.018,.118,.34);
        for(let j=start;j<m.positions.length;j+=3) m.positions[j+1]+=(m.positions[j]-x+.616)*.377;
        m.box(c,x-1.081,awning-.267,a,.124,.272,.34,.061,2);
        if(!m.distant) m.ball(c,x-1.081,awning-.387,a,.13,.204,.341,8);
    }
    shade.shadow(x-.226,.153,z,2.86,6.57,.44);
    if(m.distant) return;
    const pot=z+2.568;
    m.tube(0xd77f4c,[[x-.633,.154,pot],[x-.633,.624,pot]],[.211,.291],12);
    m.ring(0xf1a36e,x-.633,.579,pot,.274,.047,true,12,6);
    for(let i=0;i<5;i++) m.ball(leaves[i%4],x-.633+.137*Math.sin(i*2.5),.667+i*.064,pot+.141*Math.cos(i*2.5),.41,.352,.44,8);
    shade.shadow(x-.576,.16,pot,1.034,.738,.49);
}

function tree(m:ClayMesh, shade:ClayMesh, x:number,z:number,id:number){
    const h=2.49+id*.127;
    m.tube(0xac7251,[[x,.15,z],[x,.372,z],[x-.055,1.438,z],[x+.104,h,z]],[.245,.15,.11,.077],10);
    for(const s of sides)
        m.tube(0x966044,[[x,1.25,z],[x+s*.16,1.57,z+s*.282],[x+s*.266,h,z+s*.48]],[.116,.083,.041],7);
    m.tube(0xb88b64,[[x,.146,z],[x,.17,z]],.428,16);
    m.ring(0xffe2bd,x,.164,z,.436,.066,true,16,6);
    const first=m.positions.length;
    for(let i=0;i<8;i++){
        const a=i*2.4,r=i===0?0:.62;
        m.ball(leaves[(id+i)%4],x+r*Math.cos(a),h+(i===0?.76:.17*Math.sin(i*3.9)),z+r*Math.sin(a),
            i?1.303:1.81,i?1.541:1.964,i?1.313:1.803,16);
    }
    if(!m.distant) for(let i=0;i<12;i++){
        const a=i*2.385;
        m.ball(leaves[i%4],x+1.043*Math.cos(a),h+.574+.395*Math.sin(4*a),z+1.043*Math.sin(a),.42,.434,.462,8);
    }
    for(let i=0;i<8;i++) {
        const a=i*2.4, r=i===0?0:.62;
        m.occlude(x+r*Math.cos(a),h+(i===0?.76:.17*Math.sin(i*3.9)),z+r*Math.sin(a),i?.668:.872,.34,first);
    }
    shade.shadow(x,.161,z,1.178,1.076,.39);
    shade.shadow(x+1.18,.159,z-.406,3.162,2.744,.23,-.41);
}

function lamp(m:ClayMesh, shade:ClayMesh,x:number,z:number,dir:number) {
    const metal=0x766f70;
    m.tube(metal,[[x,.152,z],[x,.658,z]],[.151,.092]);
    m.tube(metal,[[x,.46,z],[x,3.461,z],[x+.122*dir,3.682,z],[x+.419*dir,3.843,z],[x+.906*dir,3.855,z]],.058);
    m.ball(metal,x+.908*dir,3.809,z,.596,.209,.266);
    m.ball(ivory,x+.913*dir,3.755,z,.496,.174,.231);
    shade.shadow(x,.157,z,.561,.48,.4);
}

function compact(m:ClayMesh, shade:ClayMesh,x:number,z:number,paint:number,kind:'compact'|'taxi'|'van'='compact') {
    const dark=0x413b3b, chrome=0xccc4b5;
    m.gloss=.36;
    m.box(dark,x,.36,z,1.56,.284,2.919,.275);
    m.box(paint,x,.674,z,1.73,.733,3.162,.353,4);
    m.box(paint,x,1.232,z-.204,1.569,.857,1.958,.388,4);
    m.box(0x526778,x,1.269,z-.17,1.592,.584,1.973,.276,4);
    m.box(paint,x,1.56,z-.17,1.494,.24,1.843,.352,4);
    m.box(0xadc0bc,x,1.424,z+.812,1.081,.054,.019);
    m.box(0x758f9b,x,1.302,z+.82,1.147,.274,.019,.008);
    m.box(chrome,x,1.074,z+1.179,.031,.053,.602);
    for(const s of sides) m.tube(iron,[[x+s*.506,1.124,z+.837],[x+s*.04,1.19,z+.837]],.014);
    m.box(paint,x,.932,z+.945,1.362,.312,1.135,.212,3);
    m.box(dark,x,.551,z+1.575,.865,.352,.135,.062);
    for(let i=0;i<4;i++) m.box(chrome,x,.44+i*.069,z+1.648,.796,.026,.044);
    m.box(chrome,x,.368,z+1.601,1.622,.12,.183,.057);
    m.box(ivory,x,.347,z+1.705,.398,.152,.03);
    for(const s of sides){
        m.ball(chrome,x+s*.589,.813,z+1.498,.32,.318,.203);
        m.ball(ivory,x+s*.589,.818,z+1.556,.25,.253,.156);
        m.ball(0xe97934,x+s*.618,.57,z+1.547,.108,.105,.096);
        m.ball(paint,x+s*.871,1.144,z+.512,.249,.159,.176);
        m.box(paint,x+s*.79,1.253,z-.176,.052,.567,.085);
    }
    m.ball(0xb3c5be,x-.27,1.382,z+.836,.371,.024,.014);
    for(const s of sides){
        m.ball(0xe95a45,x+s*.607,.735,z-1.51,.233,.24,.15,16);
        m.ball(0xffb16e,x+s*.605,.735,z-1.568,.139,.134,.033,12);
    }
    m.box(chrome,x,.405,z-1.60,1.58,.12,.15,.048);
    m.box(ivory,x,.423,z-1.691,.398,.145,.034,.025);
    if(kind==='taxi'){
        m.box(0xf7dc90,x,1.815,z-.22,.557,.208,.452,.096,3);
        m.box(0x477d7a,x,1.833,z+.019,.355,.096,.033,.012);
        for(const t of sides) m.box(0x477d7a,x+t*.838,.758,z,.035,.12,1.095,.012);
    }else if(kind==='van'){
        // Rounded light commercial delivery body, glazed cab and rear hinged doors.
        m.box(paint,x,1.286,z-.65,1.724,1.49,1.966,.21,4);
        m.box(ivory,x,1.99,z-.65,1.654,.116,1.867,.07,3);
        for(const t of sides){
            m.box(ivory,x+t*.864,1.357,z-.77,.039,.71,1.40,.06);
            m.box(0xe4b75c,x+t*.892,1.357,z-.77,.023,.42,.42,.035);
            m.box(0x6a968b,x+t*.896,1.357,z-.77,.015,.13,.34,.012);
            m.box(chrome,x+t*.874,1.076,z+.43,.034,.049,.197);
        }
        m.box(0x7c9b99,x,1.525,z-1.647,1.405,.615,.033,.082);
        m.box(ivory,x,1.22,z-1.668,1.417,.705,.024,.04);
        m.box(chrome,x,1.22,z-1.693,.035,.705,.025);
        for(const t of sides)m.box(iron,x+t*.13,1.11,z-1.711,.048,.195,.031,.012);
    }
    shade.shadow(x+.318,.012,z,3.129,4.621,.48,-.34);
    shade.shadow(x,.013,z,2.261,3.685,.59);
    m.gloss=.08;
}

/** Four roadside districts share only the driveable road design. Building
 * footprints, skylines and landmark silhouettes are separate authored meshes. */
function oldTown(m:ClayMesh,shade:ClayMesh,x:number,z:number,id:number,side:number){
    const h=2.8+(id%3)*.42,s=side,w=4.6,d=5.55;
    m.box([0xe1d2b7,0xdfa98f,0xe5cda7][id%3],x,h/2,z,w,h,d,.09,1);
    m.box(0x665d66,x,h+.12,z,w+.6,.24,d+.45,.08,1);
    for(let j=0;j<5;j++)m.box(0x5b6572+j*0x030202,x,h+.25+j*.22,z,w+.36-j*.75,.28,d+.33-j*.22,.07,1);
    for(const t of [-1.71,1.71]){
      m.box(0x784c3a,x-s*2.31,1.27,z+t,.09,1.89,1.12,.02);
      for(let q=-1;q<=1;q++)m.box(0xd0a775,x-s*2.38,1.27,z+t+q*.29,.07,1.74,.07);
      m.box(0xb48458,x-s*2.4,1.78,z+t,.08,.07,1.03);
    }
    m.box(0x8e6042,x-s*2.42,1.15,z,.13,2.3,1.34,.04,1);
    m.box(0xe2d4b7,x-s*2.5,2.16,z,.16,.22,2.18,.04);
    // Red lanterns and a little covered breakfast counter, set clear of sidewalk.
    if(!m.distant)for(const t of [-2.04,2.04]){
      m.tube(0x64513e,[[x-s*2.55,h,z+t],[x-s*2.55,h-.38,z+t]],.028,6);
      m.ball(0xd86a4a,x-s*2.55,h-.58,z+t,.48,.64,.48,10);
      m.box(0xd5ab65,x-s*2.55,h-.92,z+t,.21,.17,.21,.035);
    }
    if(id%2===0){
      const a=x-s*2.95;
      m.box(0xa8754f,a,1.02,z,.76,.16,1.85,.06,1);
      for(const t of [-.67,.67])m.box(0x996742,a,.53,z+t,.14,1.04,.14);
      for(const t of [-.51,0,.51])m.ball(0xf4dfbb,a,1.18,z+t,.38,.22,.35,8);
      m.box(0x9e8072,a,2.06,z,1.05,.13,2.05,.07,1);
    }
    shade.shadow(x,.112,z,6.2,5.7,.32);
}
function newTown(m:ClayMesh,shade:ClayMesh,x:number,z:number,id:number,side:number){
    const h=[8.4,11.2,6.8][id%3],s=side;
    m.box(0xa1bec5,x,h/2,z,4.75,h,5.25,.12,2);
    m.box(0xe3e5d6,x,h+.09,z,5.04,.3,5.52,.1,1);
    m.box(0x526e80,x,h+.31,z,2.45,.32,2.8,.05,1);
    for(let floor=1.38;floor<h-.35;floor+=1.24){
      m.box(0x527f92,x-s*2.39,floor,z,.08,.92,4.8,.03,1);
      m.box(0xb3d0d1,x-s*2.45,floor+.25,z,.06,.22,4.67);
      if(!m.distant)for(let k=-2;k<=2;k++)m.box(0xd2e6db,x-s*2.49,floor,z+k*.91,.07,.93,.065);
    }
    m.box(0x385b70,x-s*2.46,.92,z,.11,1.75,2.38,.06,1);
    m.box(0xf4f0dc,x-s*2.69,1.95,z,.92,.17,3.2,.07,1);
    m.box(0xa8c9cf,x-s*2.72,2.12,z,.78,.19,3.02,.07,1);
    // A light rail canopy / planted strip behind the curb, not in collision lanes.
    const a=x-s*3.07;
    m.box(0xdedde0,a,.29,z+1.77,.83,.57,1.15,.09,1);
    m.ball(0x537d6a,a,.83,z+1.77,.78,.72,.95,10);
    if(id%3===2)m.ring(0xe4aa58,a,1.53,z-1.4,.64,.1,false,20,8);
    shade.shadow(x,.11,z,6.2,5.66,.28);
}
function countryRoad(m:ClayMesh,shade:ClayMesh,x:number,z:number,id:number,side:number){
    const s=side;
    // Open green verges and long crop rows, with occasional low farm buildings.
    m.box(0x88a85b,x+s*2,.055,z,10.5,.12,5.93);
    for(let i=0;i<5;i++){
      const xx=x+s*(.15+i*1.04);
      m.box(i%2?0xbac978:0xa4bc60,xx,.12,z, .72,.12,5.74,.04,1);
      if(!m.distant)for(let j=-2;j<=2;j++)m.ball(0x6f9d46,xx,.19,z+j*.98,.24,.22,.35,6);
    }
    const xx=x-s*2.91;
    for(const t of [-2.4,0,2.4])m.box(0x9b8354,xx,.43,z+t,.17,.84,.19,.03);
    m.box(0xc1a474,xx,.64,z,.13,.13,5.2,.03);
    if(id%3===0){
      const a=x+s*3.2;
      m.box(0xe5cc9a,a,1.37,z,4.15,2.74,4.3,.09,1);
      for(let j=0;j<5;j++)m.box(0xa36649,a,2.72+j*.23,z,4.65-j*.76,.29,4.68,.07);
      m.box(0x745b43,a-s*2.13,1.11,z,.11,2.18,1.16,.03);
      m.box(0x6c9394,a-s*2.14,1.62,z+1.19,.08,.72,.84,.045);
    }else if(id%3===1){
      // Irrigation tower silhouette across the field.
      const a=x+s*3;
      m.tube(0xe4daca,[[a,0,z],[a,4.8,z]],[.23,.12],8);
      m.ball(0xd9d9cd,a,4.95,z,1.1,.8,1.1,10);
      m.tube(0xd9e5df,[[a,4.95,z-1.88],[a,4.95,z+1.88]],.11,6);
      m.tube(0xd9e5df,[[a,3.1,z],[a,6.8,z]],.11,6);
    }else{
      for(const t of [-1.2,1.2])m.ball(0xe2bc72,x+s*3, .65,z+t,1.3,1.3,1.3,10);
    }
}
export function block(index:number,distant=false,merge=false,theme:SceneTheme='market') {
    const id=index%3, origin=index*BLOCK;
    const m=new ClayMesh(), shade=new ClayMesh();
    m.distant=distant;
    avenue(m,shade,id,!merge&&roadSeparated(origin),theme);
    if(merge)for(const z of [-3,1]){
        // Motor-lane merge arrow is painted onto the same pavement (not a
        // collider). Point right across the open strip.
        m.box(sun,-4.05,.012,z,1.8,.012,.17);
        m.tube(sun,[[-3.82,.015,z-.47],[-3.12,.015,z],[-3.82,.015,z+.47]],.071,8);
    }
    place(m,origin);
    place(shade,origin);
    // Only the pavement follows the curve vertex by vertex. Place scenery as rigid objects.
    function prop(z:number,build:()=>void) {
        const solid=m.positions.length, shadow=shade.positions.length;
        build();
        place(m,origin,solid,z);
        place(shade,origin,shadow,z);
    }
    if(theme!=='market'){
        for(const s of sides)for(const dz of [-3,3])prop(dz,()=>{
            const x=s===1?8.45:-14.03;
            const variant=id*2+(dz>0?1:0)+(s<0?2:0);
            if(theme==='oldtown')oldTown(m,shade,x,dz,variant,s);
            else if(theme==='newtown')newTown(m,shade,x,dz,variant,s);
            else countryRoad(m,shade,x+(s===1?.8:-.8),dz,variant,s);
        });
        if(theme==='countryside'){
            if(id%3===0)prop(-1.65,()=>tree(m,shade,4.9,-1.65,id));
        }else{
            prop(-1.65,()=>tree(m,shade,3.8,-1.65,id));
            if(!distant)prop(2.935,()=>tree(m,shade,-9.73,2.935,id+1));
        }
        prop(4.556,()=>lamp(m,shade,3.12,4.556,-1));
        if(!distant)prop(-3.217,()=>lamp(m,shade,-9.372,-3.217,1));
        return {m,shade};
    }
    for(const s of sides) prop(s*3,()=>{
        shop(m,shade,3*s,id*2+(s===1?0:1));
        m.box(walls[id+1],-13,2.98,s*3,3.2,6,5.979,.08,1);
        m.box(ivory,-13,5.99,s*3,3.47,.241,6);
        m.box(0x749297,-11.364,1.425,s*3,.164,2.241,4.728);
        m.box(trim[id],-11.05,2.587,3*s,.826,.176,5.1);
        m.box(ivory,-11.25,2.857,3*s,.346,.135,5.98);
        for(const dz of [-1.8,0,1.8]){
            const z=3*s+dz;
            m.box(ivory,-11.37,4.222,z,.182,1.856,1.065);
            m.box(0x729399,-11.261,4.222,z,.048,1.636,.874);
            m.box(ivory,-11.201,4.432,z,.085,.094,.904);
            m.box(ivory,-11.24,3.338,z,.36,.142,1.237);
            m.box(ivory,-11.225,1.361,z+.69,.193,2.311,.076);
        }
    });
    const treeZ=-1.072-id*.67;
    prop(treeZ,()=>tree(m,shade,3.416,treeZ,id));
    if(!distant) prop(2.935,()=>tree(m,shade,-9.73,2.935,id+1));
    prop(4.556,()=>lamp(m,shade,3.12,4.556,-1));
    if(!distant) prop(-3.217,()=>lamp(m,shade,-9.372,-3.217,1));
    return {m,shade};
}

export function obstacle(type:string) {
    const m=new ClayMesh(), shade=new ClayMesh();
    const orange=0xff6822;
    if(type==='cone'){
        m.box(0xc34118,0,.062,0,.783,.106,.783,.079);
        m.box(orange,0,.117,0,.697,.071,.697,.062);
        for(let j=0;j<5;j++){
            const a=.146+j*.172, r=.319-j*.05;
            m.tube(j%2?white:orange,[[0,a,0],[0,a+.172,0]],[r,r-.05],24);
        }
        m.ball(orange,0,1.002,0,.143,.047,.143);
    }else if(type==='water'){
        m.gloss=.61;
        m.ball(0x4c96b8,0,.039,0,1.464,.069,1.496,24);
        m.ball(0x77bfdb,-.029,.064,-.015,1.23,.04,1.301,20);
        m.ball(white,-.237,.083,.185,.36,.012,.078);
        m.ball(white,-.394,.081,.053,.124,.02,.044);
    }else if(type==='bump'){
        m.box(iron,0,.093,0,1.536,.174,.64,.118);
        for(let j=-2;j<=2;j++) m.box(sun,j*.298,.098,0,.164,.188,.66,.074);
    }else if(type==='barrier'){
        // Rounded portable roadwork barricade with reflective stripes, feet and amber safety lamps.
        for(const x of [-.47,.47]){
            m.box(0x71564a,x,.11,0,.28,.18,.86,.075);
            m.box(0xe18a37,x,.52,0,.105,.81,.15,.04);
            m.ball(0xffe19b,x,.96,0,.185,.126,.185,14);
        }
        m.box(0xf4a53c,0,.54,0,1.25,.51,.19,.075,3);
        m.box(0xffedd3,0,.54,.105,1.13,.36,.022,.034);
        for(let i=-1;i<=1;i++)m.box(0xeb7133,i*.35,.54,.129,.17,.32,.026,.022);
        m.box(0x9e5c39,0,.31,.11,1.11,.06,.03,.018);
    }else if(type==='cart'){
        // Small soft-clay municipal maintenance trolley. Stays inside its marked closed lane.
        m.box(0x858e82,0,.18,0,1.12,.15,.91,.085,3);
        m.box(0xe6a248,0,.48,0,1.02,.57,.76,.13,4);
        m.box(0xffdc86,0,.78,0,1.09,.115,.8,.052,3);
        m.box(0xfdf3d9,0,.53,.395,.71,.28,.026,.055);
        for(let i=-1;i<=1;i++)m.box(0xe47831,i*.22,.53,.416,.11,.24,.024,.018);
        for(const x of [-.47,.47])for(const z of [-.32,.32]){
            m.ball(0x564b42,x,.145,z,.18,.24,.24,16);
            m.ball(0xb9ab91,x+(x<0?-.07:.07),.145,z,.045,.14,.14,12);
        }
        m.tube(0x87674d,[[0,.79,-.32],[0,1.05,-.32],[0,1.05,-.50]],.05);
        m.ball(0xffcb5b,0,1.06,.13,.22,.20,.22,18);
    }else if(type==='goose'){
        // Legacy route ID stays stable; the prop is a short-necked plump duck.
        for(const side of sides)m.ball(orange,side*.126,.087,.10,.20,.13,.30,16);
        m.ball(ivory,0,.38,-.06,.69,.56,.91,24);
        for(const side of sides)m.ball(white,side*.255,.46,-.14,.24,.32,.60,18);
        m.ball(ivory,0,.61,.24,.36,.37,.38,20);
        m.ball(white,0,.76,.27,.48,.47,.47,24);
        m.ball(orange,0,.69,.51,.34,.13,.31,20);
        for(const side of sides)m.ball(0x2d2222,side*.176,.80,.401,.068,.075,.062,14);
        m.ball(white,0,.48,-.49,.24,.26,.27,16);
    }else{
        m.box(0xe19b5b,0,.421,0,.989,.832,.836,.053);
        m.box(0xffd590,0,.426,0,.194,.84,.843,.024);
        m.box(ivory,.234,.586,.429,.312,.159,.021);
        for(let j=0;j<5;j++)m.box(iron,.146+j*.04,.59,.444,.015,.095,.01);
    }
    if(type!=='water') shade.shadow(.19,.029,-.04,1.79,1.332,.47,-.219);
    return {m,shade};
}

// Flat raised navigation chevrons stay within the safe lane and never block touch.
export function pilotMarker(slow:boolean){
    const m=new ClayMesh();m.gloss=.02;
    if(slow){
        m.box(0xfabf59,0,.031,0,1.31,.033,1.42,.11,3);
        for(let z=-.4;z<=.4;z+=.4)m.box(0xfff4d6,0,.057,z,1.05,.022,.12,.045,2);
    }else{
        m.box(0x4e9778,0,.032,0,1.13,.043,1.36,.14,3);
        m.box(0x9ce8be,0,.059,0,1.01,.025,1.24,.11,3);
        // Shaft and bevelled arrowhead orient towards negative-Z travel.
        m.box(0xfffae7,0,.081,.18,.16,.03,.51,.06,2);
        m.tube(0xfffae7,[[-.32,.09,-.08],[0,.09,-.48],[.32,.09,-.08]],.078,12);
    }
    return m;
}

export function parking(){
    const m=new ClayMesh();
    m.box(0x39b266,0,.041,0,1.512,.04,3.816,.142);
    for(const s of sides){
        m.box(white,s*.68,.069,0,.057,.017,3.68);
        m.box(white,0,.069,s*1.82,1.396,.017,.064);
    }
    m.box(0x369568,0,1.06,-1.68,1.245,1.242,.131,.152);
    m.box(white,-.221,1.049,-1.594,.148,.841,.059);
    m.box(white,.031,1.409,-1.594,.505,.138,.059);
    m.box(white,.239,1.209,-1.594,.139,.491,.059);
    m.box(white,.031,1.047,-1.594,.505,.123,.059);
    return m;
}

/** Models keep the accepted compact silhouette but their wheels are independently animated. */
export function trafficBody(kind:'compact'|'taxi'|'van',variant:number) {
    const m=new ClayMesh(),shade=new ClayMesh();
    const colors=kind==='van'?[0x8db4a8,0xeab980]:kind==='taxi'?[0xf6c457,0xffdfa0]:[0x83bccc,0xe98a66];
    compact(m,shade,0,0,colors[variant%2],kind);
    return {m,shade};
}
export function trafficWheel(){
    const m=new ClayMesh(), rubber=0x413b3b,chrome=0xccc4b5;
    m.ring(rubber,0,0,0,.244,.066,false,24,9);
    m.tube(0x625956,[[-.088,0,0],[.088,0,0]],.221,16);
    m.tube(chrome,[[-.112,0,0],[.112,0,0]],.156,16);
    for(const side of sides){
        m.ring(0xe5decf,side*.116,0,0,.159,.011,false,20,6);
        m.ball(chrome,side*.13,0,0,.044,.101,.101,10);
        for(let i=0;i<5;i++){const a=i*Math.PI*2/5;m.tube(0x7b746f,[[side*.126,.052*Math.cos(a),.052*Math.sin(a)],[side*.126,.139*Math.cos(a),.139*Math.sin(a)]],.013,6);}
    }
    return m;
}

/** Rounded, thick mint XP star. Its arrow is embossed on both faces; no coin silhouette. */
export function experienceStar(){
    const m=new ClayMesh(),outline:number[][]=[];
    for(let i=0;i<10;i++){
        const a=Math.PI/2+i*Math.PI/5,r=i%2===0?.37:.183;
        outline.push([r*Math.cos(a),r*Math.sin(a)]);
    }
    // Bezier-rounded corners: 3 points on each convex or concave turn.
    const points:number[][]=[];
    for(let i=0;i<10;i++){
        const a=outline[(i+9)%10],b=outline[i],c=outline[(i+1)%10];
        const p=[b[0]+(a[0]-b[0])*.17,b[1]+(a[1]-b[1])*.17],q=[b[0]+(c[0]-b[0])*.17,b[1]+(c[1]-b[1])*.17];
        points.push(p,[(p[0]+2*b[0]+q[0])/4,(p[1]+2*b[1]+q[1])/4],q);
    }
    const n=points.length, vertex=(x:number,y:number,z:number,nx:number,ny:number,nz:number,col:number,gloss=.18)=>{
        const l=Math.hypot(nx,ny,nz)||1;m.positions.push(x,y,z);m.normals.push(nx/l,ny/l,nz/l);
        m.colors.push(((col>>16)&255)/255,((col>>8)&255)/255,(col&255)/255,gloss);
    };
    for(const [scale,z,nz,col] of [[.85,-.12,-1,0x64c8b5],[1,-.064,-.24,0x339b96],[1,.064,.24,0x40aaa0],[.85,.12,1,0x8cdec9]]){
        for(const [x,y] of points){const l=Math.hypot(x,y)||1;vertex(x*scale,y*scale,z,.62*x/l,.62*y/l,nz,col)}
    }
    for(let ring=0;ring<3;ring++)for(let i=0;i<n;i++){
        const a=ring*n+i,b=ring*n+(i+1)%n,c=a+n,d=b+n;
        m.indices.push(a,b,d,a,d,c);
    }
    const back=m.positions.length/3;vertex(0,0,-.12,0,0,-1,0x64c8b5);
    const front=m.positions.length/3;vertex(0,0,.12,0,0,1,0x8cdec9);
    for(let i=0;i<n;i++){let j=(i+1)%n;m.indices.push(back,j,i,front,3*n+i,3*n+j)}
    m.gloss=.28;
    for(const side of [-1,1]){
        const z=.136*side;
        m.tube(0xfff9de,[[0,-.12,z],[0,.142,z]],.033,10);
        m.tube(0xfff9de,[[-.09,.047,z],[0,.142,z],[.09,.047,z]],.033,10);
    }
    return m;
}
export function experienceShadow(){const m=new ClayMesh();m.shadow(0,.019,0,.72,.54,.28);return m}

/** Roadside fixtures use native scene geometry; shared absolute incident anchor. */
export function trafficFixture(kind:string){
 const m=new ClayMesh();
 if(kind==='signal'||kind==='zebra'){
  // Marked crossing from sidewalk through the motor and cycle road; only
  // planned on an open road, never through flexible separator posts.
  for(let x=-8.55;x<2.45;x+=.85)m.box(0xfff7dd,x,.014,0,.50,.014,2.35,.025);
  m.box(0xfff7dd,-3.15,.016,2.9,10.7,.018,.16,.025);
  if(kind==='signal'){
   m.tube(0x414d53,[[3.15,.08,1.8],[3.15,2.92,1.8]],.115,12);
   m.box(0x26343d,3.15,2.8,1.8,.64,1.38,.39,.13,4);
   for(const y of [2.4,2.8,3.2])m.ball(0x4b5252,3.15,y,2.014,.34,.34,.12,12);
   m.box(0x343d42,3.15,3.48,1.99,.72,.12,.65,.06);
  }else{
   m.tube(0x67727a,[[2.92,.08,1.8],[2.92,2.16,1.8]],.073,10);
   m.box(0x3473a9,2.92,2.05,1.8,.74,.74,.09,.04);
   m.box(0xfff6e2,2.92,1.99,1.854,.49,.24,.014,.02);
   for(let x=-.18;x<=.18;x+=.12)m.box(0x3473a9,2.92+x,1.99,1.865,.04,.24,.014);
  }
 }else if(kind==='checkpoint'){
  for(const x of [2.95,3.75]){
   m.tube(0xeaa144,[[x,.01,0],[x,.07,0]],.21,12);
   m.tube(0xf3bb3a,[[x,.07,0],[x,.60,0]],.13,12);
   m.tube(0xffffff,[[x,.30,0],[x,.40,0]],.121,12);
  }
  m.tube(0x67727a,[[3.20,0,1],[3.20,2.05,1]],.082,10);
  m.box(0x3270a7,3.20,2.18,1,.91,.65,.08,.07);
  m.box(0xffffff,3.20,2.18,1.05,.68,.12,.022,.025);
  m.box(0xffffff,3.20,2.18,1.05,.12,.43,.022,.025);
 }else{
  // Caution paint at the approaching vehicle conflict point, not a wall.
  for(let x=-2.25;x<2.3;x+=.8){m.box(0xffcf56,x,.015,2.8,.45,.017,.16,.02)}
 }
 return m;
}
export function trafficSignalLamp(red:boolean){const m=new ClayMesh();m.ball(red?0xf04442:0x53d477,3.15,red?3.2:2.4,2.08,.34,.34,.16,16);return m}
export function trafficDoorLeaf(){const m=new ClayMesh();m.box(0xe8a35d,.62,.89,0,1.24,.72,.12,.09,3);m.box(0x638493,.62,1.39,0,1.12,.47,.105,.07,3);m.box(0xffe9be,.62,1.08,.07,.17,.055,.045,.025);return m}

/** Pure visual road gloss strips/puddles outside the playable lane centres.
 * Existing water obstacles remain separate, with exactly their original collisions. */
export function weatherWetTile(index:number){
 const m=new ClayMesh(),origin=index*BLOCK;
 m.gloss=.66;
 for(let j=0;j<5;j++){
  const z=-4.95+j*2.18,x=j%2?2.10:-2.10,dx=.28+(j%3)*.1;
  m.ball(0x6b9ea9,x,.009,z,dx,.004,1.14+(j%2)*.48,10);
  m.ball(0x9dbbc0,x,.014,z+.25,.08,.004,.45,6);
  m.ball(0x718e98,-7.96,.012,z, .36,.004,.92,8);
 }
 place(m,origin);
 return m;
}
export function weatherLampTile(index:number){
 const m=new ClayMesh(),origin=index*BLOCK;
 m.gloss=-.25;
 for(const [x,z,dir] of [[3.12,4.556,-1],[-9.372,-3.217,1]]){
  const from=m.positions.length;m.ball(0xffe6ab,x+.913*dir,3.735,z,.52,.18,.25,10);place(m,origin,from,z);
 }
 return m;
}
export function weatherLightPools(index:number){
 const m=new ClayMesh(),origin=index*BLOCK;
 for(const [x,z] of [[2.12,4.556],[-8.95,-3.217]]){
  const from=m.positions.length;
  // Tapered transparent coverage, with the warm color substituted for shadow paint.
  m.shadow(x,.023,z,2.7,3.4,.30);for(let i=from/3*4;i<m.colors.length;i+=4){m.colors[i]=1;m.colors[i+1]=.76;m.colors[i+2]=.33}
  place(m,origin,from,z);
 }
 return m;
}
export function weatherHeadlamps(){
 const m=new ClayMesh();m.gloss=-.25;
 for(const s of [-1,1]){
  m.ball(0xfff2c5,s*.589,.818,1.603,.28,.26,.12,10);
  m.ball(0xff9f74,s*.607,.735,-1.593,.17,.17,.08,10);
 }
 return m;
}
/** Only 4 shared meshes containing groups of streaks, no rain particle nodes. */
export function weatherRainGroup(seed:number,severe=false){
 const m=new ClayMesh();m.gloss=severe?.51:.38;
 let h=seed+13;
 const rand=()=>{h=Math.imul(h^h>>>15,1|h);h^=h+Math.imul(h^h>>>7,61|h);return ((h^h>>>14)>>>0)/4294967296};
 for(let j=0;j<(severe?52:28);j++){
  const x=(rand()-.5)*21,y=rand()*9,z=-2-rand()*26,len=(severe?.54:.32)+rand()*.42;
  m.tube(0xbcd4de,[[x,y,z],[x-len*.24,y+len,z+.13]],.016+rand()*.009,4);
 }
 return m;
}

/** Individually illuminated windows, matched to each district facade; no flat
 * screen overlay. Use the same absolute curve/anchor as each building. */
export function weatherWindowTile(index:number,theme:SceneTheme){
 const m=new ClayMesh(),origin=index*BLOCK,id=index%3;
 m.gloss=-.25;
 const warm=0xf9d68b;
 const prop=(z:number,fn:()=>void)=>{const start=m.positions.length;fn();place(m,origin,start,z)};
 if(theme==='market'){
  for(const s of sides)prop(s*3,()=>{
   const z=s*3,shopId=id*2+(s===1?0:1),x=5.31+(shopId%2)*.29;
   for(const t of [-1.83,1.83])if((shopId+(t>0?1:0))%3!==1)m.box(warm,x-.144,4.02,z+t,.035,1.22,.70);
   m.box(0xf3c977,x-.316,1.28,z,.02,1.76,1.15);
   for(const t of [-1.8,1.8])if((id+(t>0?1:0))%2===0)m.box(warm,-11.229,4.21,z+t,.045,1.04,.64);
  });
 }else for(const s of sides)for(const z of [-3,3])prop(z,()=>{
  const x=s===1?8.45:-14.03,variant=id*2+(z>0?1:0)+(s<0?2:0);
  if(theme==='oldtown'){
   for(const t of [-1.71,1.71])if((variant+(t>0?1:0))%3!==0)for(const k of [-.44,-.15,.15,.44])
    m.box(warm,x-s*2.395,1.23,z+t+k,.025,1.46,.115);
   for(const t of [-2.04,2.04]){
    const h=2.8+(variant%3)*.42;m.ball(0xff9162,x-s*2.55,h-.58,z+t,.42,.58,.42,8);
   }
  }else if(theme==='newtown'){
   const h=[8.4,11.2,6.8][variant%3];
   for(let floor=1.38,f=0;floor<h-.35;floor+=1.24,f++)for(let k=-2;k<=2;k++)
    if((variant+f*3+k+3)%4===0)m.box(warm,x-s*2.497,floor,z+k*.91,.026,.76,.67);
  }else if(variant%3===0){
   // Country facade follows countryRoad's shifted plot centre.
   const a=x+(s===1?.8:-.8)+s*3.2;
   m.box(warm,a-s*2.18,1.62,z+1.19,.027,.59,.70);
  }
 });
 // An empty rural overlay is still a tiny off-road warm lantern, not a lane object.
 if(!m.indices.length)m.ball(0xffdca3,18,.66,0,.12,.17,.12,6);
 return m;
}
export function weatherBusLights(school:boolean){
 const m=new ClayMesh(),z=school?2.18:2.94;m.gloss=-.25;
 for(const s of [-1,1]){
  m.ball(0xfff2c5,s*.71,.861,z+.077,.29,.17,.06,10);
  m.ball(0xff9f74,s*.71,.861,-z-.077,.29,.17,.06,10);
 }
 return m;
}
