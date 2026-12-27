# 《今天我是外卖骑手》多渠道发行 V1.0

当前首发渠道：**微信小游戏**。抖音不删除、不拆仓，待资质与发行准备具备后再次构建。同一个 Cocos Creator 3.8.8 项目，不在游戏内部提供切换渠道的菜单。

## 1. 分层及职责

- 共用层：`RiderCore`、`RideRun`、`RiderWorld`、`RiderEntry`、`RiderService`、`RiderAudio`，复用玩法、3D 美术、UI、经验、订单、装备、今日记录及总战绩。
- 平台层：`RiderPlatform.ts`。Creator 的编译常量 `WECHAT` / `BYTEDANCE` / `HTML5` 识别真实发布渠道。只访问所属 SDK（`wx` 或 `tt`），即使某平台兼容层同时注入两个全局名，也不跨 SDK 调用。Editor/Web 默认不模拟广告和分享成功。
- 特有模块：`DouyinRecorder.ts`，只由抖音渠道实例化有效原生录屏接口。原录屏、25 秒高光、显式点击视频发布均保留；微信和 Web 为不可用状态且不绘制相关节点。
- 各平台独有配置：`CHANNEL_CONFIG` 中分别填写各自的 API 域名、激励广告位及插屏广告位 ID、分享图片地址。不得跨平台共用广告 ID；AppID 由 Creator 构建面板填写，不提交密钥。微信图片可配置已审核 5:4 包内图或 HTTPS 图片，空时交给平台默认处理。
- 共用 UI 仅判断能力：不在玩法代码中到处写 wx/tt。未来接入平台时新增渠道标识、SDK 实现和对应配置，优先复用现有页面与状态机。

## 2. 功能矩阵

| 功能 | 微信 | 抖音 | Editor / Web |
|---|---|---|---|
| 大厅、订单、3D 配送、奇遇、经验拾取、升级 | 共用 | 共用 | 共用 |
| 今日/历史/总统计 | 本地存档默认开启 | 本地存档默认开启 | 本地存档 |
| 大厅分享入口 | 分享卡片 | 原录屏开关；无录屏能力时回退好友分享 | 隐藏 |
| 结算分享 | 分享给好友 | 发布本单视频，录屏真正就绪才能拉起；无录屏能力或关闭录屏时好友分享 | 不显示分享占位，“再跑一单”上移 |
| 原生顶部菜单 | wx.onShareAppMessage / wx.showShareMenu | 保留原生菜单；无录屏能力时注册普通分享 | 不注册 |
| 录屏、剪辑、视频发布 | 隐藏，不调用 tt，也不调用微信摄像头 | tt.getGameRecorderManager / tt.shareAppMessage(channel: video) | 隐藏 |
| 登录凭证 | wx.login | tt.login | 不启用 |
| 网络请求 | wx.request / HTTPS | tt.request / HTTPS | XMLHttpRequest |
| 广告适配 | wx.createRewardedVideoAd / wx.createInterstitialAd | tt 对应接口 | 不模拟成功 |
| 音效、存档、前后台 | Creator 音频、sys.localStorage、Game 事件 | 同左 | 同左 |
| 安全区 | wx.getWindowInfo 或 getSystemInfoSync，胶囊坐标 | tt 对应接口，缺失时回退原布局 | 保留原长屏适配 |
| 振动 API 预留 | wx.vibrateShort | tt.vibrateShort | 无操作 |

说明：现版不强制登录、不新增广告观看点或虚拟支付；未配置真实广告位不创建广告。分享只能经玩家操作触发，不承诺分享成功、不送经验或收入。广告接口仅在完整观看回调明确 `isEnded=true` 时返回 completed，实际业务奖励需要后续单独设计，不对无广告、失败、提前关闭、取消、分享替代发奖。登录为获取临时凭证能力，并非生产账号系统。收入数值及统计规则不变，显示明确为游戏模拟收入、扣减与酬劳，不展示人民币符号或提现暗示。

## 3. 微信构建（当前）

