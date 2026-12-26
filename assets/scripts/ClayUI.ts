import {Graphics,Color} from 'cc';

const tones={
    gold:['#fff4c5','#e48318','#ffeb65','#ff9b0e'],
    mint:['#c5f9ce','#1c9557','#71e68e','#24b563'],
    blue:['#cceeff','#1683bb','#61d5ff','#149be3'],
    coral:['#fff0ca','#d05b3b','#ffad79','#fd654b'],
    cream:['#fffdf5','#d8b78d','#fffbed','#f1d7aa'],
    stone:['#f1efe3','#b5acad','#ece8d9','#d6d0be'],
};
export type Tone=keyof typeof tones;
export type Icon='cup'|'parcel'|'coin'|'bike'|'arrow'|'star'|'calendar'|'home'|'gear'|'bowl'|'camera'|'lock'|'check'|'list'|'pin'|'warning'|'pause'|'message'|'spark'|'clock';

function brush(g:Graphics){
    function disk(c:string,x:number,y:number,r:number){
        g.fillColor=new Color().fromHEX(c);g.circle(x,y,r);g.fill();
    }
    function rect(c:string,x:number,y:number,w:number,h:number,r:number){
        g.fillColor=new Color().fromHEX(c);g.roundRect(x,y,w,h,r);g.fill();
    }
    function path(c:string,width:number,...a:number[]){
        g.moveTo(a[0],a[1]);
        for(let k=2;k<a.length;k+=2)g.lineTo(a[k],a[k+1]);
        if(width){g.lineWidth=width;g.strokeColor=new Color().fromHEX(c);g.stroke()}
        else {g.close();g.fillColor=new Color().fromHEX(c);g.fill()}
    }
    return {disk,rect,path};
}

// Rounded moulded face, warm drop shadow, recessed rim and top glint.
export function gloss(g:Graphics,w:number,h:number,tone:Tone,r=h/2){
    const {rect,path}=brush(g);
    const [rim,edge,top,bottom]=tones[tone];
    const lip=Math.min(10,h*.085);
    for(let i=5;i>=1;i--)rect('#5537200e',-w/2-i,-h/2-2*i,w+2*i,h+i,r+i);
    rect(rim,-w/2,-h/2,w,h,r);
    rect('#ffffffbc',-w/2+2,-h/2+4,w-4,h-5,r-2);
    const W=w-2*lip,H=h-2*lip;
    rect(edge,-W/2,-H/2,W,H,r-lip);
    const a=W/2-1, b=H/2-3, rad=Math.min(b,r-lip-1);
    const c=new Color().fromHEX(top),d=new Color().fromHEX(bottom);
    const corner=(y:number)=>a-rad+Math.sqrt(Math.max(0,rad*rad-Math.max(0,Math.abs(y)-b+rad)**2));
    for(let i=0;i<36;i++){
        const t=i/36,y=b*(1-2*t), v=b*(1-2*(i+1)/36);
        const l=corner(y),q=corner(v);
        g.fillColor=new Color(c.r+(d.r-c.r)*t,c.g+(d.g-c.g)*t,c.b+(d.b-c.b)*t,255);
        g.moveTo(-l,y+2);g.lineTo(l,y+2);g.lineTo(q,v+1);g.lineTo(-q,v+1);g.close();g.fill();
    }
    rect('#ffffff64',-a+rad,b-5,(a-rad)*1.92,5,2.5);
    path('#ffffff87',3,-a+rad*.23,b-rad*.46,-a+rad*.41,b-rad*.258,-a+rad*.59,b-rad*.17);
}

