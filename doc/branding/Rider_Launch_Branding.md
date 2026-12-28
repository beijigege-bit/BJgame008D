# 《外卖骑手模拟器》启动与加载界面

## 两阶段启动
1. Cocos Creator 3.8.8 引擎启动画面：暖黄软陶城市微缩景观 + 独立透明软陶立体字 Logo。工程 `settings/v2/packages/builder.json` 的 `splash-setting` 配置为 custom 背景/Logo、500ms、0.80 显示比例，维持原构建包配置。该画面仅在打包发布后显示，Creator 预览不显示引擎启动画面；请在目标微信/抖音构建任务中确认插屏设置未被平台覆盖。[Creator 3.8 官方项目设置](https://docs.cocos.com/creator/3.8/manual/en/editor/project/#splash-setting)。
2. 游戏内 Loading：晴朗城市、非机动车道上的骑手背影、摇晃奶茶、纸箱和鸭子，按用户提供的软陶角色参考图制作，保持原游戏的温润立体材质与喜剧方向。独立 Logo 保持长宽比；底部有圆润立体进度框、绿色填充、骑手进度标记、实际百分比及简短状态。真实服务初始化与三张奇遇素材预加载结束时才进入原大厅；无假进度。底部完整健康游戏忠告至少显示3秒，与实际加载并行；若加载超出3秒则不额外等待。初始化失败仅显示重试按钮，可再次初始化。可选奇遇素材预加载失败不会锁死游戏，事件单独加载素材。

## 资源
| 路径 | 规格 | 用途 |
|---|---|---|
| `settings/rider_splash_bg.jpg` | 740×1334 JPEG | Cocos引擎启动背景，不含Logo |
| `settings/rider_splash_logo.png` | 631×455 PNG RGBA | 独立Logo |
| `assets/resources/branding/loading_bg.jpg` | 740×1334 JPEG | 游戏内背景 |
| `assets/resources/branding/loading_logo.png` | 631×455 PNG RGBA | 游戏内Logo（与启动Logo完全相同） |

所有背景按实际屏幕 cover 裁切，不拉伸。Logo 与进度卡遵循上下安全区、保持比例；首场景序列化贴图引用包含两张 Loading 素材，不依赖游戏内远程图片。游戏内两张新增资源约 490 KiB；引擎启动资源约 448 KiB，实际小游戏包体由 Creator 构建决定。

## 效果预览
- [启动界面](../previews/branding/splash.jpg)
- [Loading界面](../previews/branding/loading.jpg)

上述预览使用工程实际素材及实际 Loading 节点树离线绘制，70% 为演示状态。不是 Creator 或微信真机截图。通过自动化测试检查首场景引用、真实进度、异步素材完成、失败重试、不同屏幕比例下背景覆盖；正式发布前仍需 Creator 打包与真机核对。

## 健康游戏忠告
Loading 下方以完整标题与四行标准正文显示，不缩略、不混入广告或提示。采用原新闻出版总署公布的[健康游戏忠告](https://zh.wikisource.org/zh-hans/%E5%85%B3%E4%BA%8E%E5%9C%A8%E6%B8%B8%E6%88%8F%E5%87%BA%E7%89%88%E7%89%A9%E4%B8%AD%E7%99%BB%E8%BD%BD%E3%80%8A%E5%81%A5%E5%BA%B7%E6%B8%B8%E6%88%8F%E5%BF%A0%E5%91%8A%E3%80%8B%E7%9A%84%E9%80%9A%E7%9F%A5)。3秒展示时间为项目设计，不是对平台审核时长的承诺。重试状态也保留全部忠告。
