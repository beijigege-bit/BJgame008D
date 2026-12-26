import {ClayMesh} from './ClayMesh';
import type {Point} from './ClayMesh';

export const LANE=1.55;
export const BLOCK=12;
export const BLOCKS=6;
const frequency=2*Math.PI/(BLOCK*BLOCKS);
const amplitude=2.15;

// Coordinates are tied to absolute route distance, independent of camera and frame time.
// The curve and its tangent match exactly where the last block meets the first.
export function route(at:number) {
    const yaw=Math.atan(amplitude*frequency*Math.sin(frequency*at));
    return {x:amplitude*(Math.cos(frequency*at)-1),yaw,sin:Math.sin(yaw),cos:Math.cos(yaw)};
}

function place(m:ClayMesh,origin:number,start=0,anchor?:number) {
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

function avenue(m:ClayMesh,shade:ClayMesh,index:number) {
    // Short strips keep the pavement and paint aligned along the bend.
    for(let i=0;i<12;i++){
        const z=i-5.5;
        const steps=4;
        for(let j=0;j<steps;j++){
            const v=z-.5+(j+.5)/steps;
            m.box(0x827d7c,-5.75,-.071,v,6.5,.14,1/steps);
            m.box(0x76a6a5,0,-.07,v,5,.14,1/steps);
            m.box(ivory,-3.065,.002,v,.095,.013,1/steps);
            for(const s of sides) m.box(white,s*2.44,.003,v,.12,.01,1/steps);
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
    for(let z=-5;z<6;z+=2){
        const x=-2.766;
        m.tube(sun,[[x,0,z],[x,.059,z]],.146,12);
        m.tube(sun,[[x,.04,z],[x,.507,z]],[.089,.075]);
        m.tube(white,[[x,.364,z],[x,.469,z]],[.085,.08]);
        m.ball(sun,x,.512,z,.15,.135,.15,10);
        shade.shadow(x+.154,.012,z-.04,.72,.264,.32,-.086);
    }
    if(!m.distant) bikeStencil(m,[0,LANE,-LANE][index],2.15);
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

function compact(m:ClayMesh, shade:ClayMesh,x:number,z:number,paint:number) {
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
        for(const t of sides) {
            m.tube(dark,[[x+.641*s,.313,z+t*.983],[x+.895*s,.313,z+t*.983]],.31,18);
            m.ball(chrome,x+.886*s,.314,z+t*.983,.097,.352,.352);
        }
        m.ball(chrome,x+s*.589,.813,z+1.498,.32,.318,.203);
        m.ball(ivory,x+s*.589,.818,z+1.556,.25,.253,.156);
        m.ball(0xe97934,x+s*.618,.57,z+1.547,.108,.105,.096);
        m.ball(paint,x+s*.871,1.144,z+.512,.249,.159,.176);
        m.box(paint,x+s*.79,1.253,z-.176,.052,.567,.085);
    }
    m.ball(0xb3c5be,x-.27,1.382,z+.836,.371,.024,.014);
    shade.shadow(x+.318,.012,z,3.129,4.621,.48,-.34);
    shade.shadow(x,.013,z,2.261,3.685,.59);
    m.gloss=.08;
}

function corgi(m:ClayMesh,shade:ClayMesh,x:number,z:number){
    const tan=0xe39042, dark=0x382931;
    m.ball(tan,x,.532,z,.569,.495,.89,16);
    m.ball(white,x,.522,z+.264,.521,.499,.448,12);
    for(const s of sides){
        for(const t of sides) m.ball(white,x+s*.141,.31,z+t*.254,.149,.336,.181,10);
        m.lathe(tan,[[.86,.119,.102,z+.335,x+s*.177],[1.024,.086,.074,z+.327,x+s*.206],
            [1.178,0,0,z+.336,x+s*.25]],12);
        m.ball(0xf6ae80,x+s*.201,1.012,z+.393,.121,.184,.054);
    }
    m.ball(tan,x,.804,z+.337,.592,.512,.532,16);
    m.ball(white,x,.825,z+.543,.119,.353,.151);
    m.ball(white,x,.727,z+.546,.421,.245,.244);
    m.ball(dark,x,.776,z+.668,.123,.082,.071);
    for(const s of sides) m.ball(dark,x+s*.141,.849,z+.566,.06,.072,.054);
    m.ball(0xfb816a,x,.621,z+.638,.101,.158,.056);
    m.ball(white,x,.742,z-.384,.16,.192,.158);
    shade.shadow(x+.21,.159,z,1.326,1.51,.45,-.21);
}

export function block(index:number,distant=false) {
    const id=index%3, origin=index*BLOCK;
    const m=new ClayMesh(), shade=new ClayMesh();
    m.distant=distant;
    avenue(m,shade,id);
    place(m,origin);
    place(shade,origin);
    // Only the pavement follows the curve vertex by vertex. Place scenery as rigid objects.
    function prop(z:number,build:()=>void) {
        const solid=m.positions.length, shadow=shade.positions.length;
        build();
        place(m,origin,solid,z);
        place(shade,origin,shadow,z);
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
    if(id===2 && !distant) prop(2.417,()=>corgi(m,shade,3.336,2.417));
    prop(4.556,()=>lamp(m,shade,3.12,4.556,-1));
    if(!distant) prop(-3.217,()=>lamp(m,shade,-9.372,-3.217,1));
    const carZ=id===0?-9.01:1.138;
    prop(carZ,()=>compact(m,shade,id===1?-7.12:-4.292,carZ,[0x83bccc,0xffdfac,0xe98a66][id]));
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
    }else if(type==='goose'){
        for(const s of sides) m.ball(orange,s*.126,.085,.021,.189,.133,.31);
        m.ball(ivory,0,.409,-.058,.664,.557,.892,20);
        m.ball(white,.057,.443,-.148,.676,.384,.761,16);
        m.tube(ivory,[[0,.425,.136],[0,.598,.232],[-.071,.842,.245],[-.148,1.018,.242]],[.209,.144,.119,.138]);
        m.ball(white,-.16,1.058,.247,.431,.424,.427,20);
        m.ball(orange,-.244,1.007,.469,.231,.122,.341);
        for(const s of sides) m.ball(0x2d2222,-.208+s*.144,1.088,.365,.069,.075,.068);
    }else{
        m.box(0xe19b5b,0,.421,0,.989,.832,.836,.053);
        m.box(0xffd590,0,.426,0,.194,.84,.843,.024);
        m.box(ivory,.234,.586,.429,.312,.159,.021);
        for(let j=0;j<5;j++)m.box(iron,.146+j*.04,.59,.444,.015,.095,.01);
    }
    if(type!=='water') shade.shadow(.19,.029,-.04,1.79,1.332,.47,-.219);
    return {m,shade};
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
