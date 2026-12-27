# 游戏设置与双分享路径

## 原生界面

- 大厅齿轮、接单页右上齿轮 → 「游戏设置」。原「听单中」入口仍独立打开「接单条件」，设置里的「接单条件」返回设置后再回原页面，不修改当前系统派单。
- 背景音乐、游戏音效独立开关，保存本地配置；原音效、跑单反馈均保留。新增 114KB 原创轻柔合成器音乐（工具 `tools/make-lobby-bed.py` 可重建），首次玩家操作启动，前后台切换暂停/恢复。屏幕常亮需 SDK 实际支持；只有 native success 后才保存，重新进入前台后恢复已确认的偏好。没有模拟开启的假状态。
- 游戏推荐、评价、添加我的小程序、添加到桌面均有固定入口。不具备原生能力的宿主给予真实操作说明或明确暂不支持，不展示完成奖励、不自动引导或评价。
- 最下方主按钮返回原大厅 / 接单页；原装备成长从大厅底部进入。

## 平台能力表

| 功能 | 微信小游戏 | 抖音小游戏 |
|---|---|---|
| 屏幕常亮 | `wx.setKeepScreenOn`，失败不保存 | `tt.setKeepScreenOn` |
| 游戏推荐 / 评价 | 采用用户现有 BJgame006D 微信适配器中已接入的通用朋友推荐组件 openlink，`wx.createPageManager()` + `show({openlink})`；仅用户点击发起，不支持时指导平台更多菜单，不假装完成。 | `tt.createGridGamePanel({gridCount:"nine"})` + `show()`；依赖平台互推资源位/当前宿主；评价入口用实际 `tt.openFeedback` 反馈建议，不伪造五星评价 |
| 添加我的小程序 | 系统右上角菜单操作指引（如果实际菜单有该项目），未核实有小游戏可通用的直接收藏 API | `tt.showFavoriteGuide({type:"customize"})`，仅主动点击 |
| 添加桌面 | 系统菜单指引（设备和系统支持时）；未核实有小游戏通用直接 API | `tt.addShortcut`，仅主动点击 |
| 晒战绩 | 独立 740px 宽动态 PNG，`wx.showShareImageMenu({path})`（图片发送/收藏/下载），若 API 缺失才退化为实际图片预览/保存接口 | `tt.shareAppMessage({channel:"picture",extra:{picturePath:[path],...}})`，不是录屏或卡片 |
| 装备分享 | 实际游戏画布中装备展示区域 540×432 设计尺寸，按 SHOW_ALL 适配为实际 canvas 像素，导出 500×400 JPG，`wx.shareAppMessage({imageUrl,query:"from=gear"})` | 普通游戏 IM/分享卡片由平台配置素材，当前官方文档不支持以指定本地截图替代配置素材，因此按钮明确为「分享游戏」，不假称截图分享；图文发布与录屏路径仍独立 |

H5：真实 document Canvas 可导出 PNG 下载，不模拟微信能力；其他未支持宿主隐藏海报入口。没有自动提交评分、用户联系方式、真实收入或任何分享奖励。

## 战报美术与实现

`RiderShareArt.drawReport()` 从实际当前页面的数据生成整张图片，而非截取屏幕：标题、营业日、模拟净收入、扣减、当前级别、真实完单/安全单/拒接、柱状图、里程/违规/XP、当前统计页全部明细（包括滚动区不可见记录，最多十条 / 页，保留页数）以及安全骑行尾标。生涯荣誉页保留已选排名类型及三个真实最佳单次记录；无记录显示空态。图文不含真实姓名、头像、用户账号或虚假排名。字体使用中文系统字体 fallback，离线预览注册 Noto CJK，真机 Canvas2D 中文仍需要确认。

装备区新增烫金图鉴牌、星光装饰、等级及状态、车型/餐袋名称。左右翻页控件在截图区外。锁定的装备明确标记「未解锁 · xx EXP」，没有改变真实装备、经验或派单。导出只用实际 Creator 屏幕画布区域，失败显示提示，绝不退化为整个手机截图或静态伪造图。

## 预览与验收

- `doc/previews/feature-update/settings.jpg`：真实 RiderEntry 项目节点 + 发布图集的离线绘制预览，不是 Creator 截图。
- `doc/previews/feature-update/daily-poster.jpg`：实际海报渲染代码 + 6 条样例账本记录产生的独立完整图片。
- `node tools/preview-settings.mjs`：在配有 @napi-rs/canvas 和 Noto Sans CJK 的环境生成上面两张预览。
- 自动测试覆盖设置路由、常亮结果及本地状态、页面真实账本导出、十条明细未截断、5:4 裁切、多渠道图片发布、不同分享参数以及无宿主能力不报假成功。
- 真机仍需确认微信授权/图片面板、Canvas2D 中文 fallback、特定 GPU/基础库的 WebGL 截图、裁剪方向、系统菜单、常亮、不同屏宽安全区；抖音正式开放平台还需对应 AppID 的推荐资源位、图文发布与权限验证。当前不是正式宿主实测。

### 参考

- 微信官方 API 类型仓库（含 showShareImageMenu、shareAppMessage、Canvas.toTempFilePathSync、setKeepScreenOn 的参数和注释）：https://github.com/wechat-miniprogram/minigame-api-typings/blob/master/types/wx/lib.wx.api.d.ts
- 微信推荐与评价文档入口（本次在线读取不可用，复用已接入的 BJgame006D 适配器路径，正式版仍需真机验证）：https://developers.weixin.qq.com/minigame/dev/guide/open-ability/game-evaluate
- 抖音图文分享官方文档：https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/social-interaction/social-share-guide
- 抖音桌面快捷方式：https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/open-capacity/shortcut/add-shortcut
- 抖音收藏引导：https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/open-capacity/favorite/tt-show-favorite-guide
- 抖音小游戏推荐组件：https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/ads/tt-create-grid-game-panel
- 抖音常亮：https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/device/screen-intensity/tt-set-keep-screen-on

- 现有项目已接入的推荐组件参考：https://github.com/beijigege-bit/BJgame006D/blob/master/assets/scripts/platform/WeChatAdapter.ts
