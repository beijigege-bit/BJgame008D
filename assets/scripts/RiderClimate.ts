/** Assignment-stable scene and climate. No live-time or Math.random reroll on resume. */
export type SceneTheme='market'|'oldtown'|'newtown'|'countryside';
export type WeatherKind='clear'|'cloudy'|'rain'|'storm';
export type DayPeriod='dawn'|'day'|'dusk'|'night';
const SCENES:SceneTheme[]=['market','oldtown','newtown','countryside'];
const NAMES:Record<SceneTheme,string>={market:'商业街',oldtown:'老城区',newtown:'新城区',countryside:'城郊'};
const WEATHER:Record<WeatherKind,{name:string;bonus:number}>={clear:{name:'晴天',bonus:0},cloudy:{name:'阴天',bonus:0},rain:{name:'雨天',bonus:3},storm:{name:'大雨',bonus:6}};
const PERIOD:Record<DayPeriod,string>={dawn:'清晨',day:'白天',dusk:'黄昏',night:'夜晚'};
export type Climate={theme:SceneTheme;sceneName:string;weather:WeatherKind;weatherName:string;weatherBonus:number;period:DayPeriod;periodName:string;themes:SceneTheme[]};
function hash(s:string){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
/** Rain earns 3, severe rain 6 (game simulation units per completed delivery).
 * First 3 routes teach distinct city zones and readable climates; later assignments
 * vary with their persisted plot seed. Long routes transition into another zone. */
export function climateFor(p:{index:number;assignmentId?:string;plotSeed?:string;order?:any}):Climate{
 const i=Math.max(0,Math.floor(p.index)||0),seed=hash(i+'|'+(p.assignmentId||'')+'|'+(p.plotSeed||''));
 const theme=SCENES[i%SCENES.length];
 const weather:WeatherKind=i===0?'clear':i===1?'cloudy':i===2?'rain':i===3?'storm':
  seed%100<46?'clear':seed%100<70?'cloudy':seed%100<90?'rain':'storm';
 const period:DayPeriod=i===0?'day':i===1?'dusk':i===2?'dawn':i===3?'night':(['day','dawn','dusk','night','day','day'] as DayPeriod[])[(seed>>>16)%6];
 const themes=[theme];if((i>=3||p.order?.longTrial)&&Number(p.order?.distance)>=850)themes.push(SCENES[(SCENES.indexOf(theme)+1+(seed>>>22)%3)%4]);
 return {theme,sceneName:NAMES[theme],weather,weatherName:WEATHER[weather].name,weatherBonus:WEATHER[weather].bonus,period,periodName:PERIOD[period],themes};
}
export const lobbyClimate=climateFor({index:0});
/** At a recycled tile's absolute center only, never at its on-screen frame. */
export function themeAt(plan:Climate,at:number,routeWorldLength:number):SceneTheme{
 if(plan.themes.length<2||!Number.isFinite(routeWorldLength))return plan.theme;
 const edge=Math.round(routeWorldLength*.42/72)*72;
 return at>=Math.max(72,edge)?plan.themes[1]:plan.theme;
}
export function climatePalette(plan:Climate){
 const base:Record<DayPeriod,{tint:number[];sky:number[];haze:number[]}>={
 day:{tint:[255,255,255],sky:[172,216,231],haze:[247,231,201]},
 dawn:{tint:[239,224,220],sky:[160,186,218],haze:[254,194,170]},
 dusk:{tint:[252,199,159],sky:[163,160,219],haze:[254,185,142]},
 night:{tint:[151,177,226],sky:[34,49,91],haze:[82,101,151]}
 };
 const b=base[plan.period],dim=plan.weather==='storm'?.83:plan.weather==='rain'?.91:plan.weather==='cloudy'?.96:1;
 const gray=plan.weather==='storm'?.6:plan.weather==='rain'?.42:plan.weather==='cloudy'?.35:0;
 const blend=(a:number[],toward:number[],k:number)=>a.map((x,i)=>Math.round(x+(toward[i]-x)*k));
 const tint=b.tint.map(v=>Math.round(v*dim)),sky=blend(b.sky,plan.period==='night'?[36,53,77]:[125,142,153],gray),haze=blend(b.haze,plan.period==='night'?[81,99,122]:[177,190,194],gray);
 return {tint,sky,haze,fog:plan.weather==='storm'?.92:plan.weather==='rain'?.83:.75,wet:plan.weather==='rain'||plan.weather==='storm',night:plan.period==='night'||plan.period==='dusk'};
}