// The modal panel is an independent skin (not a stretched bitmap); bevel and
// border thickness stay constant as the panel size changes.
export function mould(g:Graphics,w:number,h:number,r=42,style:'outer'|'well'='outer'){
    const {rect}=brush(g);
    if(style==='outer'){
        for(let i=6;i>0;i--)rect('#39221913',-w/2-i,-h/2-i*2,w+i*2,h+i*2,r+i);
        rect('#af8354',-w/2,-h/2-5,w,h,r);
        rect('#fbefd7',-w/2,-h/2+1,w,h,r);
        rect('#fffdf3',-w/2+5,-h/2+7,w-10,h-10,r-4);
        rect('#fff7e8',-w/2+9,-h/2+11,w-18,h-18,r-8);
        rect('#ffffff65',-w/2+r,h/2-15,w-r*2,5,2.5);
    }else{
        rect('#e2c8a5',-w/2,-h/2,w,h,r);
        rect('#ecdbbc',-w/2+3,-h/2+3,w-6,h-6,r-3);
        rect('#fffaf0',-w/2+7,-h/2+5,w-14,h-11,r-6);
    }
}

export function drawIcon(g:Graphics,kind:Icon){
    const {disk,rect,path}=brush(g);
    const brown='#966843',gold='#ffc136',light='#fff0a5',orange='#df8022',ink='#604132';
    function star(x:number,y:number,r:number,color:string){
        const a:number[]=[];
        for(let i=0;i<10;i++){
            const angle=i*Math.PI/5,k=i%2?r*.53:r;
            a.push(x+Math.sin(angle)*k,y+Math.cos(angle)*k);
        }
        path(color,0,...a);
    }
    if(kind==='cup'){
        for(const s of [-1,1]){
            path(orange,5,s*11,12,s*22,12,s*20,2,s*14,-3,s*9,-3);
            path(gold,3,s*11,13,s*22,13,s*20,3,s*14,-2,s*9,-2);
        }
        rect(orange,-3,-18,6,18,2);rect(gold,-2,-16,4,13,2);
        rect(brown,-13,-23,26,7,2);rect(gold,-10,-18,20,4,2);
        rect(orange,-15,-9,30,29,12);rect(gold,-15,-6,30,26,11);
        rect('#ffdb64',-16,13,32,7,3);rect(light,-14,17,28,2,1);
        star(0,4,10,orange);star(0,5,9,light);
    }else if(kind==='arrow'){
        for(const y of [-2,0]){
            const c=y?'#148d50':'#cfffc5';
            path(c,0,-18,4+y,0,23+y,18,4+y,8,4+y,8,-6+y,-8,-6+y,-8,4+y);
            for(const l of [-13,-20])rect(c,-8,l+y,16,4,2);
        }
    }else if(kind==='bike'){
        for(const x of [-15,16]){disk(ink,x,-13,7);disk('#c7b5a3',x,-13,4);disk(brown,x,-13,2)}
        path(brown,6,-15,-9,5,-9,13,7,16,-10);path(gold,4,-15,-9,5,-9,13,7,16,-10);
        rect(brown,-24,-11,23,12,6);rect(gold,-23,-9,21,10,5);
        rect(ink,-20,1,19,4,2);rect(brown,-23,5,16,13,3);rect(gold,-22,6,14,11,2);
        rect(orange,-22,12,14,2,1);path(ink,2,8,18,12,10,6,10);
        disk(brown,14,8,4);disk(light,15,9,2.5);
    }else if(kind==='calendar'){
        rect('#caa783',-20,-20,40,38,7);rect('#fff5df',-19,-17,38,35,6);
        rect('#ee795b',-20,5,40,13,4);
        for(const s of [-10,10])rect(brown,s-2,12,4,10,2);
        for(const x of [-10,0,10]) for(const y of [0,-9])disk('#c2a990',x,y,2.6);
    }else if(kind==='gear'){
        for(let i=0;i<8;i++)disk(brown,17*Math.sin(i*.7854),17*Math.cos(i*.7854),5.3);
        disk(brown,0,0,18);disk('#fff7e5',0,0,9);
    }else if(kind==='home'){
        path(brown,4,-22,0,0,19,22,0);
        path(brown,4,-16,4,-16,-17,-5,-17,-5,-4,5,-4,5,-17,16,-17,16,4);
    }else if(kind==='camera'){
        rect(brown,-22,-13,30,27,5);disk('#ff6851',-8,0,7);
        path(brown,0,10,5,22,13,22,-13,10,-5);
    }else if(kind==='lock'){
        path('#977a60',7,-10,3,-10,10,-7,17,0,20,7,17,10,10,10,3);
        path('#e8c995',3,-10,4,-10,10,-7,17,0,20,7,17,10,10,10,4);
        rect('#926b48',-19,-19,38,28,9);rect('#d7b580',-18,-16,36,26,9);
        disk('#8b6041',0,-2,4);rect('#8b6041',-2,-11,4,9,2);
        rect('#fff1c8',-14,5,28,3,1.5);
    }else if(kind==='check'){
        disk('#167b4c',0,-1,23);disk('#3ab96a',0,2,22);disk('#68de86',0,5,18);
        path('#177b48',7,-12,-1,-4,-10,13,7);path('#fffdf0',5,-12,2,-4,-6,13,12);
    }else if(kind==='list'){
        rect('#aa7e54',-17,-23,34,44,7);rect('#fff5da',-16,-20,32,42,6);
        rect('#cf9361',-9,16,18,9,3);
        for(const y of [8,-1,-10]){
            disk('#db9b40',-10,y,2.5);rect('#bc9472',-3,y-1,14,2.5,1.25);
        }
    }else if(kind==='pin'){
        disk('#b8553d',0,6,19);path('#b8553d',0,-18,8,0,-23,18,8);
        disk('#f48157',0,8,17);path('#f48157',0,-15,9,0,-19,15,9);disk('#fff1d8',0,8,7);
    }else if(kind==='warning'){
        path('#c16d29',0,0,23,-24,-18,24,-18);
        path('#f5ba37',0,0,20,-20,-15,20,-15);
        rect('#8e522f',-2,-4,4,13,2);disk('#8e522f',0,-10,2.3);
    }else if(kind==='pause'){
        disk('#a6784b',0,-2,23);disk('#f3deba',0,1,22);
        rect('#9a673e',-10,-12,7,24,3);rect('#9a673e',3,-12,7,24,3);
    }else if(kind==='message'){
        rect('#d28c3d',-22,-13,44,34,13);rect('#fff3c8',-21,-10,42,32,13);
        path('#fff3c8',0,-15,-7,-14,-21,0,-7);
        for(const x of [-10,0,10])disk('#cf9e57',x,5,3.1);
    }else if(kind==='spark'){
        path('#f5ae2f',0,0,23,4,7,21,2,4,-3,0,-21,-4,-3,-21,2,-4,7);
        path('#fff3b4',0,0,15,2,5,13,2,2,0,0,-12,-2,0,-13,2,-2,5);
    }else if(kind==='clock'){
        disk('#9d7957',0,-1,22);disk('#fff8e3',0,1,19);disk('#f1d5a3',0,1,16);
        path('#9d7957',3,0,13,0,1,9,-4);rect('#9d7957',-4,21,8,4,2);
    }else if(kind==='coin'){
        disk(orange,0,-1,21);disk('#ffd054',0,1,20);disk('#e79822',0,1,16);
        disk(gold,0,0,15);star(0,-1,12,orange);star(0,1,12,light);
    }else if(kind==='parcel'){
        path('#e8aa65',0,-20,10,0,0,0,-22,-20,-11);
        path('#bc7538',0,20,10,0,0,0,-22,20,-11);
        path('#ffdb95',0,0,21,20,10,0,0,-20,10);
        path('#fff3ce',0,-12,14,-6,17,13,6,7,3);
        path('#f4bf81',0,13,6,7,3,7,-5,13,-2);
    }else if(kind==='bowl'){
        path(brown,3,4,4,20,23);
        disk('#e07636',0,1,18);disk('#f89d4a',0,1,15);
        disk('#ffe9a3',-7,7,5);disk('#77ac56',4,9,4);disk('#da4f27',9,3,4);
        rect('#be7040',-20,-15,40,16,8);rect('#fff0ce',-20,-12,40,14,7);
        rect('#fffbee',-22,-2,44,4,2);
    }else{
        star(0,-2,22,orange);star(0,0,22,gold);star(0,3,16,'#ffe47f');
    }
}
