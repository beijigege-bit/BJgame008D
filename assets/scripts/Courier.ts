import {ClayMesh} from './ClayMesh';
import type {Point} from './ClayMesh';

const honey=0xffb729, lemon=0xffd349, ink=0x3f3431, rubber=0x38343a, cream=0xfff3cf;
const denim=0x466585, silver=0xb4b3a8, steel=0x696164, skin=0xffc08e;
const sides=[-1,1];

export function wheel(bike:boolean) {
    const m=new ClayMesh(), r=bike?.43:.33, tyre=bike?.052:.095;
    m.ring(rubber,0,0,0,r-tyre,tyre,false,40,12);
    m.gloss=.36;
    const rim=r-tyre*2;
    m.ring(silver,0,0,0,rim,.029);
    m.tube(steel,[[-.125,0,0],[.125,0,0]],.062,16);
    if(!bike) m.tube(0x706865,[[-.054,0,0],[.054,0,0]],rim,28);
    for(const s of sides){
        m.ring(bike?cream:silver,s*(bike?.04:.065),0,0,rim+.034,.008);
        m.ball(silver,s*.095,0,0,.09,.19,.19);
    }
    const count=bike?14:6;
    for(let i=0;i<count;i++){
        const a=Math.PI*2*i/count;
        const y=rim*Math.sin(a),z=rim*Math.cos(a);
        if(bike) m.tube(0xd1c9bc,[[i%2?.04:-.04,0,0],[0,y,z]],.007,5);
        else m.tube(silver,[[-.065,y*.78,z*.78],[.065,y*.78,z*.78]],.022,8);
    }
    return m;
}

function bicycle(m:ClayMesh) {
    const crank:Point=[0,.46,-.06], stem:Point=[0,1.07,-.68], seat:Point=[0,1.1,.14];
    m.tube(honey,[crank,[0,.59,-.43],[0,.68,-.53],stem],.072);
    m.tube(silver,[crank,seat],.045);
    m.tube(0xffbf20,[[0,.57,-.04],[0,.92,.09]],.057);
    m.tube(steel,[stem,[0,1.32,-.62]],.041);
    m.ball(ink,0,1.09,.12,.45,.145,.54,20);
    for(const s of sides){
        const hub:Point=[s*.115,.43,.81];
        m.tube(silver,[seat,hub,crank],.03);
        m.tube(silver,[hub,[s*.18,.98,.94]],.024);
        m.tube(honey,[[s*.117,.43,-.81],[s*.092,.84,-.73],stem],.035);
        for(const f of [-1,1]){
            const arc:Point[]=[];
            for(let i=0;i<=14;i++){
                const a=(i-7)*.17;
                arc.push([s*.037,.43+.465*Math.cos(a),f*.81+.465*Math.sin(a)]);
            }
            m.tube(f===1?honey:0xe4e2ca,arc,.043);
        }
    }
    m.tube(0x958b76,[[.125,.46,-.06],[.125,.43,.8]],.064);
    m.tube(steel,[[-.09,.46,-.06],[.15,.46,-.06]],.115,20);
    m.box(steel,0,.984,.832,.55,.055,.64,.024);
    m.box(ink,0,.775,1.176,.165,.14,.085,.04);
    m.box(0xfe4e30,0,.79,1.217,.132,.094,.035,.017);
}

function bicycleCargo(m:ClayMesh){
    // Tied carry bag with a takeaway bowl and two loop handles.
    m.lathe(0xffe2a4,[[1,0,0,.84],[1.01,.247,.21,.84],[1.07,.296,.24,.84],
        [1.39,.321,.26,.83],[1.46,.29,.24,.83],[1.59,.095,.11,.85],[1.62,0,0,.85]]);
    for(const s of sides){
        const a=s*.065;
        m.tube(0xffefc3,[[0,1.58,.84+a],[-.13,1.7,.84+a],[-.11,1.78,.84+a],
            [0,1.805,.84+a],[.105,1.76,.84+a],[.12,1.7,.84+a],[0,1.58,.84+a]],.026);
    }
    m.ball(honey,0,1.59,.86,.18,.1,.18);
    m.ball(0xf08744,0,1.27,1.083,.27,.25,.038);
    paw(m,0,1.27,1.107,.85,cream);
}

