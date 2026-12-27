import {Color,Node,Rect,Size,Sprite,SpriteFrame,Texture2D,UITransform} from 'cc';
import {frames} from './ClayFrames';

export type Tone='gold'|'mint'|'blue'|'coral'|'cream'|'stone';
export type Skin=Tone|'tab'|'mintBlock'|'blueBlock'|'honeyBlock'|'card'|'tile'|'well'|'flat'|'track'|'progress'|'greenBar'|'refCard'|'refCream'|'refGold'|'refTeal'|'refBlue'|'refHoney'|'refCoral'|'refGoldPill'|'refTealPill'|'refBluePill'|'refCoralPill'|'refCreamPill';
export type Icon=Exclude<keyof typeof frames,Skin>;

// The scene owns the texture. Frames are shared across pages and disposed with the scene.
export class ClayUI {
    private cache=new Map<keyof typeof frames,SpriteFrame>();
    private atlas:Texture2D;
    constructor(atlas:Texture2D){this.atlas=atlas}

    frame(name:keyof typeof frames){
        const cached=this.cache.get(name);
        if(cached)return cached;
        const [x,y,w,h,,sx,sy]=frames[name];
        const frame=new SpriteFrame();
        frame.texture=this.atlas;
        frame.packable=false;
        frame.rect=new Rect(x,y,w,h);
        frame.originalSize=new Size(w,h);
        frame.insetLeft=frame.insetRight=sx;
        frame.insetTop=frame.insetBottom=sy;
        this.cache.set(name,frame);
        return frame;
    }

    sprite(node:Node,name:keyof typeof frames){
        const sprite=node.addComponent(Sprite);
        sprite.sizeMode=Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame=this.frame(name);
        return sprite;
    }

    // Transparent margins live on a visual child, outside the parent's touch bounds.
    // Pills scale to their height. Nine-sliced cards keep the same corner radius
    // across different panel heights. All insets in Creator use source pixels.
    skin(parent:Node,name:Skin,w:number,h:number,r?:number,tint?:Color){
        const [,,,height,pad,sx,sy]=frames[name];
        const scale=sy ? Math.min(r??(sx-pad)/2,w/2,h/2)/(sx-pad) : h/(height-2*pad);
        const node=new Node(name);
        node.layer=parent.layer;
        parent.addChild(node);
        const transform=node.addComponent(UITransform);
        transform.setContentSize(w/scale+pad*2,h/scale+pad*2);
        node.setScale(scale,scale,1);
        const sprite=this.sprite(node,name);
        sprite.type=Sprite.Type.SLICED;
        if(tint)sprite.color=tint;
        return transform;
    }

    destroy(){
        for(const frame of this.cache.values())frame.destroy();
        this.cache.clear();
    }
}
