import {ClayMesh} from './ClayMesh';
import {BLOCK,LANE,place} from './Street';
import type {District} from './RoadTrip';
const cream=0xfff2d7,red=0xf06043,sun=0xffbc36,teal=0x318f89,ink=0x384759,wood=0xa46541;
const sides=[-1,1],greens=[0x76ac53,0x94c653,0xb7d860,0x579969];
function tree(m:ClayMesh,x:number,z:number,i:number,tall=false){
    const h=tall?2.5:1.95+(i%3)*.19;
    m.tube(wood,[[x,.1,z],[x+.06,1.3,z],[x,h,z]],[.17,.105,.063],9);
    for(const s of sides)m.tube(wood,[[x,1.18,z],[x+s*.43,h-.18,z+s*.17]],.064,7);
    if(tall)m.ball(greens[i%4],x,2.61,z,1.64,4.4,1.57,14);
    else for(let j=0;j<5;j++){
        const a=j*2.4;
        m.ball(greens[(i+j)%4],x+.52*Math.sin(a),h+(j===0?.8:j*.07),z+.49*Math.cos(a),1.55,1.66,1.48,12);
    }
    m.ball(0x73a04a,x,.29,z,1.14,.41,1.21,10);
}
function blooms(m:ClayMesh,x:number,z:number,i:number){
    for(let j=0;j<6;j++){
        const v=z+j*.39,h=.52+.18*Math.sin(j*8+i);
        m.ball(greens[(i+j)%4],x,h*.56,v,.64,h,.64,8);
        if(!m.distant){
            m.ball([sun,cream,0xff856b][(i+j)%3],x+.095*Math.sin(j),h+.058,v,.206,.195,.202,8);
            m.ball(cream,x-.11,h+.061,v+.099,.103,.12,.131,7);
        }
    }
}
function homes(m:ClayMesh,s:number,i:number){
    const x=s*7.84,z=.14,h=7.6+i%3*2.3,walls=[0xffcb97,0xffdfac,0xf7b185,0xffe2be];
    m.box(walls[i%4],x,h/2,z,4.5,h,8.37,.21,2);
    m.box(cream,x,h,z,4.8,.32,8.63,.112);
    m.box(0xd68257,x,h+.229,z,4.04,.206,7.83,.081);
    const face=s*5.565;
    m.box(0x487786,face,1.19,z,.161,2.3,1.81,.064);
    m.box(cream,face-s*.12,1.17,z,.129,2.2,.095);
    m.box(0xc56545,s*5.075,2.46,z,1.5,.28,2.63,.126);
    for(let j=0;j<3;j++)m.box(cream,s*5.072,2.481,z+(j-1)*.79,1.52,.294,.324,.079);
    for(let y=1.42;y<h-.54;y+=2.31){
        for(const u of [-2.729,0,2.729]){
            if(!u&&y<2)continue;
            m.box(cream,face,y,u,.19,1.708,1.691);
            m.box(0x688e99,face-s*.102,y,u,.046,1.494,1.492);
            m.box(cream,face-s*.136,y,u,.041,1.478,.074);
            m.box(cream,face-s*.206,y-.799,u,.527,.154,1.876);
            if(u&&y>2){
                m.box(0xdf8865,face-s*.315,y-.576,u,.428,.34,1.57,.061,1);
                for(let j=0;j<3;j++)m.ball(greens[(j+i)%4],face-s*.358,y-.319,u+.459*(j-1),.41,.413,.532,8);
            }
        }
    }
    // Building number sign and small parcel wall.
    const sign=face-s*.204;
    m.box(teal,sign,1.77,1.55,.103,.852,.72,.045);
    for(let j=0;j<1+i%3;j++)m.box(cream,sign-s*.062,1.776,1.55+.149*(j-i%3/2),.036,.39,.071);
    if(i%2===0){
        m.box(0x487d87,s*4.62,.99,-2.258,.683,1.74,2.122,.139);
        for(let j=0;j<4;j++)for(let n=0;n<3;n++){
            const v=-2.991+j*.49;
            m.box(n===1&&j===1?ink:j%2?sun:cream,s*4.273,.489+n*.482,v,.061,.439,.452,.029,1);
            m.box(wood,s*4.235,.56+n*.482,v,.02,.043,.177);
        }
    }else blooms(m,s*4.32,-3.4,i);
}
function office(m:ClayMesh,s:number,i:number){
    const h=7.9+i%4*1.78,x=s*8.388,f=s*5.812;
    m.box(0x51869e,x,h/2,0,5.13,h,8.65,.339,2);
    for(let y=1.6;y<h;y+=2.23){
        m.box(0x7cb3c4,f,y,0,.117,1.52,8.113);
        m.box(cream,x,y+.828,0,5.64,.222,8.998,.095,2);
        m.box(0x6fa5c1,x,y,4.318,4.713,1.5,.124);
    }
    for(let j=-3;j<=3;j++)m.box(0xb3e0df,f-s*.086,h*.5,j*1.235,.163,h,.091);
    m.box(cream,x,h,0,5.712,.371,9.068,.144);
    m.box(i%2?teal:0xe99651,s*5.37,2.73,0,1.821,.265,4.354,.115,3);
    for(const d of sides)m.tube(cream,[[s*4.677,.05,d*1.919],[s*4.677,2.68,d*1.919]],.092);
    // Freestanding campus directory with a dimensional arrow.
    const a=s*4.652;
    m.box(cream,a,1.44,3.35,1.051,2.74,.454,.185,3);
    m.box(teal,a,1.992,3.57,.943,1.364,.126,.061);
    for(const d of sides)m.tube(cream,[[a+.298*s,2.16,3.645],[a-.057*s,2.16+d*.267,3.645]],.071);
    m.tube(cream,[[a-.313*s,2.16,3.65],[a+.29*s,2.16,3.65]],.073);
    for(let j=0;j<3;j++)m.box(0x74a3b3,a,1.078-j*.22,3.59,.602,.082,.051,.022);
    m.box(0x729794,a,.37,-2.948,.817,.534,2.286,.134);
    for(let j=0;j<4;j++)m.ball(greens[(i+j)%4],a,.824,-3.69+j*.51,.962,.745,.881,10);
}
function rural(m:ClayMesh,s:number,i:number){
    const x=s*8.91;
    m.ball(i%2?0x9cca64:0x78b467,s*13.21,.17,-1,13.52,4.94+i%3,13.12,12);
    if(i%3===0){
        m.box(cream,x,1.634,.2,4.15,3.25,5.13,.15);
        for(let j=0;j<6;j++)m.box(0xc75e44,x,3.292+j*.249,.2,4.938-j*.779,.347,5.717,.13);
        m.box(wood,s*6.815,1.133,0,.181,2.28,1.364);
        for(const d of sides)m.box(0x658d9c,s*6.815,1.59,d*1.72,.174,1.144,1.085);
        m.box(wood,x+1.1,4.02,-1.58,.641,2.25,.726,.092);
    }else for(let j=-1;j<=1;j++)tree(m,s*(6.4+Math.abs(j)*1.43),j*3.175,i+2+j);
    // Orchard rows, reflectors, timber fence and sunflowers.
    for(let j=-2;j<=2;j++){
        const v=j*2.28;
        m.box(wood,s*4.172,.65,v,.187,1.145,.201,.071,1);
        m.box(cream,s*4.172,1.182,v,.203,.252,.216,.063,1);
        for(const y of [.442,.925])m.box(0xd5965f,s*4.168,y,v,.134,.159,2.288);
        if(!m.distant)for(let n=0;n<2;n++){
            const a=s*(4.452+.304*n),b=v+n*.642,h=1.19+.34*Math.sin(j+i+n);
            m.tube(0x65953a,[[a,.1,b],[a,h,b]],.035,6);
            m.ball(sun,a,h,b,.496,.563,.435,9);
            m.ball(0x904b2d,a-s*.145,h,b+.161,.276,.31,.218,8);
        }
    }
    if(i%2===0){
        const u=s*4.733;
        m.tube(wood,[[u,0,-2.9],[u,5.097,-2.9]],[.129,.09],10);
        m.box(wood,u,4.772,-2.9,1.681,.119,.122,.044);
        for(const d of sides)m.tube(ink,[[u+d*.66,4.75,-2.9],[u+d*.66,5.08,-2.9]],.066,8);
    }
}
export function districtTile(area:District,index:number,distant=false){
    const m=new ClayMesh(),shade=new ClayMesh(),origin=index*BLOCK;
    const farm=area==='country',park=area==='campus';
    const edge=farm?2.36:2.51;
    m.distant=distant;
    for(let j=0;j<24;j++){
        const v=j*.5-5.75;
        m.box(farm?0xae9b83:park?0x7294aa:0xc49b7e,0,-.071,v,edge*2,.142,.5);
        for(const s of sides){
            m.box(farm?0x9dbb61:park?0xd1dbd3:0xf2d5ad,s*(edge+5.5),.028,v,11,.144,.5);
            m.box(farm?0xedd69e:cream,s*(edge-.088),.003,v,.083,.009,.5);
            if(!farm)m.box(park?0x52888e:0xf3b875,s*(edge+.089),.081,v,.179,.166,.5);
            if(j%5===2)m.box(farm?0xcfbd9e:0xf2ddbc,s*LANE/2,.003,v,.049,.009,.417);
            if(!farm&&j%2===0)m.box(park?0xa9c7cb:0xe1bd9c,s*(edge+1.077),.101,v,1.974,.005,.041);
        }
    }
    place(m,origin);
    for(const s of sides){
        const i=index+(s<0?3:0);
        const from=m.positions.length;
        if(farm)rural(m,s,i);
        else if(park)office(m,s,i);
        else homes(m,s,i);
        tree(m,s*(farm?5.375:4.856),-4.746,i,park);
        if(!farm)blooms(m,s*4.344,1.036,i);
        place(m,origin,from,0);
        const a=shade.positions.length;
        shade.shadow(s*4.767,.11,-4.746,3.688,2.874,.29);
        shade.shadow(s*5.438,.109,.02,2.153,9.335,.24);
        place(shade,origin,a,0);
    }
    return {m,shade};
}
export function post(campus:boolean){
    const m=new ClayMesh(),paint=campus?teal:0xe58749;
    for(const s of sides){
        m.box(cream,s*3.109,1.68,0,1.146,3.361,1.16,.157,3);
        m.box(paint,s*3.109,3.357,0,1.36,.322,1.373,.124,3);
        m.box(ink,s*3.109,1.973,.581,.755,1.084,.123,.058);
        m.box(0x8de8cb,s*3.109,2.144,.653,.483,.326,.041,.02);
        m.box(0xf9cc64,s*3.109,1.738,.656,.343,.067,.053);
        m.box(paint,s*2.482,.761,.432,.385,1.495,.514,.099,3);
        m.box(ink,s*2.482,1.286,.452,.406,.137,.527,.061);
        m.box(cream,s*5.703,.635,0,4.152,1.227,.472,.074);
        m.box(paint,s*5.703,1.273,0,4.192,.143,.565,.052);
        for(let j=0;j<9;j++)m.tube(ink,[[s*(3.823+j*.46),1.263,0],[s*(3.823+j*.46),2.239,0]],.035,7);
        m.box(ink,s*5.689,2.118,0,4.05,.079,.077);
    }
    m.box(cream,-4.987,1.52,.97,2.285,3.03,1.848,.133);
    m.box(glassColor,-4.987,1.97,1.013,2.296,1.249,1.861,.096);
    m.box(paint,-4.987,3.114,.97,2.63,.301,2.134,.112);
    return m;
}
const glassColor=0x4e7b8f;
export function barrier(s:number){
    const m=new ClayMesh();
    m.box(cream,-s*1.209,0,0,2.403,.135,.143,.043,3);
    for(let j=0;j<5;j++)m.box(red,-s*(.358+j*.459),0,0,.228,.143,.151,.035,2);
    m.tube(ink,[[0,0,-.097],[0,0,.106]],.166,16);
    m.tube(sun,[[0,0,.106],[0,0,.143]],.104,16);
    return m;
}