function paw(m:ClayMesh,x:number,y:number,z:number,s:number,c:number) {
    m.ball(c,x,y-.03*s,z,.136*s,.098*s,.021);
    for(const f of [-1,0,1]) m.ball(c,x+.072*f*s,y+(.062-.023*Math.abs(f))*s,z,.055*s,.066*s,.022);
}

function scooter(m:ClayMesh,level:number) {
    const paint=[0,honey,0x4cbea5,0xfff4dc][level], trim=level===3?rubber:cream;
    m.gloss=.43;
    m.box(rubber,0,.514,.85,.26,.343,.68,.12);
    m.box(paint,0,.344,-.04,.64,.135,1.38,.18);
    m.box(ink,0,.41,-.16,.59,.061,.97,.15);
    // Swept leg shield and front fender.
    m.lathe(paint,[[.32,0,0,-.53],[.34,.27,.1,-.55],[.46,.35,.137,-.66],
        [.76,.396,.14,-.777],[1.08,.38,.111,-.745],[1.2,.305,.095,-.705],[1.22,0,0,-.705]]);
    m.ball(paint,0,.58,-.979,.43,.327,.9,20);
    m.tube(steel,[[0,.38,-.913],[0,1.32,-.64]],.084);
    m.ball(paint,0,1.303,-.681,.59,.29,.36,20);
    m.ball(silver,0,1.309,-.82,.347,.256,.15,20);
    m.ball(cream,0,1.31,-.859,.308,.228,.14,20);
    m.ball(ink,0,1.345,-.53,.306,.152,.082);
    m.ball(0x8ea6a0,0,1.366,-.514,.26,.119,.073);
    m.lathe(paint,[[.36,0,0,.536],[.38,.297,.62,.55],[.46,.388,.696,.548],
        [.595,.428,.69,.54],[.781,.394,.577,.509],[.895,.336,.474,.42],[.94,0,0,.42]],32);
    m.box(ink,0,.94,.309,.699,.181,.964,.286,5);
    m.box(0x745143,0,1,.309,.693,.121,.948,.285,5);
    m.box(steel,0,.987,.911,.83,.068,.7,.1);
    for(const s of sides){
        m.tube(silver,[[s*.142,.33,-.913],[s*.142,.676,-.798]],.044);
        m.ball(paint,s*.282,.596,.651,.37,.421,.91,20);
        m.ball(trim,s*.463,.62,.66,.014,.062,.4);
        m.ball(steel,s*.194,.297,.72,.18,.225,.793);
        m.ball(silver,s*.247,.286,.745,.15,.17,.624);
        m.ball(steel,s*.302,.286,.903,.069,.104,.104);
        m.ball(trim,s*.239,.562,1.11,.114,.079,.095);
    }
    m.box(0x863f2f,0,.622,1.209,.304,.174,.079,.038);
    m.box(0xff4032,0,.634,1.244,.255,.13,.06,.027);
    m.box(0xffac71,0,.664,1.276,.14,.019,.008);
    m.box(ink,0,.415,1.177,.239,.203,.068,.033);
    m.box(cream,0,.439,1.212,.197,.099,.014,.007);
    m.box(steel,0,.439,1.222,.125,.023,.01);
}

