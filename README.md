# 《我送外卖很快》 BJgame008D

Cocos Creator 3.8.8 / TypeScript / 740×1334 竖屏。首版原生项目源码，不是网页试玩壳。

## 打开项目
1. 在 Cocos Dashboard 添加本仓库**根目录**，使用 Creator 3.8.8。
2. 双击 `assets/scenes/Rider.scene`，点击预览。大厅、3D 街区、骑手和 UI 由 `RiderEntry` / `RiderWorld` 运行时创建。
3. 手机横向滑动切道，底部按住加速、松手减速；桌面 A/D、左右键、空格。系统首单固定，新手只能接受，经验解锁权限。
4. 抖音：构建发布面板选择 **抖音小游戏**，竖屏并填写自己的 AppID，再用抖音开发者工具打开生成的 `build/bytedance-mini-game`。录屏与视频发布调用真实 `tt` 接口，结算由玩家点击发布。非抖音环境会明确提示不可用。

## 已入工程
- 30 笔系统订单、15 个奇遇事件、4 个职业阶段、3 种事件交互。配送包含 3D 街区、车道、障碍、餐品损耗、限时及到达停靠引导。
- 独立原生大厅、配送 HUD、奇遇及反转、小票、成长、接单条件、历史日志；15 张独立原创软陶事件图。
- XP 解锁装备与逐级接单条件；拒单 0/1/2/3 次；北京时间 05:00 重置当日数据，历史不删除；返回大厅保留已接单。
- SQLite 开发后台、订单/拒接事务、按天及生涯统计和服务器日界；默认本地保存，未配置生产后台域名。
- `assets/scripts/DouyinRecorder.ts` 接口在 `RiderEntry` 接单、奇遇、结算、前后台生命周期直接调用。

## API / 测试
- Node.js 24+: `npm test`。覆盖订单、日界、成长、派单、SQLite、原生路线逻辑、事件控制、场景资源引用、录屏 SDK 模拟。
- 可选开发后台：`npm run backend`，仅监听 127.0.0.1:8080。Creator 浏览器预览测试时将 `RiderService.ts` 的 `API_BASE` 改为本地 HTTP 地址，并设置环境变量 `RIDER_DEV_ORIGIN` 为实际预览 Origin。启用服务端模式后不静默降级为本地。正式端必须使用自有 HTTPS 服务、真实抖音登录与防作弊校验。
- 当前环境未安装 Creator 或抖音开发者工具，不能宣称 Creator 编译通过或实际设备录屏发布成功；需进行引擎首跑、UI 安全区、帧率、包体、安卓/iOS 权限与分享真机验收。3D 网格目前为首版可玩白盒软陶风格，非交付级精细模型。玩法演进优先遵循 `doc/Delivery_FirstPlay_v3_2.md`，原 v3.1 保留。

官方构建说明：https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-bytedance-mini-game.html