1. 拉取 main，在 Cocos Dashboard 使用 Creator 3.8.8 打开仓库根目录，预览 `assets/scenes/Rider.scene`。
2. 从项目 → 构建发布 → 新建构建任务选择 **微信小游戏**，启动场景 Rider，方向竖屏，填实际微信小游戏 AppID。构建模板 `build-templates/wechatgame/game.json` 仅固定竖屏，不覆盖生成的 AppID、引擎配置或分包。
3. 输出到 `build/wechatgame`（若修改构建任务名称则以实际输出目录为准），在微信开发者工具导入，选择真实 AppID。确认生成的项目类型是小游戏、非小程序。
4. 检查主包/分包大小满足后台要求。先关注引擎、软陶图集、音效和历史奇遇素材的实际构建大小；需要时按 Creator 官方分包指引调整，不能只凭源码大小声称过审。
5. 模拟器及 iOS/Android 真机验收：打开 → 大厅 → 系统派单 → 经验星 → 奇遇 → 送达 → 分享取消/回流 → 再跑一单 → 保存退出重进。微信端不应出现录屏设置、录屏状态、抖音发布器或占位按钮。额外检查较短屏、长屏、右上角胶囊、底部系统安全区，以及分享后音效和骑行操作恢复。
6. 按实际后台类目、主体及资质清单走 IAA、不申请虚拟支付的提审流程，完善自审、隐私指引、适龄提示、小游戏与小程序备案。当前默认离线存档，无生产服务器连接；如正式接入联网记录，按真实功能申报并补充合法域名、隐私及备案信息。

## 4. 抖音构建（后续）

仍使用同一 Rider 场景、Creator 构建发布选择抖音小游戏，填写对应抖音 AppID，输出 `build/bytedance-mini-game`。录屏偏好和当前订单状态保留；抖音平台具备原生录屏能力时才呈现录屏开关/结算发布。实际接单录制、后台恢复、25 秒高光剪辑、短视频发布、取消及重试由抖音真机验收。微信 AppID、广告 ID 或微信隐私授权不可复制使用。

## 5. 后台与广告

当前 `CHANNEL_CONFIG.wechat.apiBase`、`douyin.apiBase`、`web.apiBase` 为空，首发按本地模式运行。SQLite 开发后台仍可使用 `npm run backend`，仅浏览器开发配置可填本地 HTTP。两款小游戏的正式网络请求必须 HTTPS，后端需分别校验 wx/tt 登录 code，生成自身业务 token，配置域名、权限与风控。不要将 AppSecret 放到客户端。不得把现有匿名开发会话误用成正式身份认证。

微信和抖音独立应用沙箱，保留各自现有 `rider-native-v1` 与音效键，不清空存档，也不宣称两平台自动互通。跨渠道共享玩家 ID、进度、五点日界和后台统计需要真实服务端身份映射及用户许可，作为后续工作。

广告未配置，不新增实际广告、不自动播放，不模拟奖励。`showAd(kind)` 统一按当前渠道创建实例，异常/取消/超时安全结束。待流量主权限和真实广告 ID 就绪，再明确每个广告点和奖励、进行目标平台真机验证。

## 6. 验证证据与官方资料

`npm test` 覆盖共享玩法、SDK 隔离（即使另一端全局存在）、微信好友分享/菜单、抖音录屏保留、缺失 API 时无占位入口、安全区、真实配置前禁用广告、广告结束/取消/失败、存档兼容、登录/网络选择。Cocos API 使用测试替身，不代表实际 Creator 构建或平台真机验收。

- [Creator 平台编译常量](https://docs.cocos.com/creator/3.8/manual/zh/scripting/modules/engine.html)
- [Creator 微信小游戏发布](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html)
- [微信小游戏官方接口类型定义](https://github.com/wechat-miniprogram/minigame-api-typings/blob/master/types/wx/lib.wx.api.d.ts)
- [微信分享](https://developers.weixin.qq.com/minigame/dev/api/share/wx.shareAppMessage.html)
- [抖音分享](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/retweet/tt-share-app-message)
