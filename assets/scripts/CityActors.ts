import {ClayMesh} from './ClayMesh';
const cream=0xfff1d6,ink=0x625956,skin=0xffc496,denim=0x65828b;
const actors=[0xe89965,0x83bdad,0x83b2d0,0xc3a6bc,0xe6c075,0x93b08b];
const sides=[-1,1];

/** Pedestrians use a back-facing cap and blank/covered face, never painted portrait geometry. */
export function pedestrian(variant:number){
 const m=new ClayMesh(),c=actors[variant%actors.length],hair=[0x805f47,0x625956,0x836b5c][variant%3];
 m.lathe(c,[[.62,0,0],[.65,.18,.135],[.78,.218,.135],[1.02,.214,.13],[1.10,.14,.11],[1.13,0,0]],20);
 m.ball(skin,0,1.23,0,.22,.24,.22,14);
 m.ball(hair,0,1.40,.025,.397,.411,.398,16);
 // Knit cap or a brim and hair; face features intentionally omitted.
 if(variant%2===0){m.ball(c,0,1.535,.017,.433,.245,.414,16);m.ball(0xf8deb4,0,1.665,.025,.105,.105,.105)}
 else{m.ball(0xeee1c4,0,1.51,.01,.435,.235,.435,16);m.ball(0xeee1c4,0,1.483,-.175,.425,.066,.24,14);}
 m.box(0xc98148,0,.92,.177,.338,.424,.19,.079,3);
 m.box(0xf0be84,0,1.07,.257,.317,.134,.04,.032);
 for(const side of sides)m.tube(0x896346,[[side*.155,1.07,.133],[side*.171,.81,.22]],.028);
 return m
}
export function pedestrianLeg(){const m=new ClayMesh();m.tube(denim,[[0,0,0],[0,-.19,0],[0,-.5,.035]],.083,12);m.box(cream,0,-.535,-.047,.167,.105,.252,.051,3);m.box(ink,0,-.59,-.047,.172,.039,.254,.018);return m}
export function pedestrianArm(variant:number){const m=new ClayMesh(),c=actors[variant%actors.length];m.tube(c,[[0,0,0],[.025,-.17,0],[0,-.343,-.039]],.071,12);m.ball(skin,0,-.371,-.043,.139,.172,.131,12);return m}
export function pedestrianShade(){const m=new ClayMesh();m.shadow(0,.006,0,.65,.53,.38);return m}
export function dogBody(variant:number){
 const m=new ClayMesh(),tan=variant?0xd5b891:0xe39042;
 // head points toward local -z; no human face.
 m.ball(tan,0,.48,0,.569,.495,.89,16);
 m.ball(cream,0,.47,-.264,.521,.499,.448,12);
 m.ball(tan,0,.76,-.337,.592,.512,.532,16);
 m.ball(cream,0,.77,-.543,.119,.353,.151);
 m.ball(cream,0,.68,-.546,.421,.245,.244);
 m.ball(0x3f3533,0,.729,-.668,.123,.082,.071);
 for(const s of sides){m.ball(0x3f3533,s*.141,.80,-.566,.06,.072,.054);m.lathe(tan,[[.82,.119,.102,-.335,s*.177],[.984,.086,.074,-.327,s*.206],[1.138,0,0,-.336,s*.25]],12);m.ball(0xf6ae80,s*.201,.972,-.393,.121,.184,.054);}
 m.ring(0xd66d4a,0,.635,-.326,.211,.025,true,20,6);
 return m;
}
export function dogLeg(){const m=new ClayMesh();m.ball(cream,0,-.115,0,.149,.293,.181,10);return m}
export function dogTail(){const m=new ClayMesh();m.ball(cream,0,.08,.08,.155,.224,.168,12);m.ball(cream,0,.12,.14,.115,.15,.12,10);return m}
export function dogShade(){const m=new ClayMesh();m.shadow(.125,.006,0,1.18,1.40,.39,-.16);return m}
export function pinwheelStand(){const m=new ClayMesh();m.tube(0xe0b486,[[0,0,.67],[0,0,0],[0,.7,0]],.034,8);m.ball(0xffe5aa,0,.72,0,.127,.127,.112,12);return m}
export function pinwheelBlade(variant:number){
 const m=new ClayMesh(),pal=[0xf7b95d,0xd98760,0x9ac9b1,0xf3dfab];
 for(let i=0;i<4;i++){let a=i*Math.PI/2,dx=Math.sin(a),dy=Math.cos(a);const points:[[number,number,number],[number,number,number]]=[[dx*.107,dy*.107,0],[dx*.28-dy*.047,dy*.28+dx*.047,0]];m.tube(pal[(i+variant)%4],points,.064,12);m.ball(pal[(i+variant)%4],points[1][0],points[1][1],0,.16,.16,.033,10)}
 m.ball(0xf8dd99,0,0,-.025,.14,.14,.1,12);return m;
}
