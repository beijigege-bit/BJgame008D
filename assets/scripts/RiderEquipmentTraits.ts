import type {ThemeId} from './RiderThemes.ts';
/** No speed cap, traffic penalty, upgrade, income or dispatch rule is modified.
 * Values are game-control time constants and percentages of simulated food damage. */
export const VEHICLE_TRAITS=[
 {name:'轻盈穿梭',detail:'轻量切道 0.18秒 · 松手制动最快',limit:'巡航较慢 · 方便袋无基础防震',fit:'短途、密集障碍',shift:1,boost:1,brake:1},
 {name:'灵敏起步',detail:'加速响应时间缩短28% · 保持原电动车最高速度',limit:'切道比单车慢12% · 基础餐损减免18%',fit:'急单、通畅路段',shift:1.12,boost:.72,brake:1.08},
 {name:'双层防震',detail:'基础减免34% · 松手时水坑/颠簸再减22%',limit:'切道比单车慢20% · 考验提前避障',fit:'易洒餐品、雨天',shift:1.20,boost:1,brake:1.12},
 {name:'长途恒温',detail:'长单/拼单基础减免48% · 普通单27%',limit:'切道比单车慢25% · 不增加最高速度',fit:'70秒以上长单、拼单',shift:1.25,boost:1,brake:1.15},
] as const;
export const THEME_TRAITS={
 classic:{name:'通勤绑带',detail:'松手时水坑、颠簸餐损额外减6%',condition:'全部订单'},
 lemon:{name:'饮品卡座',detail:'易洒餐品松手时水坑、颠簸餐损额外减18%',condition:'易洒餐品（含饮料、汤面等）'},
 ocean:{name:'海盐防水',detail:'雨天/大雨松手时水坑、颠簸餐损额外减22%',condition:'雨天或大雨'},
 night:{name:'星夜反光',detail:'黄昏/夜晚障碍与路况提示提前显示',condition:'黄昏或夜晚'},
 lion:{name:'双层固定',detail:'长单/拼单后半程松手时水坑、颠簸餐损额外减20%',condition:'长单或拼单后半程'},
} as const;
type Context={mode?:string;order:{distance:number;fragility:number;longTrial?:boolean}};
type Weather={weather:string;period:string};
export const longDelivery=(p:Context,deadline:number)=>p.mode==='pair'||!!p.order.longTrial||p.order.distance>=800||deadline>=70;
export const fragileDelivery=(p:Context)=>p.order.fragility>=1.0;
export const wetDelivery=(climate:Weather)=>climate.weather==='rain'||climate.weather==='storm';
export const darkDelivery=(climate:Weather)=>climate.period==='dusk'||climate.period==='night';
export function themeApplicable(theme:ThemeId,p:Context,climate:Weather,deadline:number){
 return theme==='classic'||theme==='lemon'&&fragileDelivery(p)||theme==='ocean'&&wetDelivery(climate)||theme==='night'&&darkDelivery(climate)||theme==='lion'&&longDelivery(p,deadline);
}
export function equipmentProfile(level:number,theme:ThemeId,p:Context,climate:Weather,deadline:number){
 const v=VEHICLE_TRAITS[level]||VEHICLE_TRAITS[0],long=longDelivery(p,deadline);
 const steady=[0,.18,.34,long?.48:.27][level]||0;
 const earlyWarning=theme==='night'&&darkDelivery(climate);
 return {level,theme,steady,shift:v.shift,boost:v.boost,brake:v.brake,earlyWarning,long,themeActive:themeApplicable(theme,p,climate,deadline),fragile:fragileDelivery(p),wet:wetDelivery(climate)};
}
export type EquipmentProfile=ReturnType<typeof equipmentProfile>;
/** Extra effects never apply to hitting a person, car, box, barrier or any
 * other physical collision/story. Reinforce deliberate slowing, not boosting.
 * Multiplicative shock relief capped at 35% of post-floor damage; never zero. */
export function shockRelief(profile:EquipmentProfile,type:string,held:boolean,progress:number){
 if(held||!['water','bump'].includes(type))return {factor:1,label:''};
 let factor=1,label='';
 if(profile.level===2){factor*=.78;label=VEHICLE_TRAITS[2].name}
 if(profile.themeActive){
  const themeFactor=profile.theme==='classic'?.94:profile.theme==='lemon'?.82:profile.theme==='ocean'?.78:profile.theme==='lion'&&progress>=.5?.80:1;
  if(themeFactor<1){factor*=themeFactor;label+=(label?'＋':'')+THEME_TRAITS[profile.theme].name}
 }
 return {factor:Math.max(.65,factor),label};
}
export function recommendEquipment(rank:number,p:Context,climate:Weather,deadline:number):{vehicle:number;theme:ThemeId}{
 const long=longDelivery(p,deadline),wet=wetDelivery(climate),fragile=fragileDelivery(p);
 const vehicle=long&&rank>=3?3:p.mode==='urgent'&&rank>=1?1:(wet||fragile)&&rank>=2?2:p.order.distance<=460?0:rank>=1?1:0;
 const theme:ThemeId=wet&&rank>=1?'ocean':long&&rank>=3?'lion':darkDelivery(climate)&&rank>=2?'night':fragile?'lemon':'classic';
 return {vehicle,theme};
}
