# 场景音效 V2

新增7个短音效，均为独立的32 kHz单声道64 kbps MP3，总计约43 KB，不新增背景音乐、不改变玩法。

| 文件 | 触发 | 制作来源 |
| --- | --- | --- |
| order_in | 首次展示系统新派单；拒接/刷新产生新ID；结算后新任务。回页签、重复渲染、继续旧单不重复 | 原创短双音通知 |
| order_accept | 成功接单后（已接单续跑仍使用旧自行车铃） | 原创轻确认声 |
| duck_quack | 路上真实鸭子障碍约14米以内首次接近、碰撞奇遇（1.5秒间隔防叠音） | 实录，见授权 |
| goose_honk | E06 大白鹅剧情开场 | 实录，见授权 |
| box_hit | 纸箱实际碰撞 | 原创纸箱闷撞和纸张摩擦拟音 |
| gate_up | 门岗真实放行，闸杆开始开或剧情确认开门；每个闸杆一次 | 原创马达与金属轻响拟音 |
| motor_horn | 机动车碰撞提示，替代普通撞击音 | 原创模拟短汽车喇叭 |

声效音量独立于背景音乐；沿用原音效开关、后台静音、销毁时停止播放。原XP、加速、转向、水坑、到达、配送等声效保留。鸭鹅叫声采用真实现场录音，非语音配音；UI与道具拟音由本项目生成。

## 录音来源与授权

- [Ducks snatching.ogg](https://commons.wikimedia.org/wiki/File:Ducks_snatching.ogg), Bert76, 2022-03-30, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). 官方原文件 SHA-1: 352ed7cc239838ca34639fc7f416e71092335d2e。节选1.37–2.77秒，滤波、淡入/淡出、响度调整、转单声道MP3。
- [Geese Honking (loud).ogg](https://commons.wikimedia.org/wiki/File:Geese_Honking_(loud).ogg), U.S. Fish and Wildlife Service, 美国政府职务录音（public domain / PD-USGov-FWS）。官方原文件 SHA-1: b82b7cc6962f40cc85b81b0c76cb0b4547680289。节选4.35–5.22秒，滤波、淡入/淡出、响度调整、转单声道MP3。
- 其他五个音效为本次原创程序拟音，无第三方音频样本。保留素材来源便于审查。
