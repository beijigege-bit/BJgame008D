/** Small indexed surface builder. Model units are shared by streets and vehicles. */
export type Point = [number, number, number];
type Section = [y:number, rx:number, rz:number, z?:number, x?:number];
const {cos, sin, PI, hypot} = Math;
const tau = PI * 2;
const cross = (a:Point,b:Point):Point => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(x:number,y:number,z:number):Point {
    const s = 1 / (hypot(x,y,z) || 1);
    return [x*s,y*s,z*s];
}

export class ClayMesh {
    positions:number[]=[];
    normals:number[]=[];
    colors:number[]=[];
    indices:number[]=[];
    gloss = .08;
    distant = false;
    private tint:Point = [1,1,1];

    private paint(hex:number) {
        this.tint = [(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255];
    }

    private vertex(x:number,y:number,z:number,n:Point,light=1,alpha=this.gloss) {
        this.positions.push(x,y,z);
        this.normals.push(...n);
        this.colors.push(this.tint[0]*light,this.tint[1]*light,this.tint[2]*light,alpha);
    }

    private join(count:number) {
        const a = this.positions.length/3 - count*2, b = a+count;
        for(let i=0;i<count;i++) {
            const j=(i+1)%count;
            this.indices.push(a+i,b+i,b+j, a+i,b+j,a+j);
        }
    }

    // Horizontal elliptical profiles, with optional offsets for folds and swept bodywork.
    lathe(hex:number, sections:Section[], segments=20) {
        this.paint(hex);
        sections.forEach(([y,rx,rz,z=0,x=0],k)=>{
            const prev=sections[Math.max(k-1,0)], next=sections[Math.min(k+1,sections.length-1)];
            const dy=next[0]-prev[0], dz=(next[3]||0)-(prev[3]||0), dx=(next[4]||0)-(prev[4]||0);
            for(let i=0;i<segments;i++) {
                const a=tau*i/segments, c=cos(a), s=sin(a);
                const nx=c*Math.max(rz,.0001), nz=s*Math.max(rx,.0001);
                const ny=-nx*(dx+c*(next[1]-prev[1]))-nz*(dz+s*(next[2]-prev[2]));
                const n=rx && rz ? unit(nx*dy,ny,nz*dy) : unit(0,k?1:-1,0);
                this.vertex(x+c*rx,y,z+s*rz,n,.94+.06*k/(sections.length-1));
            }
            if(k) this.join(segments);
        });
    }

    ball(hex:number,x:number,y:number,z:number,w:number,h:number,d:number,segments=12) {
        this.paint(hex);
        if(this.distant) segments=Math.min(segments,7);
        const rows=Math.ceil(segments/2);
        for(let j=0;j<=rows;j++) {
            const a=PI*(j/rows-.5), r=cos(a), v=sin(a);
            for(let i=0;i<segments;i++){
                const u=r*cos(tau*i/segments), t=r*sin(tau*i/segments);
                this.vertex(x+u*w/2,y+v*h/2,z+t*d/2,unit(u/w,v/h,t/d),.96+.04*v);
            }
            if(j) this.join(segments);
        }
    }

    // Rounded rectangular extrusion with separate horizontal and vertical radii.
    box(hex:number,x:number,y:number,z:number,w:number,h:number,d:number,r=0,steps=2) {
        this.paint(hex);
        if(this.distant && r<.15) r=0;
        if(this.distant) steps=1;
        if(!r) {
            const scale=[w/2,h/2,d/2];
            for(let i=0;i<3;i++) for(const side of [-1,1]){
                const offset=this.positions.length/3;
                const n:Point=[0,0,0];
                n[i]=side;
                for(let j=0;j<4;j++){
                    const p:Point=[x,y,z];
                    const u=(i+1)%3,v=(i+2)%3;
                    p[i]+=side*scale[i];
                    p[u]+=(j===0||j===3?-1:1)*scale[u];
                    p[v]+=(j<2?-1:1)*side*scale[v];
                    this.vertex(...p,n,1+Math.min(0,p[1]-y)*.03);
                }
                this.indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
            }
            return;
        }
        r=Math.min(r,w*.499,d*.499);
        const bevel=Math.min(r,h*.49), dx=w/2-r, dz=d/2-r;
        const arc=steps, count=(arc+1)*4;
        for(let j=0;j<2;j++){
            const sign=j?1:-1;
            for(let k=0;k<=steps;k++){
                const b=(j?k:steps-k)*PI/(2*steps), v=sign*sin(b);
                const t=Math.sqrt(Math.max(0,1-v*v)), radius=r-bevel+bevel*t;
                for(let side=0;side<4;side++){
                    const sx=side===0||side===3?1:-1, sz=side<2?1:-1;
                    for(let i=0;i<=arc;i++){
                        const a=(side+i/arc)*PI/2, u=cos(a), f=sin(a);
                        this.vertex(x+sx*dx+radius*u,y+sign*(h/2-bevel)+v*bevel,z+sz*dz+radius*f,[u*t,v,f*t],j?1:.93);
                    }
                }
                if(j||k) this.join(count);
            }
        }
        const end=this.positions.length/3-count, start=end-count*(2*steps+1);
        for(let i=1;i<count-1;i++) this.indices.push(start,start+i,start+i+1,end,end+i+1,end+i);
    }

    // Sweep a circular section along a polyline using a transported local frame.
    tube(hex:number,path:Point[],radius:number|number[],sides=10) {
        this.paint(hex);
        if(this.distant) sides=Math.min(sides,6);
        let u:Point;
        const closed=path[0]===path[path.length-1];
        path.forEach(([x,y,z],k)=>{
            const p=path[k-1] || (closed?path[path.length-2]:path[0]);
            const q=path[k+1] || (closed?path[1]:path[k]);
            const axis=unit(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
            if(!k) u=Math.abs(axis[0])<.85?[1,0,0]:[0,0,1];
            const v=unit(...cross(u,axis));
            u=cross(axis,v);
            const r=typeof radius==='number'?radius:radius[k];
            for(let i=0;i<sides;i++){
                const c=cos(tau*i/sides),s=sin(tau*i/sides);
                const n:Point=[u[0]*c+v[0]*s,u[1]*c+v[1]*s,u[2]*c+v[2]*s];
                this.vertex(x+r*n[0],y+r*n[1],z+r*n[2],n);
            }
            if(k) this.join(sides);
        });
        if(!closed){
            const end=this.positions.length/3-sides, start=end-sides*(path.length-1);
            for(let i=1;i<sides-1;i++) this.indices.push(start,start+i,start+i+1,end,end+i+1,end+i);
        }
    }

    ring(hex:number,x:number,y:number,z:number,r:number,thickness:number,flat=false,steps=32,sides=8) {
        if(this.distant) steps=Math.min(steps,10);
        const path:Point[]=[];
        for(let i=0;i<steps;i++){
            const a=tau*i/steps;
            path.push(flat?[x+r*cos(a),y,z+r*sin(a)]:[x,y+r*cos(a),z+r*sin(a)]);
        }
        path.push(path[0]);
        this.tube(hex,path,thickness,sides);
    }

    // Bake soft contact darkening into vertex colours at construction time.
    // A sphere covers more of the sky for nearby, inward-facing surfaces.
    occlude(x:number,y:number,z:number,r:number,strength=.38,first=0) {
        if(this.distant) return;
        const p=this.positions, n=this.normals;
        for(let i=first;i<p.length;i+=3){
            const dx=x-p[i],dy=y-p[i+1],dz=z-p[i+2], d=dx*dx+dy*dy+dz*dz;
            if(d>r*r*9) continue;
            const inv=1/Math.sqrt(d+.0001);
            const facing=Math.max(0,Math.min(1,.46+(dx*n[i]+dy*n[i+1]+dz*n[i+2])*inv));
            const amount=strength*facing*Math.max(0,Math.min(1.12,r*r*inv*inv)-.11);
            const k=i/3*4;
            this.colors[k]*=1-amount*.88;
            this.colors[k+1]*=1-amount;
            this.colors[k+2]*=1-amount*.94;
        }
    }

    // Negative space around the contact patch is a feathered, depth-tested decal.
    shadow(x:number,y:number,z:number,w:number,d:number,opacity:number,skew=0) {
        this.paint(0x382639);
        const steps=16;
        [0,.56,.8,1].forEach((r,k)=>{
            for(let i=0;i<steps;i++){
                const a=tau*i/steps;
                this.vertex(x+r*w*cos(a)/2,y,z+r*(-d*sin(a)/2+skew*cos(a)),[0,1,0],1,opacity*[1,.84,.4,0][k]);
            }
            if(k) this.join(steps);
        });
    }
}
