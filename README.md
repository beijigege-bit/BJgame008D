# 《外卖骑手模拟器》 BJgame008D

Cocos Creator 3.8.8 / TypeScript / 740×1334 竖屏。首版原生项目源码，不是网页试玩壳。

## 打开项目
1. 在 Cocos Dashboard 添加本仓库**根目录**，使用 Creator 3.8.8。
2. 双击 `assets/scenes/Rider.scene`，点击预览。大厅、3D 街区、骑手和 UI 由 `RiderEntry` / `RiderWorld` 运行时创建。

   **开发调试**  在离线预览或调试包的大厅或接单页顶部，点击 **GM → 确认清除**，即可清空本机订单、战绩、经验、装备和接单条件，从第一单重新开始。音效和录屏设置会保留。`?pilot=1` 到 `?pilot=3` 只重置当前试跑。正式包和使用服务端存档时隐藏此入口。

3. 手机横向滑动或点按左右虚影箭头切道。按住底部圆形火焰键加速，拖动时按钮跟手，横拖可同时切道。松手减速，按钮自动归位。桌面使用 A/D 或左右键切道，空格加速。系统首单固定，新手只能接受，经验解锁权限。
4. 当前首发 **微信小游戏**：构建发布面板选择微信小游戏，填写微信 AppID，竖屏构建后用微信开发者工具打开 `build/wechatgame`。首页与结算可主动分享给好友，右上角平台菜单可转发。
5. 后续抖音：同一工程在 Creator 选择抖音小游戏、填写抖音 AppID，打开 `build/bytedance-mini-game`，原生录屏及发布本单视频自动恢复；微信及 Web 不显示该入口。详见 [多渠道发布与验收](doc/Multi_Channel_Publish.md)。

## 已入工程
- 大厅和配送页顶部的喇叭按钮可开关音效，静音偏好保存在本机。骑行时轮胎声与风声跟随车速变化，切道、碰撞、奇遇和结算各有提示音。音量和触发间隔在 `assets/scripts/RiderAudio.ts` 调整，音频在 `assets/resources/sfx`。
- 30 笔系统订单、15 个奇遇事件、4 个职业阶段、3 种事件交互。配送包含 3D 街区、车道、障碍、餐品损耗、限时及到达停靠引导。
- 独立原生大厅、配送 HUD、奇遇及反转、小票、成长、接单条件、历史日志；15 个实时 3D 软陶奇遇微缩场景（含30个开场/反转状态）。原事件图保留为设计素材，不再在奇遇 UI 显示。
- XP 解锁装备与逐级接单条件；拒单 0/1/2/3 次；北京时间 05:00 重置当日数据，历史不删除；返回大厅保留已接单。
- SQLite 开发后台、订单/拒接事务、按天及生涯统计和服务器日界；默认本地保存，未配置生产后台域名。
- `RiderPlatform.ts` 按 Creator 编译平台选择 SDK，统一分享、录屏、网络、登录、存储、广告、安全区与振动能力。抖音录屏保留在 `DouyinRecorder.ts`；微信版不初始化录屏管理器。广告位与后台地址未配置，默认关闭。

## 3D 画面预览
[接单大厅](doc/previews/lobby.png) · [新手单车](doc/previews/bicycle.png) · [小电驴](doc/previews/scooter.png) · [青绿电动车](doc/previews/mint.png) · [熊猫战车](doc/previews/panda.png)

上述截图来自 Creator 3.8.8 浏览器预览。四张骑行截图分别使用 0、65、175 和 360 XP 查看四级装备。大厅和战绩截图使用独立预览存档中三单的结算记录。
本次新增 [15个奇遇3D模型总览](doc/previews/events_3d_mesh.jpg)，使用项目真实索引网格及顶点颜色在 Blender 离线渲染，不是游戏截图。预览图均不随游戏资源加载。

- `Courier.ts` 定义骑手、头盔、车辆与餐箱。主角头盔使用不透明护目面罩，去除眼睛、嘴和面部特征。共享单车的方便袋轻摆、电动车内部食材随车辆姿态晃动、传奇鸭风车转动。`RiderWorld.ts` 负责跟随镜头、轮胎转动、脚踏动作与街区循环。
- `Street.ts` 定义街区、车辆和障碍物。新增 `CityMotion.ts` / `CityActors.ts`：双向机动车道6辆移动汽车（轿车/出租车/送货车）、6名步行路人、2只散步宠物和3处店铺风车；独立车轮、摆臂迈步和尾巴摇摆，同一车道间距固定，远端/镜头后轮换，不侵入主角自行车道。动态背景不计入障碍碰撞；鹅仅在既有棋道范围内摆动、水洼微动。`ClayMesh.ts` 生成曲面网格并计算局部遮蔽。远景使用低面数版本。
- `Rider.scene` 的 RiderEntry 组件通过 `clay` 属性引用 `assets/resources/ui/Clay.effect`，负责暖光、雾和透明材质。弯道由 `Street.ts` 按固定路线生成，骑手、镜头、障碍物和停车区共用同一路径与切线。
- 各模式巡航预留 1 秒，普通单和急单满加速增益 45%，拼单 40%。余量与追时提示独立显示，计时、门岗、道路事件、原剧情与小票规则见[逐单数值表](doc/Rider_Balance_v6.md)。