function scooterCargo(m:ClayMesh,level:number){
    // Layered insulated case with a soup viewing panel on the yellow scooter.
    const paint=[0,honey,0x4cbea5,0xfff4dc][level], trim=level===3?rubber:cream;
    const size=level===1?.86:.93, c=level===1?0xf08742:paint;
    m.box(steel,0,1.048,.925,size,.073,.714,.085);

    if(level===1){
        m.box(0xd75325,0,1.272,.925,.817,.382,.66,.084,4);
        m.box(0xff8833,0,1.461,.925,.823,.048,.666,.081,3);
        for(const side of sides) m.box(0xffdfb7,side*.436,1.348,.925,.014,.032,.505,.006);
        m.box(silver,0,1.084,.925,.863,.037,.704,.069);
        m.box(0xe4cdac,0,1.585,.925,.911,.038,.75,.073);
        m.box(0xb19f8c,0,1.564,1.3,.157,.092,.038,.016);
        m.box(0xffebcf,0,1.624,1.281,.654,.016,.014);
        return;
    }else{
        m.box(c,0,1.33,.925,size,.54,.71,.085,4);
        m.box(trim,0,1.298,.925,size+.012,.092,.724,.08);
        m.ball(ink,0,1.319,1.298,.346,.346,.059,20);
        paw(m,0,1.32,1.334,1.35,cream);
    }
    m.box(trim,0,1.56,.925,size+.046,.054,.758,.084);
    m.box(paint,0,1.62,.925,size+.066,.087,.772,.098,3);
    m.box(trim,0,1.662,.925,size-.048,.025,.666,.069);
    m.box(steel,0,1.559,1.314,.15,.11,.04,.019);
}

export function glass(){
    const g=new ClayMesh();
    g.gloss=.39;
    g.box(0xe8f6ff,0,1.34,.925,.86,.52,.71,.079,4);
    g.gloss=.58;
    g.box(0xeef7fd,0,1.643,.925,.902,.083,.753,.091,4);
    for(const s of sides){
        g.box(0xfff6e7,s*.373,1.337,1.271,.026,.422,.031,.009);
        g.box(0xfff6e7,s*.426,1.335,1.177,.022,.436,.038,.009);
    }
    return g;
}

export function chassis(level:number,withCargo=true) {
    const m=new ClayMesh();
    if(level===0) bicycle(m); else scooter(m,level);
    if(withCargo){if(level===0)bicycleCargo(m);else scooterCargo(m,level);if(level===1)soupPieces(m);}
    m.gloss=.28;
    m.tube(steel,[[-.53,1.351,-.515],[-.29,1.35,-.552],[0,1.3,-.64],[.29,1.35,-.552],[.53,1.351,-.515]],.036);
    for(const s of sides) {
        m.tube(ink,[[.345*s,1.35,-.535],[.581*s,1.35,-.515]],.053);
        m.ball(silver,s*.581,1.35,-.515,.04,.092,.092);
        if(level){
            m.tube(steel,[[s*.334,1.35,-.556],[s*.414,1.59,-.598],[s*.741,1.698,-.598]],.018);
            m.ball(ink,s*.758,1.712,-.6,.209,.216,.086,18);
            m.ball(0xb3cacf,s*.758,1.712,-.574,.183,.188,.068,18);
            m.ball(cream,s*.787,1.752,-.54,.071,.036,.012);
        }else if(s===1) m.ball(silver,.3,1.418,-.549,.145,.127,.145);
    }
    m.occlude(0,1.202,.086,.36);
    m.occlude(0,1.345,.925,.411);
    for(const s of sides) m.occlude(s*.29,.855,-.31,.205);
    return m;
}

