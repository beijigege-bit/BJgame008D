import {ClayMesh} from './ClayMesh';
import type {Point} from './ClayMesh';
export type ModelId='officer'|'grandma'|'child'|'tipsy'|'football'|'bus'|'school';
export type Piece={name:string,m:ClayMesh,p:Point,shade?:boolean};
const milk=0xfff5da,ink=0x303748,skin=0xffbf90,yellow=0xffb421,red=0xea5340,navy=0x274565,lime=0xd4ed55,glass=0x39566c;
const sides=[-1,1];
function piece(a:Piece[],name:string,x=0,y=0,z=0,shade=false){
    const m=new ClayMesh();a.push({name,m,p:[x,y,z],shade});return m;
}
// People look down local -Z. Retain the anonymous clay faces of CityActors.
function person(k:ModelId,a:Piece[]){
    const cop=k==='officer',kid=k==='child',old=k==='grandma',drunk=k==='tipsy';
    const coat=cop?navy:kid?red:old?0xba739b:0x88b6c7, trouser=cop?navy:kid?0x366b99:old?0x5f556c:ink;
    const hair=old?0xded7ca:0x513937,h=kid?.39:old?.51:.60,top=h+(kid?.41:.58),head=top+(kid?.236:.25);
    const m=piece(a,'body',0,h,0),t=top-h,q=head-h;
    m.lathe(coat,[[-.03,0,0],[0,.22,.16],[.08,.252,.189],[t-.11,.251,.17],[t,.16,.126],[t,0,0]],18);
    m.ball(skin,0,q,-.025,.55,.55,.514,20);
    m.ball(hair,0,q+.05,.054,.59,.56,.493,18);
    for(const s of sides){
        m.ball(skin,s*.263,q-.036,-.02,.088,.129,.103);
        if(!cop)m.ball(hair,s*.218,q+.12,-.122,.148,.184,.154);
        const foot=piece(a,s<0?'legL':'legR',s*.116,h,0);
        foot.tube(trouser,[[0,.033,0],[0,-h*.48,-.023],[0,-h+.086,0]],[.104,.096,.081],12);
        foot.box(cop?ink:kid?yellow:old?0x843e50:0x554143,0,-h+.094,-.046,.195,.155,.314,.085,3);
        foot.box(cop?0x191e31:milk,0,-h+.025,-.046,.204,.052,.33,.073,2);
        const arm=piece(a,s<0?'armL':'armR',s*.218,top-.107,0);
        const signal=cop&&s===1,carry=(old||drunk)&&s===-1;
        const end:Point=signal?[.36,.225,-.044]:carry?[-.14,-.28,-.20]:[.094*s,kid?-.265:-.373,-.066];
        arm.tube(coat,[[0,0,0],[signal?.245:s*.11,signal?.01:-.158,0],end],[.10,.087,.078],12);
        arm.ball(coat,0,0,0,.20,.192,.19);
        arm.ball(cop?milk:skin,...end,.176,.19,.173);
        if(signal){
            arm.ball(coat,.241,.012,0,.183,.181,.188);
            arm.tube(milk,[[.30,.114,-.02],[.354,.221,-.04]],.086);
            arm.tube(ink,[[.36,.21,-.044],[.46,.421,-.044]],.04);
            arm.tube(milk,[[.453,.38,-.044],[.559,.61,-.044]],.049);
            arm.ball(red,.568,.629,-.044,.109,.114,.109);
        }
        if(carry&&old){
            arm.tube(0x86603e,[[-.14,-.29,-.2],[-.14,-.439,-.041],[-.14,-.53,.27]],.03);
            arm.box(0x559c8d,-.14,-.68,.272,.341,.421,.36,.067);
            arm.box(0xf0c078,-.14,-.51,.272,.354,.077,.374,.037);
            for(const d of sides)arm.ball(0x92c84b,-.14+d*.06,-.451,.244+d*.048,.114,.26,.128,10);
            for(const d of sides)arm.tube(ink,[[-.18+d*.15,-.874,.32],[-.10+d*.15,-.874,.32]],.102,14);
        }
        if(carry&&drunk){
            arm.lathe(0x378875,[[-.696,0,0,-.199,-.14],[-.68,.09,.09,-.199,-.14],[-.477,.09,.09,-.199,-.14],[-.42,.044,.044,-.199,-.14],[-.31,.042,.042,-.199,-.14]],14);
            arm.tube(milk,[[-.14,-.635,-.199],[-.14,-.52,-.199]],.092,14);
            arm.ball(red,-.14,-.571,-.287,.077,.079,.018);
        }
    }
    if(cop){
        m.lathe(milk,[[q+.11,.306,.284],[q+.19,.325,.305],[q+.307,.362,.332],[q+.354,.233,.218],[q+.367,0,0]],24);
        m.tube(navy,[[0,q+.117,0],[0,q+.204,0]],.317,24);
        m.ball(ink,0,q+.122,-.225,.55,.062,.369,18);
        m.ball(yellow,0,q+.216,-.318,.099,.113,.028);
        m.box(navy,0,q-.004,-.236,.467,.146,.096,.046,3);
        m.lathe(lime,[[.091,.249,.197],[.381,.263,.188],[.487,.236,.161]],18);
        for(const s of sides){
            m.tube(lime,[[s*.144,.354,-.142],[s*.159,.549,0],[s*.154,.36,.149]],.054);
            m.tube(milk,[[s*.156,.396,-.15],[s*.155,.55,0],[s*.151,.398,.15]],.029);
        }
        m.lathe(milk,[[.18,.259,.199],[.245,.261,.2]],18);
        m.lathe(ink,[[.046,.253,.191],[.115,.259,.197]],18);
        m.box(navy,0,.292,.195,.276,.132,.035,.018);
        m.box(milk,0,.292,.216,.168,.031,.018);
    }else if(old){
        m.ball(hair,0,q+.264,.185,.31,.31,.309,16);
        m.ring(0xad5986,0,q+.21,.175,.138,.023,true,16,6);
        for(const s of sides)m.ball(0x644957,s*.114,q-.029,-.269,.178,.139,.044,14);
        m.tube(0x644957,[[-.074,q-.026,-.268],[.074,q-.026,-.268]],.015);
        m.ring(0xf7bc63,0,.503,0,.199,.065,true,18,8);
        for(let i=0;i<3;i++)m.ball(milk,0,.126+i*.116,-.185,.047,.047,.035);
    }else if(kid){
        m.ball(yellow,0,q+.198,0,.643,.354,.631,20);
        m.ball(yellow,0,q+.111,-.238,.607,.071,.411,18);
        m.ball(red,0,q+.374,0,.089,.069,.089);
        for(const s of sides)m.tube(0x4776b2,[[s*.128,.11,-.149],[s*.166,.379,-.101],[s*.166,.4,.101],[s*.128,.11,.18]],.039);
        m.box(0x4776b2,0,.202,.204,.449,.477,.232,.108,4);
        m.box(0x85cbea,0,.126,.316,.366,.215,.105,.05,3);
        m.ball(yellow,0,.292,.33,.112,.109,.041);
    }else{
        for(const s of sides){
            m.ball(0xff8370,s*.171,q-.084,-.211,.118,.073,.044);
            m.tube(milk,[[s*.167,.506,-.108],[s*.065,.408,-.19]],.052);
        }
        for(let i=0;i<4;i++)m.ball(hair,-.19+.102*i,q+.243,-.076,.19,.199+.06*(i%2),.258);
        m.tube(0xc23e3d,[[0,.467,-.19],[.074,.287,-.202],[.183,.1,-.149]],[.039,.041,.077]);
        m.ball(0xb93b3b,0,.472,-.19,.117,.128,.076);
        m.lathe(ink,[[.014,.247,.187],[.075,.259,.195]],16);
        const stars=piece(a,'dizzy',0,head+.485,0);
        for(let i=0;i<3;i++){
            const x=Math.cos(i*2.094)*.29,z=Math.sin(i*2.094)*.29;
            stars.ball(yellow,x,.064*i,z,.11,.109,.107);
            for(let j=0;j<5;j++)stars.tube(yellow,[[x,.064*i,z],[x+.093*Math.sin(j*1.257),.064*i+.093*Math.cos(j*1.257),z]],[.046,.008],6);
        }
    }
    m.occlude(0,q,0,.252,.34);
    piece(a,'shadow',0,0,0,true).shadow(0,.012,0,.88,.725,.44);
}
// A truncated icosahedron has twelve dark pentagons. Use the actual icosahedral
// directions, so the ball remains recognizable when rolling about either axis.
function football(a:Piece[]){
    const m=piece(a,'ball',0,.268,0),g=(1+Math.sqrt(5))/2,l=Math.hypot(1,g);
    m.ball(milk,0,0,0,.524,.524,.524,32);
    for(const s of sides)for(const t of sides){
        const axes:Point[]=[[0,s,t*g],[s,t*g,0],[t*g,0,s]];
        for(const axis of axes){
            const n=axis.map(v=>v/l),u=[n[1],-n[0],0];
            const len=Math.hypot(...u);
            for(let j=0;j<3;j++)u[j]/=len;
            const v=[-n[2]*u[1],n[2]*u[0],n[0]*u[1]-n[1]*u[0]];
            const vertex=(x:number,y:number)=>{
                const a=n.map((k,j)=>k+x*u[j]+y*v[j]),r=Math.hypot(...a);
                for(const w of a){m.positions.push(.265*w/r);m.normals.push(w/r)}
                m.colors.push(.15,.183,.24,.11);
            };
            const center=m.positions.length/3;
            vertex(0,0);
            for(let ring=1;ring<=5;ring++)for(let j=0;j<20;j++){
                const angle=Math.floor(j/4)*Math.PI*.4,frac=(j%4)*.25;
                const project=(f:(x:number)=>number)=>(f(angle)*(1-frac)+f(angle+Math.PI*.4)*frac)*.093*ring;
                vertex(project(Math.cos),project(Math.sin));
                const p=center+1+(ring-1)*20+j,q=j===19?p-19:p+1;
                if(ring===1)m.indices.push(center,p,q);
                else m.indices.push(p-20,p,q,p-20,q,q-20);
            }

        }
    }
    piece(a,'shadow',0,0,0,true).shadow(0,.011,0,.714,.614,.43);
}
// Both buses face +Z, with separate wheel pivots and roof signals.
function bus(a:Piece[],school:boolean){
    const m=piece(a,'shell'),c=school?yellow:0x35b9a9,trim=school?ink:0x126e7d,z=school?2.18:2.94;
    m.gloss=.23;
    m.box(trim,0,.52,0,1.971,.55,2*z,.2,3);
    m.box(c,0,1.09,0,2.078,1.369,2*z,.229,4);
    m.box(glass,0,1.832,0,2.058,1.18,2*z-.015,.235,4);
    m.box(school?yellow:milk,0,2.424,0,2.113,.259,2*z+.042,.222,4);
    m.box(school?0xf19b1e:0xd9ede4,0,2.59,-.27,1.475,.195,1.957,.113,2);
    for(let i=-2;i<=2;i++)m.box(school?0xdd8822:0xaacbca,0,2.69,i*.26-.27,1.008,.032,.093,.016);
    for(const s of sides){
        m.box(trim,s*1.037,.965,0,.046,.137,2*z-.28);
        m.box(milk,s*1.041,1.205,0,.043,.094,2*z-.32);
        const n=school?4:5,len=(2*z-.44)/n;
        for(let j=0;j<n;j++){
            const at=-z+.22+len*(j+.5);
            m.box(0x668da1,s*1.026,1.833,at,.046,.802,len-.088,.022);
            m.box(0x96b8bb,s*1.051,2.097,at,.021,.113,len-.106);
            m.box(trim,s*1.055,1.835,at+len*.5-.034,.038,1.013,.069);
        }
        m.box(school?yellow:milk,s*.78,1.786,s*(z-.011),.105,1.125,.104,.046);
        m.box(ink,s*.999,1.46,z-1.186,.136,1.822,.775,.064);
        for(const d of sides)m.box(0x65849a,s*1.075,1.699,z-1.186+d*.172,.052,1.227,.282,.021);
        m.tube(ink,[[s*.831,2.203,z-.091],[s*1.144,2.151,z+.008],[s*1.15,1.94,z+.038]],.034);
        m.box(trim,s*1.159,1.953,z+.033,.184,.346,.169,.083,3);
        for(const d of sides){
            const ax=d*(z-.917);
            const w=piece(a,'wheel'+s+':'+d,s*.95,.391,ax);
            w.tube(ink,[[-.116,0,0],[.116,0,0]],.39,24);
            w.ring(0x262837,s*.096,0,0,.307,.086,false,24,8);
            w.tube(0xe8e1cc,[[s*.111,0,0],[s*.187,0,0]],.226,20);
            w.tube(trim,[[s*.185,0,0],[s*.21,0,0]],.112,16);
            for(let j=0;j<5;j++)w.ball(ink,s*.188,.167*Math.sin(j*1.257),.167*Math.cos(j*1.257),.038,.052,.052,8);
        }
    }
    for(const d of sides){
        m.box(0x7096a7,0,1.794,d*z,1.606,.772,.062,.028);
        m.box(0x9ac2ca,0,2.056,d*(z+.037),1.541,.127,.02);
        m.box(ink,0,2.277,d*(z+.021),1.343,.256,.079,.036);
        m.box(trim,0,.454,d*z,1.821,.194,.181,.067);
        m.box(0xffd457,0,.528,d*(z+.101),.504,.152,.046,.022);
        if(!school){
            // Route 8, readable from either end.
            for(const y of [2.198,2.277,2.356])m.box(0xffce55,-.41,y,d*(z+.07),.133,.024,.019);
            for(const s of sides)m.box(0xffcf58,-.41+s*.057,2.279,d*(z+.07),.024,.166,.018);
            for(let j=0;j<3;j++)m.box(0xffdc7b,.016+.18*j,2.278,d*(z+.072),.111,.073,.016);
        }else{
            m.box(yellow,0,2.274,d*(z+.074),.55,.107,.021);
            for(const s of sides){
                m.ball(s<0?red:0xffac25,.488*s,2.284,d*(z+.077),.134,.124,.056);
                m.ball(red,s*.721,2.56,d*(z-.216),.266,.177,.25);
            }
        }
        for(const s of sides){
            m.box(trim,s*.713,.866,d*z,.377,.28,.097,.048);
            m.ball(d>0?0xfff7c4:red,s*.71,.861,d*(z+.057),.284,.157,.057);
            m.ball(0xff953d,s*.716,1.083,d*(z+.013),.18,.073,.049);
        }
        for(let j=0;j<3;j++)m.box(trim,0,.761+j*.085,d*(z+.018),.694,.047,.033);
    }
    if(school){
        m.box(yellow,0,1.03,z+.244,1.537,.735,.823,.183,3);
        m.box(ink,0,.94,z+.652,.874,.421,.062,.03);
        for(let j=0;j<4;j++)m.box(0xdfd8c8,0,.796+.095*j,z+.686,.7,.033,.027);
        for(const s of sides){
            m.ball(milk,.59*s,1.013,z+.64,.186,.186,.057);
            m.tube(red,[[s*1.04,1.263,.119],[s*1.122,1.263,.119]],.276,8);
            m.box(milk,s*1.132,1.263,.119,.022,.089,.344);
        }
        m.box(trim,0,.596,z+.302,1.421,.295,.648,.085);
        m.box(ink,0,.483,z+.644,1.852,.18,.155,.073);
    }
    piece(a,'shadow',0,0,0,true).shadow(.09,.013,0,3.16,2*z+1.7,.51);
}
export function makeModel(k:ModelId){
    const a:Piece[]=[];
    if(k==='football')football(a);
    else if(k==='bus'||k==='school')bus(a,k==='school');
    else person(k,a);
    return a;
}
export function motion(k:ModelId,name:string,t:number,travel:number){
    const old=k==='grandma',kid=k==='child',cop=k==='officer',tipsy=k==='tipsy';
    const phase=t*(old?2.6:kid?6:4.1),swing=Math.sin(phase)*(cop?0:old?12:24);
    let x=0,y=0,z=0,bob=0;
    if(name==='body'){
        bob=(cop?.008:.024)*Math.abs(Math.sin(phase));
        z=tipsy?12*Math.sin(phase*.5):0;
        x=old?-9:tipsy?-5:0;
    }else if(name==='armR')x=cop?Math.sin(t*3)*25:-swing;
    else if(name==='armL')x=old?0:tipsy?swing*.6:swing;
    else if(name==='legL')x=-swing;
    else if(name==='legR')x=swing;
    else if(name==='dizzy')y=t*134;
    else if(name==='ball')x=-travel/.264*57.29578;
    else if(name.startsWith('wheel'))x=travel/.39*57.29578;
    return {x,y,z,bob};
}