## UI 风格基准
[接单大厅](doc/previews/lobby.png) · [配送界面](doc/previews/scooter.png) · [装备成长](doc/previews/gear.png) · [生涯战绩](doc/previews/career.png) · [长屏配送](doc/previews/ride-tall.png) · [长屏战绩](doc/previews/career-tall.png)

- 沿用奶油色圆角卡片、暖棕字、柔和阴影和软陶图标。主操作用金黄，装备成长用绿色，战绩用蓝色，骑行加速用珊瑚橙。共用按钮与图标在 `ClayUI.ts`。
- 场景的 `uiTexture` 引用 `assets/resources/ui/Clay.png`。卡片使用九宫格，胶囊按钮仅横向拉伸中段，阴影在触摸范围外单独绘制。图集开启线性过滤与多级纹理过滤。
- 运行游戏直接使用已生成的图集。修改美术时，可在项目根目录运行 `npm install --no-save --package-lock=false @napi-rs/canvas@1.2.1` 和 `node tools/bake-clay.cjs`，同步生成图集与 `assets/scripts/ClayFrames.ts`。保留现有的 `.meta` 文件以维持场景引用。
- 大厅采用侧后视角展示骑手，点击“开始跑单”查看派单详情。配送时保持镜头沿车道方向，顶部信息避开右上角平台区域。
- 装备卡预览实际车辆的轻微转台动作，达到经验阈值后自动换装。奇遇与反转通过同一软陶材质和独立 3D 渲染相机展示道具场景，不再出现人物正脸；接单、暂停、设置、日志、小票等复用统一卡片、层叠按压反馈与按钮颜色。生涯页按收入、餐品完整度和距离展示个人最佳订单。

## API / 测试
- Node.js 24+: `npm test`。覆盖订单、日界、成长、派单、SQLite、原生路线逻辑、事件控制、场景资源引用、录屏 SDK 模拟。
- 可选开发后台：`npm run backend`，仅监听 127.0.0.1:8080。Creator 浏览器预览测试时将 `RiderPlatform.ts` 的 `CHANNEL_CONFIG.web.apiBase` 改为本地 HTTP 地址，并设置环境变量 `RIDER_DEV_ORIGIN` 为实际预览 Origin。启用服务端模式后不静默降级为本地。正式端必须使用自有 HTTPS 服务、对应平台真实登录凭证的服务端校验、授权及防作弊校验。
- 已在 Creator 3.8.8 浏览器预览检查 740×1334 和 393×852 画面与触摸操作。自动测试覆盖图集引用、切片间距、长屏布局与进度条定位。微信/抖音实际包体、真机帧率、安全区和分享仍需目标平台验收。抖音另外验收录屏授权及视频发布；自动测试不等于 SDK 真机验证。

官方构建说明：[微信小游戏](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html) · [抖音小游戏](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-bytedance-mini-game.html)

## 提审资料
[基础信息与图标](doc/branding/Douyin_Submission.md)，仅供平台提交，不进入小游戏首包。

## 路线经验收集
- 每单固定4组、每组3枚薄荷色浮动3D经验星，按实际车身位置拾取，避开障碍、奇遇区和停车区。碰到时星体碎光、短提示音、`+1 EXP`飞入顶部经验槽；未拾取的星不会补发。
- 本单拾取经验在成功送达时与基础配送经验合并，另列于配送小票；失败、返回大厅重跑不提前入账。收入报表及成长条件保持原规则。后端按当前派单、路线与唯一经验星 ID 校验并去重。

## 首三单跑酷试验
- 前三单采用手工编排的障碍组和慢行标记。第 4 单起的普通订单按进度安排障碍。首四单依次介绍门岗、奶奶、足球、醉汉。剧情图使用 2D 漫画，道路上的骑手和动态角色保留 3D。
- Creator网页预览 URL 可附加 `?pilot=1`、`?pilot=2`、`?pilot=3` 分别体验独立临时存档，不覆盖正式进度；正式构建无此入口。
- [旧版首三单试验记录](doc/First3_Parkour_V4.md)仅供比较，当前参数见[配送平衡表](doc/Rider_Balance_v6.md)。