export function jacket() {
    const m=new ClayMesh();
    m.ball(denim,0,1.153,.103,.609,.31,.492,20);
    m.lathe(0xe1921e,[[1.15,.286,.25,.084],[1.256,.316,.26,.077]]);
    m.lathe(honey,[[1.177,0,0,.086],[1.191,.301,.251,.086],[1.249,.347,.281,.08],
        [1.312,.34,.287,.066],[1.45,.318,.248,.008],[1.625,.37,.256,-.044],
        [1.701,.321,.234,-.055],[1.765,.17,.17,-.048],[1.78,0,0,-.043]],24);
    m.ball(skin,0,1.817,-.079,.351,.343,.344);
    for(const s of sides){
        const elbow:Point=[s*.465,1.371,-.198];
        m.tube(cream,[[s*.101,1.696,-.288],[s*.114,1.501,-.257]],.012);
        m.tube(honey,[[s*.272,1.603,-.041],[s*.386,1.552,-.077],elbow,
            [s*.47,1.342,-.257],[s*.467,1.354,-.435]],[.105,.143,.124,.118,.092],16);
        m.ball(honey,s*.352,1.566,-.068,.279,.278,.28,16);
        m.ball(honey,...elbow,.252,.255,.257,14);
        m.tube(0xe89519,[[s*.465,1.351,-.406],[s*.465,1.36,-.465]],.095);
        m.ball(skin,s*.465,1.378,-.515,.183,.183,.193,16);
        m.ball(skin,s*.399,1.389,-.549,.09,.113,.092);
    }
    // Folded hood, seam and opening.
    m.lathe(0xf1a11d,[[1.469,0,0,.27],[1.531,.213,.101,.239],[1.648,.324,.182,.146],
        [1.75,.353,.303,.028],[1.791,.294,.254,.012],[1.78,0,0,.012]]);
    m.ball(0x98552a,0,1.786,.005,.553,.136,.491);
    m.tube(0xffbd32,[[-.301,1.76,.119],[-.224,1.735,.287],[0,1.705,.357],[.224,1.735,.287],[.301,1.76,.119]],.036);
    m.occlude(0,2.125,-.088,.466,.52);
    m.occlude(0,1.68,.151,.238);
    m.occlude(0,1.401,.68,.336);
    for(const s of sides) m.occlude(s*.406,1.45,-.151,.169);
    return m;
}

export function helmet(panda:boolean) {
    const m=new ClayMesh(), shell=panda?cream:0xffbe15;
    m.ball(ink,0,1.994,-.083,.804,.429,.776,24);
    // Full-face opaque tinted shield: a silhouette and a soft studio reflection, never facial geometry.
    m.box(ink,0,2.047,-.423,.818,.618,.491,.231,6);
    m.gloss=.66;
    m.box(0x546d75,0,2.057,-.55,.715,.513,.308,.175,6);
    m.box(0x87a9a9,-.121,2.166,-.705,.319,.056,.027,.015,3);
    m.box(0xa0c5c2,-.173,2.089,-.708,.185,.026,.015,.006,2);
    m.gloss=.22;
    for(const s of sides)m.ball(0x625956,s*.353,2.04,-.403,.10,.177,.165,14);
    m.gloss=.55;
    m.lathe(shell,[[1.936,0,0,-.089],[1.946,.398,.395,-.089],[2.028,.477,.46,-.096],
        [2.191,.504,.486,-.112],[2.348,.477,.463,-.121],[2.483,.415,.412,-.129],
        [2.59,.298,.302,-.127],[2.652,.159,.17,-.127],[2.673,0,0,-.127]],36);
    m.lathe(ink,[[1.904,.369,.381,-.078],[1.936,.418,.416,-.083],[1.982,.454,.438,-.086]],32);
    if(!panda){
        const stripe:Point[]=[];
        for(const [y,z] of [[2.666,-.121],[2.652,.04],[2.59,.175],[2.483,.283],[2.348,.342],[2.191,.374],[2.085,.364]])
            stripe.push([0,y-.025,z-.043]);
        m.tube(0xffda65,stripe,.062,20);
    }
    m.gloss=.22;
    m.ball(shell,0,2.319,-.501,.864,.168,.44,24);
    m.tube(0x90562b,[[-.421,2.396,-.349],[0,2.423,-.603],[.421,2.396,-.349]],.048);
    for(const s of sides) {
        m.ball(0x9d5e2c,s*.183,2.435,-.574,.389,.271,.232,20);
        m.ball(0xffd088,s*.183,2.447,-.619,.342,.224,.188,20);
        m.gloss=.74;
        m.ball(0x4c4442,s*.183,2.453,-.643,.292,.18,.188,20);
        m.ball(0xfff0c8,s*.183+.056,2.493,-.726,.063,.031,.009);
        m.gloss=.22;
    }
    for(const s of sides) {
        if(panda) m.ball(rubber,s*.336,2.562,-.094,.332,.341,.238,20);
        else {
            m.lathe(shell,[[2.425,.173,.138,-.119,s*.287],[2.532,.143,.129,-.119,s*.3],
                [2.683,.072,.067,-.104,s*.362],[2.719,.036,.042,-.103,s*.384],[2.731,0,0,-.103,s*.392]]);
        }
        m.ball(ink,s*.466,2.104,-.248,.091,.278,.241,18);
        m.ball(steel,s*.495,2.101,-.245,.075,.217,.187,16);
        m.ball(silver,s*.514,2.1,-.246,.048,.13,.115);
    }
    m.ball(panda?ink:0xdc7a17,0,2.091,.385,.234,.134,.057,16);
    paw(m,0,2.096,.418,.63,cream);
    for(const s of sides) m.occlude(s*.326,2.545,-.116,.138,.47);
    m.occlude(0,1.733,-.04,.322);
    return m;
}

