import type {RideRun} from './RideRun';
import {BLOCK} from './Street';

export type District='estate'|'campus'|'country';
export const districtName={estate:'小区内路',campus:'园区内路',country:'郊区窄道'};
export function destination(place:string):District|undefined {
    if(/小区|公寓|社区|花园|住宅/.test(place))return 'estate';
    if(/园区|写字楼|大厦|中心|书房|科技园/.test(place))return 'campus';
    if(/郊|村|巷|乡/.test(place))return 'country';
    return undefined;
}
type Option=[label:string,seconds:number,response:string];
type Incident={kind:string,title:string,story:string,choices:[Option,Option]};
export const incidents:Incident[]=[
 {kind:'ball',title:'谁的球先到了？',story:'足球滚到了闸杆下。小朋友隔着护栏喊：“叔叔，它没带门禁卡！”',
  choices:[['请门卫收球',1,'门卫一脚停球，岗亭里传来解说声。'],['等球自己停',3,'球停了。起风了。球又开了一局。']]},
 {kind:'reader',title:'门禁认错人了',story:'屏幕对着外卖箱说：“您好，请摘下头盔。”门卫递来访客登记板。',
  choices:[['换个角度再扫',3,'屏幕换了个称呼：“您好，保温箱先生。”'],['出示配送码',1,'一声滴响，机器终于认出了正经工作的人。']]},
 {kind:'elder',title:'一车菜要先过',story:'奶奶拉着买菜车过门，葱叶扫到了感应器。闸机已经说了四遍欢迎回家。',
  choices:[['停车让奶奶先走',1,'奶奶把葱一抱，闸机终于能歇口气了。'],['请门卫开侧门',2,'门卫掏出一串钥匙，奶奶已经走到了。']]},
 {kind:'mic',title:'对讲机串台',story:'对讲机里传来一句：“几分熟？”你低头一看，按钮上贴着食堂的号码。',
  choices:[['回答全熟',3,'食堂回话：“全熟一份，下一位！”'],['改拨物业分机',1,'物业开了门，顺便问食堂今天吃啥。']]},
 {kind:'pass',title:'临时通行证',story:'园区闸机只认蓝色访客码。顾客发来两张图，一张蓝码，一张午饭菜单。',
  choices:[['扫蓝色访客码',1,'验证通过，你的午饭也拿到了工牌。'],['请前台代登记',2,'前台在来访人数一栏填了两位，算上了奶茶。']]},
 {kind:'bird',title:'保安队长换班',story:'门卫去拿登记本，一只鹅站上了脚垫。门卫喊：“别跟它对暗号！”',
  choices:[['礼貌地嘎一声',3,'它叫来了整个早班。门卫挨个劝退。'],['等门卫领它下班',1,'队长叼着菜叶，批准了本次通行。']]}
];
function seed(s:string){let h=17;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h}
export type Leg={area:District,entry:number,exit:number,place:string,incident?:Incident,done:boolean,opening:number};
export class RoadTrip {
    legs:Leg[]=[];
    pending?:Leg;
    constructor(run:RideRun){
        const scale=run.worldScale;
        const stops=run.mode==='pair'?[{place:run.pairBase.place,end:run.firstStop},{place:run.order.place,end:run.order.distance}]:[{place:run.order.place,end:run.order.distance}];
        let last=0;
        for(const [i,stop] of stops.entries()){
            const begin=last,end=stop.end*scale,area=destination(stop.place);
            last=end;
            if(!area)continue;
            // Choose a real tile seam. Never move an existing pickup or collision window.
            const ideal=begin+(end-begin)*(i ? .54 : .64);
            let entry=0,best=-Infinity;
            for(let at=BLOCK/2;at<end-32;at+=BLOCK){
                if(at<Math.max((this.legs[this.legs.length-1]?.exit||0)+BLOCK,begin+Math.max(i?27:80,(end-begin)*(i ? .31 : .48)))||at>begin+(end-begin)*.80)continue;
                const hazards=Math.min(...run.obstacles.map(o=>Math.abs(o.at*scale-at)));
                const stars=Math.min(...run.pickups.map(p=>Math.abs(p.at*scale-at)));
                const event=Math.abs(run.eventAt*scale-at);
                const score=Math.min(hazards,15)*2+Math.min(stars,7)+Math.min(event,29)-.29*Math.abs(at-ideal);
                if(score>best){best=score;entry=at}
            }
            if(!entry)continue;
            const exit=i===stops.length-1?Infinity:BLOCK*(Math.ceil(end/BLOCK+.25)+.5);
            const id=seed(run.assignmentId+'|'+stop.place+'|'+run.index+'|'+i);
            const pool=area==='estate'?[0,1,2,5]:[1,3,4,5];
            const clear=run.obstacles.every(o=>Math.abs(o.at*scale-entry)>8)&&run.pickups.every(p=>Math.abs(p.at*scale-entry)>4)&&Math.abs(run.eventAt*scale-entry)>16;
            const first=run.index===0&&i===0;
            const incident=area!=='country'&&clear&&(first||id%3!==0)?incidents[pool[first?0:(id>>>4)%pool.length]]:undefined;
            const done=run.distance*scale>=entry;
            this.legs.push({area,entry,exit,place:stop.place,incident,done,opening:done?1:0});
        }
    }
    section(at:number){return this.legs.find(l=>at>=l.entry&&at<l.exit)}
    approach(at:number){return this.legs.find(l=>!l.done&&l.area!=='country'&&l.entry>at&&l.entry-at<32)}
    advance(at:number){
        for(const leg of this.legs){
            if(leg.done||leg.area==='country')continue;
            if(!leg.incident)leg.opening=Math.max(0,Math.min(1,(leg.entry-at-22)/-14));
            else if(at>=leg.entry-5.6&&at<leg.entry){this.pending=leg;return}
            // Skip already traversed gates on resume or debug jumps.
            if(at>=leg.entry){leg.done=true;leg.opening=1}
        }
    }
    choose(run:RideRun,index:number){
        const l=this.pending,choice=l?.incident?.choices[index];
        if(!l||!choice||l.done)return;
        l.done=true;this.pending=undefined;
        run.time=Math.max(0,run.time-choice[1]);run.rideSeconds+=choice[1];
        run.held=false;run.speed=15;
        return choice;
    }
}
