/** Shared player-facing brand, used by native UI and platform/share art. */
export const GAME_TITLE='外卖骑手模拟器';

/** Full standard 健康游戏忠告, without abbreviation or paraphrase. */
export const HEALTH_NOTICE_TITLE='健康游戏忠告';
export const HEALTH_NOTICE_LINES=[
 '抵制不良游戏，拒绝盗版游戏。',
 '注意自我保护，谨防受骗上当。',
 '适度游戏益脑，沉迷游戏伤身。',
 '合理安排时间，享受健康生活。',
] as const;
// An instant local load must still leave the pre-game notice readable.
export const HEALTH_NOTICE_MIN_SECONDS=3;