export function leg(upper:boolean) {
    const m=new ClayMesh();
    m.tube(denim,[[0,0,0],[0,-.14,0],[0,-.33,0],[0,-.425,0]],
        upper?[.127,.135,.119,.114]:[.113,.115,.099,.093],16);
    m.ball(denim,0,0,0,.234,.228,.236);
    if(!upper) m.tube(0x8da5b3,[[0,-.333,0],[0,-.41,0]],.103,16);
    return m;
}

export function sneaker(bike:boolean) {
    const m=new ClayMesh();
    m.box(cream,0,-.079,-.05,.229,.065,.393,.092,4);
    m.box(0x9e5936,0,-.022,-.05,.226,.115,.379,.092,4);
    m.ball(0xaa6944,0,.019,0,.219,.177,.246,16);
    m.ball(cream,0,-.034,-.198,.209,.115,.137);
    for(let i=0;i<3;i++) m.box(cream,0,.059-i*.015,-.069-i*.035,.145,.019,.019,.009);
    if(bike) m.box(ink,0,-.132,-.048,.21,.046,.146,.013);
    return m;
}

function soupPieces(m:ClayMesh){
        const food=[0xffedb3,0xf78c37,0x81b64a,0xffbe50];
        for(let i=0;i<22;i++){
            const a=i*2.4;
            m.ball(food[i%4],.334*Math.cos(a),1.479+.024*Math.sin(3*a),.925+.242*Math.sin(a),.113,.079,.099);
        }
        for(const side of sides) {
            for(let i=0;i<6;i++) m.ball(food[i%4],side*.407,1.2+(i%3)*.071,.72+i*.082,.024,.042,.082);
        }
        for(let i=0;i<9;i++)
            m.ball(food[i%4],.31*Math.cos(i*2.4),1.201+.175*(i%4)/3,1.254,.077,.049,.023);

}
export function cargo(level:number){const m=new ClayMesh();m.gloss=level ? .43 : .08;if(level===0)bicycleCargo(m);else scooterCargo(m,level);return m}
export function soup(){const m=new ClayMesh();soupPieces(m);for(let i=0;i<m.positions.length;i+=3){m.positions[i+1]-=1.32;m.positions[i+2]-=.925}return m}
export function propellerMount(){const m=new ClayMesh();m.ball(0xffc632,0,0,0,.215,.201,.265,16);m.ball(0xffd949,0,.117,-.064,.159,.16,.165,14);m.ball(0xf18c35,0,.095,-.154,.114,.049,.109,12);m.tube(steel,[[0,-.09,0],[0,-.215,0]],.027,9);return m}
export function propeller(){const m=new ClayMesh();for(let i=0;i<3;i++){const a=i*Math.PI*2/3;m.ball(i%2===0?0xffdb6b:0xf3a044,.122*Math.cos(a),.122*Math.sin(a),0,.144,.144,.036,12)}m.ball(cream,0,0,-.024,.106,.106,.082,12);return m}
