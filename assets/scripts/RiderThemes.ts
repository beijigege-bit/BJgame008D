/** Theme cosmetics and the associated situational equipment traits. Unlocks never modify career rank. */
export const THEMES=[
 {id:'classic',name:'经典骑手',short:'经典',xp:0,primary:0xffb729,shade:0xe1921e,trim:0xfff3cf,accent:0x466585,mark:'原版职业装备'},
 {id:'lemon',name:'柠檬汽水',short:'柠檬',xp:0,primary:0xf4d94b,shade:0xc4ad2c,trim:0xfff7d4,accent:0x73a843,mark:'果片徽章 · 清爽外卖包'},
 {id:'ocean',name:'海盐航线',short:'海盐',xp:65,primary:0x359aab,shade:0x237183,trim:0xf4f4df,accent:0xf58c58,mark:'救生圈徽章 · 航海圆箱'},
 {id:'night',name:'星夜电台',short:'星夜',xp:175,primary:0x574b96,shade:0x342d6b,trim:0xc9e9f8,accent:0xeebc65,mark:'星星徽章 · 电台行囊'},
 {id:'lion',name:'福运醒狮',short:'醒狮',xp:360,primary:0xbc3939,shade:0x892c30,trim:0xffe3a2,accent:0x318d73,mark:'醒狮彩纹 · 福运宝箱'},
] as const;
export type ThemeId=typeof THEMES[number]['id'];
export type RiderTheme=typeof THEMES[number];
export function themeSpec(id:unknown):RiderTheme{return THEMES.find(t=>t.id===id)||THEMES[0]}
export function activeTheme(s:{xp:number;equipmentTheme?:unknown}):ThemeId{
 const t=themeSpec(s.equipmentTheme);return s.xp>=t.xp?t.id:'classic';
}
export function equipTheme(s:{xp:number;equipmentTheme?:unknown},id:unknown){
 const t=THEMES.find(v=>v.id===id);
 if(!t)return {ok:false,message:'未知主题装备'};
 if(s.xp<t.xp)return {ok:false,message:'需要 '+t.xp+' EXP 解锁'};
 s.equipmentTheme=t.id;return {ok:true,theme:t.id};
}
