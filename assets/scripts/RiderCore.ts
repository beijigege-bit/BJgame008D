// @ts-nocheck
'use strict';
// Explicit extension keeps the native Cocos bundle and Node development ledger on the same pure climate plan.
import {climateFor} from './RiderClimate.ts';
import {activeTheme,equipTheme as chooseTheme} from './RiderThemes.ts';
const GEAR=[
 {name:'新手骑手',model:'共享单车',bag:'方便袋',color:'#f4bd3d',xp:0,steady:0,risk:1,bonus:1},
 {name:'熟练骑手',model:'小电驴',bag:'保温箱',color:'#f59d3b',xp:65,steady:.18,risk:1.1,bonus:1.18},
 {name:'资深骑手',model:'青绿电动车',bag:'防震恒温箱',color:'#6cc6ad',xp:175,steady:.34,risk:1.22,bonus:1.35},
 {name:'城市传奇',model:'熊猫战车',bag:'传奇保温箱',color:'#f5ead8',xp:360,steady:.48,risk:1.35,bonus:1.6}
];
const foods=['满杯奶茶','招牌麻辣烫','小笼包','冰镇柠檬茶','双人米饭','巨无霸汉堡','手工水饺','网红蛋糕','豆浆油条','热乎面条'];
const shops=['阿姨的早点铺','小城奶茶铺','巷口面馆','街角便当','不烧心小馆','金牌烘焙'];
const places=['阳光小区','春风公寓','星光写字楼','幸福社区','梧桐巷','城南广场','城市书房','锦绣花园','邻里中心','蓝天大厦'];
const remark=['请放门口，辛苦啦','汤要稳稳送到哦','到了先发消息','请确认楼栋','谢谢骑手，安全第一','今天就想吃顿热的'];
const orders=Array.from({length:30},(_,i)=>({id:'O'+String(i+1).padStart(2,'0'),food:foods[i%10],shop:shops[i%6],place:places[(i*3+1)%10],note:remark[i%6],distance:380+(i%5)*40+(i>19?55:0),fare:12+(i%6)*2,exp:15+(i%4)*3,fragility:[1.25,1.18,.65,1.1,.7,.6,.65,1.05,.85,1.15][i%10],district:'城南街区'}));
const events=[
 {id:'E01',title:'手搓导航',icon:'🗺️',kind:'choice',hook:'顾客：你往右边那棵长得特别左的树走！',prompt:'小区有三棵歪脖子树，怎么办？',options:['按顾客说的猜','停车核对门牌','一路鸣铃找人'],correct:1,good:'顾客：我画了3版地图，最后还是门牌救了我！',bad:'这张地图连绘制者都看不懂。重新核对地址！',tag:'手搓导航大师',prop:'map'},
 {id:'E02',title:'电梯成精',icon:'🛗',kind:'timing',hook:'电梯：本梯今日兼职做观光车。',prompt:'门完全打开时点击「进梯」，别抢关门！',good:'电梯终于直达了！里面全是抱着外卖的人。',bad:'没赶上没关系，等下一趟更安全。',tag:'电梯有它自己的想法',prop:'elevator'},
 {id:'E03',title:'不烧心挑战',icon:'🍲',kind:'balance',hook:'顾客：这碗汤要是能原封不动到，我叫你师傅。',prompt:'长按稳住，松开校正。让指针在绿色区坚持3秒！',good:'顾客当场给汤拍了开箱视频：一滴都没少！',bad:'汤晃了，顾客还是感谢你安全送达。',tag:'不烧心配送',prop:'soup'},
 {id:'E04',title:'AI替我点外卖',icon:'🤖',kind:'choice',hook:'AI：正在为您生成一份符合战略规划的早餐。',prompt:'AI追加了18条矛盾备注，怎么办？',options:['全部照做','核实最终有效需求','请AI自己骑车'],correct:1,good:'顾客：我只是想吃个包子，AI给我写了董事会方案。',bad:'需求冲突了，重新确认再配送。',tag:'人类客服战胜AI',prop:'robot'},
 {id:'E05',title:'门禁不认人',icon:'🚧',kind:'timing',hook:'保安：这位骑手，今天门禁只认通行码。',prompt:'在绿色「通行确认」区点击确认，等待抬杆完全打开。',good:'保安一抬杆：你比业主还熟悉流程！',bad:'确认没通过，按规定登记再进。',tag:'文明通行第一名',prop:'gate'},
 {id:'E06',title:'鹅厂的鹅',icon:'🪿',kind:'choice',hook:'一只大白鹅在道边举起翅膀：先等等！',prompt:'它正慢悠悠横穿小路。怎么做？',options:['停下来让它过','按喇叭追它','从危险缝隙穿过去'],correct:0,good:'鹅走到另一边，还对你点了个头。',bad:'鹅被吓到了，停下等它安全离开。',tag:'大白鹅五星好评',prop:'goose'},
 {id:'E07',title:'全公司的大结果',icon:'🎉',kind:'choice',hook:'顾客：麻烦别敲门，我们开会还没结束。',prompt:'餐品到了，按备注怎么交付？',options:['使劲敲门','静音消息确认放门口','直接进入会议室'],correct:1,good:'会议室全员鼓掌：今天唯一准时到的！',bad:'打扰开会了，重新温柔确认交接。',tag:'全公司唯一准时到的人',prop:'office'},
 {id:'E08',title:'红灯的神反转',icon:'🚦',kind:'choice',hook:'订单倒计时紧，路口亮起红灯。',prompt:'安全时钟已经暂停，等还是抢？',options:['等待绿灯','抢行','逆向绕过去'],correct:0,good:'顾客主动发来消息：别急，安全第一！',bad:'违规意图被安全系统拦停，完成规范引导。',tag:'安全到家大结果',prop:'signal'},
 {id:'E09',title:'猫经理查岗',icon:'🐱',kind:'timing',hook:'门口橘猫趴在收餐垫上，拒不让路。',prompt:'等它抬腿离开垫子，绿条出现时点击交付。',good:'橘猫径直走进屋里，原来它是来接主人的。',bad:'再等等，别碰它，安全交付。',tag:'猫经理通过',prop:'cat'},
 {id:'E10',title:'奶茶的地震测试',icon:'🥤',kind:'balance',hook:'备注：去冰、少糖、满杯，必须像地球一样稳定。',prompt:'维持3秒稳定区，别让满杯奶茶晃出。',good:'顾客拿水平仪来验收，居然通过了！',bad:'有些晃动，以平稳为先。',tag:'手持水平仪',prop:'tea'},
 {id:'E11',title:'一人公司',icon:'💼',kind:'choice',hook:'顾客：请交给行政、财务、老板。三个名字是同一个人。',prompt:'核对收餐人，怎么处理？',options:['分三份放置','向本人确认并一次交付','让他本人签三次'],correct:1,good:'对方换了三副眼镜：三部门一致同意五星好评！',bad:'重复交付不行，确认是同一份订单。',tag:'跨部门协作专家',prop:'office'},
 {id:'E12',title:'减速带交响乐',icon:'🎵',kind:'balance',hook:'前方减速带一个接一个，像在给奶茶打节拍。',prompt:'保持平稳，三次绿色提示时松开加速！',good:'路过咖啡店：你是今天唯一没把汤变泡沫的。',bad:'带一点晃动也没关系，低速稳稳通过。',tag:'稳汤艺术家',prop:'bump'},
 {id:'E13',title:'门牌密码学',icon:'🔎',kind:'choice',hook:'101、101A、101甲，三个门牌正好并排。',prompt:'顾客给出线索：蓝色门框＋门牌甲。',options:['101白门','101A黑门','101甲蓝门'],correct:2,good:'顾客：恭喜解锁本小区最高级密码！',bad:'不擅自放下，重新核对门牌。',tag:'门牌侦探',prop:'map'},
 {id:'E14',title:'雨天开箱',icon:'☔',kind:'timing',hook:'雨越下越大，顾客举着超大伞来接餐。',prompt:'等伞完全撑开，在绿色区域点击交接。',good:'雨伞像个小屋，顾客送你一个超响的感谢。',bad:'先遮好餐品，再安全交接。',tag:'雨天友好型骑手',prop:'umbrella'},
 {id:'E15',title:'生日反向惊喜',icon:'🎂',kind:'choice',hook:'备注：偷偷送来蛋糕，不要叫名字。',prompt:'发现顾客就在楼下，怎么处理？',options:['大喊生日快乐','按备注私下确认交付','拿蛋糕自拍后送'],correct:1,good:'全家从窗边探出头：骑手也收获了一块祝福！',bad:'先保持惊喜，核实收餐人。',tag:'惊喜保密员',prop:'cake'}
];
// Event timing and punchlines are authored independently of route difficulty.
// Each branch is a real choice (or pass/fail of a skill action).
const PARK_EVENTS=new Set(['E02','E07','E09','E11','E13','E14','E15']);
const RESULT_COUNTS=[11,12,13,14];
const SCRIPT={
 E01:[
 '第一棵树旁站着树牌：我一点也不左！|走到树下发现导航指的是盆栽|顾客发来地图，北朝下还带着美食广告|右拐进停车位，树是车上的空气清新剂|树荫下的大爷说三棵都是他种歪的|顾客补发照片，树已经被修成圆球|地图把儿童滑梯画成了大桥|歪树后面是楼栋背面，重新核地址|顾客用自拍杆给树拍了证件照|猜的路线进了小区宣传栏，被贴上寻路启事|另一棵树挂着“别问我，我刚搬来”|顾客家的门牌比导航图字还大|树旁的快递员也拿着同款谜题|地图最终发现是顾客梦里那条路',
 '门牌下面贴着一张“恭喜通关”|顾客拿出三版地图，最终选了最短的门牌|物业把门牌照洗成了游客明信片|顾客承认图里那棵树是早餐油条|牌号对应上了，门口的鹦鹉喊了一声到了|下一位顾客也来抄你的门牌笔记|门牌是镜面的，顾客贴了正确方向箭头|门牌旁还挂着顾客亲手画的小路示意|顾客给正确楼栋盖了“小区金牌”章|树下站着一队同样看不懂图的居民|定位终于重合，手机居然弹出“欢迎回家”|顾客将手绘地图改名为《抽象派作品》|楼栋号藏在巨型招财猫旁，猫还点了头|物业送出一张文明寻路荣誉贴',
 '铃声引来广场舞领队，误以为开场了|小狗追着响声，把玩具球送到车旁|小区提醒低声通行，顾客正睡午觉|保安指了指禁鸣牌，请先安静核对地址|两位居民以为冰淇淋车来了|树上鸟叫一声，似乎在回铃|物业广播提醒文明骑行，先收起车铃|顾客以为门铃坏了，换成静音消息|附近自行车一起寻找谁的铃响了|大爷以为自行车修理铺开门|铃铛响得像下课，小朋友都看向校门|小猫把铃声当开饭铃，跑去食盆旁|顾客误以为快递柜在叫号|树没给答案，门牌终于给答案了'
 ],
 E02:[
 '电梯门一开，整梯都拿着外卖|电梯播报欢迎来到一楼景点|邻居让出位置，电梯变成餐品专列|电梯先播放了一段升降版生日歌|显示屏写着今日不接加班订单|同乘的大爷按亮了“满载幸福”提示|电梯安全到层，门外顾客抱着欢迎牌|电梯镜子照出了五杯奶茶排队合影|楼上阿姨给骑手留了干净休息凳|电梯刚到就收到顾客远程开门消息|电梯里一位小朋友担任临时楼层播报员|楼层数字跳到目的地，传出夸张胜利音|电梯门打开，顾客正展示手画直达票|物业给电梯贴上了“今日最快是守规矩的人”',
 '关门提示响了，电梯说下次再来|下一趟电梯播放“请珍惜相遇”|这趟满员的乘客隔着门挥了挥手|电梯门关闭，里面的盆栽仿佛也在告别|顾客发消息说不急，先喝口水|电梯刚升走，楼梯口的楼层牌提醒别急|下一梯到时恰好有人主动让出位置|电梯等候屏弹出一张静心提醒|物业提示请勿扒门，下一趟马上到|刚错过的电梯居然装满了办公椅|显示屏说“期待我们下一次重逢”|等候时顾客下楼，省掉了电梯旅程|下一梯里只有一个巨大的气球|保安笑称本梯今日客满，先候下一班'
 ],
 E03:[
 '顾客举着水平仪验收，汤面稳如镜|一碗汤拍出来像湖面风景|顾客当场给汤封了“静止之王”奖|盖子掀开时葱花排成整齐一圈|顾客拿量杯表示服气，纸巾都用不上|汤碗里的豆腐平安地保持原阵型|顾客把你的配送照片放进家族群夸奖|一旁的小孩给汤做了不洒测试记录|顾客认真为这碗汤举行抵达仪式|店家提议把平稳曲线贴到后厨|碗盖下香气冒出，顾客宣布今晚庆功|青菜浮成一枚爱心，顾客说运气来了|顾客拿着纸杯接漏水，结果纸杯空空|汤和原始照片一模一样，顾客拿出对比照',
 '汤晃成小波浪，顾客先检查密封|碗盖沾了几滴汤，补上餐品说明|顾客问是否刚演出过交响曲，重新整理餐品|葱花从左浮到右，顾客给汤命名海浪汤|顾客先提醒别加速，汤也需要假期|碗内食材重新排队，安全检查后交付|店家建议加一层固定托，避免下一单晃动|豆腐变成了拼图，顾客笑着提醒平稳骑行|汤面慢慢归位，顾客说先别急着掀盖|餐盒里像开过小型运动会，先整理再送|顾客举起空杯说这次没拿稳，先处理餐品|盖子上的汤滴组成一个问号，先说明情况|汤匙躺倒了，顾客笑着让汤“休息一下”|顾客点评小风浪不宜出航，提醒稳稳送'
 ],
 E04:[
 'AI要求包子横着站立，店员传来一串问号|早餐战略书写到第十二页，包子快凉了|AI备注要求去糖又全糖，系统提示重新确认|顾客收到附加七版早餐方案，决定删掉六版|AI要求筷子同时放左又放右，厨师选择等待|备注说给油条写周报，店员停止操作|AI想算卡路里，结果把小笼包算成星球|AI把不加冰翻译成把冰单独送，顾客撤回|备注把餐盒颜色写成了品牌战略报告|AI要求配送到星期八，订单被拦回确认|AI发来一张空白需求表，称极简设计|备注让早餐先参加会议，顾客要求重来|AI为芝麻粒编号，后厨等真实要求|AI建议包子开机重启，包子坚持当食物',
 '顾客确认只要一个包子，AI发来结案报告|核实以后，18条备注只剩“别忘了筷子”|顾客撤掉AI生成的早餐发布会|真正的需求是不要香菜，AI生成了地图|AI认输并把一句“谢谢”扩写成三页颂词|顾客改用语音说要热的，备注终于简洁|AI为你的核实动作授予高效沟通徽章|店员把“战略包子”改回普通肉包|顾客确认袋子够用，不需要AI建议的保险箱|AI重写需求成两字：吃饭|顾客笑称AI的第一份周报被包子审核了|核实后顾客发了一张“人类客服”奖状|AI替顾客总结：一口包子胜过三页计划|店员打印真实备注，只有温暖两个字',
 'AI申请自动驾驶权限，被系统拒绝|AI说没手握车把，顾客只好重新确认|机器人生成骑行教程，骑手只接受真实订单|AI发来虚拟工牌，明确不能代替骑手|机器人贴了满电标志，实际连车轮都没有|AI问路口是否支持复制粘贴，先停下确认|AI给自己开了十单，系统撤销了虚拟任务|机器人写辞职信，说包子不走数据线|AI尝试把外卖压缩成附件，店员说不行|顾客关闭助手，亲自用一句话确认|AI表示道路不存在撤销键，请人工确认|机器人设计一辆会飞的车，只留在屏幕里|AI自称赛博骑手，系统请它先当客服|AI提交一张零公里报告，仍需要真人核实'
 ],
 E05:[
 '保安核对通行码后盖了一个巨大笑脸章|栏杆抬起像敬礼，保安提醒慢慢走|门禁显示欢迎，顾客打字谢谢|通行码扫完，保安说你比他还熟练|栏杆上贴着安全通过奖贴纸|物业小喇叭播报文明配送已确认|保安给你指了专用停车区，地图瞬间简单|门禁识别成功，旁边的猫也扬起尾巴|保安记录正规通行，顺手给你一杯温水|栏杆放行时保安把扭曲导航画改正|顾客说今天是门禁第一次没闹脾气|等候区的牌写着“遵守流程通关”|扫码成功后物业广播赞许了一秒钟|保安说通行码和早餐是今天的最佳搭档',
 '扫码差了一格，保安请重新登记|门禁发出一声委屈提示，等待人工协助|通行码屏幕太亮，物业帮你调整位置|门禁切到了下一位访客，按顺序重试|保安亮出登记板，上面画了一只笑脸|栏杆没完全升起，安全提示请停稳|物业系统说网络打哈欠了，稍等片刻|顾客重新发码，备注从十二行变一行|通行码失效，保安协助确认有效凭证|门禁响起“滴”，保安说这次滴得不对|设备等待重启，先在安全区靠边|识别框错过了二维码，物业教你正确操作|保安翻出今天的手写登记册，字像书法|顾客下楼核验身份，等待规范放行'
 ],
 E06:[
 '鹅过马路后回头点了个礼貌赞|鹅带着三只小鹅排成一字过街|鹅把路边叶子叼到一旁，像在指挥交通|鹅走完斑马线，旁边大爷鼓掌|鹅摇头晃脑，好像颁发文明骑行奖|鹅一脚踩进水坑，甩甩翅膀离开|鹅站到路对面，摆出了巡视员姿势|鹅群让最后一只小鹅先过，队伍格外整齐|鹅走远后，一只猫也开始安静横穿|鹅像认出了你，抖两下翅膀告别|鹅把草茎当指挥棒，迈着方步走完|一位爷爷说这是全村最遵守秩序的鹅|鹅过街完毕，远处鹅群响起合唱|鹅回到草丛，草地成了临时贵宾席',
 '鹅被铃声惊到，安全系统提示停下|鹅把喇叭当挑战信号，工作人员请你等待|鹅突然招呼同伴，路口不得不暂停|鹅伸长脖子鸣叫，像在投诉噪声|鹅停在原地不走，安静后才恢复通行|附近居民举起文明通行提示牌|饲养员出面安抚鹅群，骑手停稳|鹅群误以为集合，现场更忙了|铃声惊醒草丛小鹅，先等待它们离开|鹅朝远处叫了一声，路口安静下来才走|鹅用翅膀挡住眼睛，先停止鸣笛|鹅站成一排，像在开听证会|鹅转身进草丛，保安提醒必须礼让|邻居拿出手机展示禁鸣提示，先改正',
 '危险缝隙被系统拦停，大鹅慢慢过去|路侧栏杆提醒禁止抢道，先等安全区|鹅群忽然排长队，系统要求规范停靠|草丛小鹅正要跟上，禁止钻缝|路口出现让行动画，先等队伍过完|鹅摇椅般来回走，只能耐心等|安全员伸手示意停，危险动作被取消|另一侧也是行人通道，禁止切过去|鹅停下来理羽毛，系统提醒保持距离|队尾的小鹅掉队了，礼让后再通行|鹅群组成扇形，所有绕行企图被拦下|鹅跨过水坑后才让出路面|路口摄像提醒文明骑行，禁止抢行|等待片刻鹅群离开，正确路线重新开放'
 ],
 E07:[
 '大声敲门惊动会议投影，先发静音消息|会议暂停了一秒，全员以为主持人拍桌|门外传来回声，保安提醒办公区安静|顾客误以为火警演习，赶紧核实身份|会议室把敲门当倒计时，先改轻声联系|同事递出静音牌，等对方回复再交付|刚好麦克风开着，敲门声成了会议背景音|会议室还在讨论噪声管理，真巧|顾客在门上贴“消息即可”，请按备注确认|同事以为排练鼓点，顾客示意停止|投影仪突然显示下一页，误会后重新交接|顾客发来“我在开会”，请静静等候|办公区提示门铃暂停，勿再敲门|三只办公室玩偶都像被敲门吵醒',
 '顾客发来静音表情包，会议继续|手机无声一震，顾客宣布准时午饭到|全员悄悄举起大拇指，没有打断会议|顾客给你的静音服务颁了无声金牌|门口收餐架摆着欢迎纸条|顾客把“外卖到了”写在便签递给同事|会议纪要上追加文明交付典范|顾客回了一个超长的感谢动图|会议室全员靠表情包鼓掌|顾客说今天唯一按时的是饭|对讲屏无声亮灯确认，交付成功|同事称你是隐身配送大师|顾客把收餐区布置成微型迎宾台|会议结束顾客给你发来一份幽默感谢信',
 '办公门禁提示未经允许不能入内，先联系|会议室有保密标识，请停在公共交接区|刚到门口行政伸手示意勿入，先核实|顾客回复请放门外，重新遵循备注|系统阻止擅自入内，会议继续进行|玻璃门旁贴着访客登记，按流程交接|会议屏正在播放内部资料，请保持距离|访客牌没有权限，请在收餐台等待|门口有专用外卖架，不需进入办公区|前台把你引到正确交付地点|会议室全员戴耳机，进入请求未获授权|保安提醒隐私保护，再进行规范交接|门牌指明仅员工可进，先发消息|行政带收餐人到公共区完成交付'
 ],
 E08:[
 '绿灯亮时顾客发来安全到家优先|十字路口的卡通灯给你一个绿色微笑|旁边爷爷伸出大拇指，红灯时间变成休息|红灯倒数结束，餐品仍稳稳坐在箱里|一队斑马线行人通行完毕后礼貌挥手|交警安全提示牌写着准时不等于抢行|红灯变绿的瞬间，车篮里的玩偶弹了一下|顾客补发消息：饭不会生腿跑|安全系统记录零违规，绿灯如期开启|邻车礼貌等待，大家整齐出发|绿灯亮起，语音播报文明骑行加分|红灯期间你正好核对了下一个路口|顾客说宁可等汤不洒，不要急着送|路边电子屏播放今天第一个安全通行笑脸',
 '抢行企图被系统拦下，必须等绿灯|警示灯弹出文明骑行提示，计入一次错误|斑马线上有行人，车辆保持停止|红灯还有几秒，安全系统拒绝移动|旁边交警伸手示意等待，禁止越线|红灯前弹出安全教育卡，不接受抢行|安全系统说道路不是游戏传送门|红灯倒计时不能跳过，必须耐心等待|顾客主动劝别闯灯，系统已阻止|路边屏提示珍爱生命，先停在停车线|系统取消加速动作，重新等待通行|绿灯即将亮起，抢行请求仍不允许|系统锁住危险方向，骑手停在合法位置|行人走完之后还须等绿灯才可出发',
 '系统禁止逆行，回到正确车道等待|对向车道安全标识闪现，逆行被取消|导航箭头变红：不可以倒着走|路口交警指引正确前进方向，先停稳|安全护栏提醒不得绕行，等待绿灯|对向车辆正常行驶，系统阻止变道|危险操作被拦停，重新遵守红灯|系统画出正规路线，禁止穿越隔离线|顾客说反方向不是捷径，先等绿灯|道路箭头不接受反转，取消逆向请求|系统提醒对向行车风险，保持停车|安全教育卡显示正确路线，不允许抄近道|前方绿灯尚未开放，车辆不得进入路口|逆行路线从引导图删除，按正确车道通行'
 ],
 E09:[
 '猫经理起身，尾巴扫过验收垫|橘猫让路后钻回纸盒，仿佛完成交接|猫绕着餐袋走了一圈但不碰它|猫从垫子移开，顾客请你放心交付|猫走到窗边，给了一个慢眨眼|猫趴到自己的专用垫，收餐区空了|橘猫让路后蹲坐，像盖了一枚无声章|顾客亮出猫经理的工牌，原来只是宠物|猫挪了窝，顺便露出门口收餐提示牌|猫走去抓板磨爪，交付安全完成|猫尾巴高举，像一面验收通过小旗|猫先去喝水，再由顾客顺利收餐|猫钻进隧道玩具，门口终于畅通|猫坐在一旁目送骑手离开，顾客发来感谢',
 '猫打了个哈欠但没起身，先等等|猫翻了个身，收餐区还是被占用|猫尾巴甩了一下，别碰它，联系顾客|猫慢悠悠伸懒腰，交付动作暂停|猫盯着玩具球，还没给出通行空间|猫把垫子当王座，需顾客温柔引导|猫正午睡，保持距离等它自然离开|顾客请先等等，猫正在观察陌生人|猫伸出爪子但没离开，请勿靠近|猫换了姿势，安全空间仍未出现|猫把头埋进前爪，索性先联系主人|猫向门内喵一声，顾客来协助收餐|猫慵懒地看了眼餐袋，保持封装等候|猫还在垫子上巡视，重新等待绿灯'
 ],
 E10:[
 '顾客用水平仪宣布奶茶稳定优秀|满杯波纹停了，珍珠排成一圈|顾客对着奶茶发出重力研究报告|吸管袋还是干的，顾客把它当奖状|奶茶没有沾盖，店员远程点赞|珍珠们仿佛召开了整齐的小会议|顾客拍杯壁水线，称今天地球自转很稳|奶茶从箱中拿出时，冰块快乐响了一声|顾客开箱拍了一张水平线特写|店员为这份配送绘了零损耗曲线|杯面稳到倒映窗户，顾客说像小池塘|顾客拿起纸巾，发现根本不用擦|奶茶成功通过“晃动审计”，顾客举杯庆祝|珍珠静静落在杯底，顾客点赞平稳配送',
 '奶茶泡沫晃到杯盖，先检查密封|顾客笑称珍珠坐了次过山车，先稳住餐品|杯中波纹太活跃，补充防震托|奶茶表面画了半圈，顾客先确认是否漏出|顾客提醒别追赶倒计时，先保护餐品|奶茶杯壁挂了沫，须擦干外包装|冰块撞了几下杯壁，停车检查后再送|珍珠从一侧跑到另一侧，先校正固定|顾客举起水平仪发出“需要整改”提醒|餐袋里轻轻响动，重新固定奶茶|顾客说小小地震过后需要安全检查|杯盖附近晃出痕迹，先联系说明|奶茶像练过摇摆舞，顾客提醒稳住|杯子并未倒下，先停稳重新整理'
 ],
 E11:[
 '顾客说一份饭没法分给三个岗位|行政署名想吃菜，老板署名想吃肉，终于核对|同一个人换三副眼镜，系统提示不要分餐|财务给另外两个自己开了零元单，先核实|顾客本人制止分餐，订单实际只有一份|三块工牌排在桌上，但饭盒只有一个|顾客抱着一个餐盒说别给我拆成三场午餐|行政和财务备注相撞，重新确认收餐|同一个人发来三条消息，全部撤回两条|老板任命自己为午餐管理员，先确认|顾客画了张部门关系图，中心只有一个头像|同一人说我只一张嘴，别让包装受伤|财务算错份数，自己纠正后一单交付|三个岗位联合发表声明：原封交到本人',
 '顾客切换三副眼镜宣布一致通过五星|三张工牌挂在一个收餐架，确认本人后签收|老板给自己发餐补，感谢你没重复交付|行政手拿公司印章，财务举着计算器，都是同一人|一个人发来三个谢谢，订单仍只一份|顾客用三个表情包代表三个岗位致谢|一份饭顺利送到，老板说今天全员到齐|收餐人自己写了三部门联合感谢信|顾客用自己的手递出一张统一签收条|行政和财务当场同意午餐休会|顾客宣布三个岗位共同吃同一份热饭|公司组织架构图改为一位午餐负责人|顾客给你的核实流程盖上自制荣誉章|老板自己鼓掌，代表全公司感谢配送',
 '顾客签一次就够了，系统拒绝重复记录|三支笔摆在桌上，收餐人说只需要一支|财务本人说三签会把账做重，先停止|订单提示签收人只有一位，不可重复交付|顾客画了三个签名后发现是同一名字，删掉两份|老板宣布会议取消，收餐改为一次确认|行政拿出印章，系统提醒不能代替真实确认|顾客的工牌太多，先核实一次本人身份|财务说签三次并不会生长出三顿饭|系统挡住第二张签收单，真实一单已确认|顾客笑称签名复制粘贴无效|三次签字被改成一个收餐确认|本人拿出一份订单详情，流程终于清楚|公司内部文书太多，先回归简单交接'
 ],
 E12:[
 '餐品轻轻过减速带，咖啡店给了平稳点赞|车篮里的玩偶没有跳舞，餐盒保持完好|连续三次减速都成功，安全指示排亮|汤面从起点到终点没有打出浪花|门口小朋友数着一二三，说你节奏真好|减速带像钢琴键，骑手用平稳演奏|车筐挂件只是轻晃，餐品继续安全配送|路过的店员举牌文明慢行，配合默契|盒子里的食物全员通过了稳定性考试|早餐纸袋未留下皱痕，顾客笑着点头|路边电子屏亮起慢行成功的笑脸|安全通行的三次节拍被记录成一张奖状|纸杯盖一点没震动，店员远程点赞|车尾挂饰摆出轻微摇摆，餐品稳如钟',
 '减速带提醒太晚，餐品晃了，重新检查|碗里的汤打出两拍节奏，停车检视|车篮里的挂件晃个不停，先慢下来|路牌提示慢行，餐袋需要重新固定|盒子像听了鼓点，下一次得低速过|汤面跳出小波纹，先控制车速|三次减速里漏了一次，安全反馈已记录|纸袋角落受了挤压，停车检查包装|减速带不喜欢摇滚节奏，先降速|车篮响了一声，提示安全复位|餐盒被轻碰了一下，及时停稳|后轮越带时太急，先检查固定带|顾客收到了餐品晃动提醒，请说明情况|车道前方又一条减速带，重新规范慢行'
 ],
 E13:[
 '101白门贴了“我不是甲”，重新核对|白门旁的猫窝写着门牌主人是猫|白门主人发来温柔指路，蓝门在旁边|白门把门牌画成云朵，也不是目标甲|门口地垫写着请核对蓝色门框|白门下挂着邻居自制门牌谜题|系统发现门牌不符，未放下餐品|白门牌数字相同但缺后缀，顾客补发线索|白门口摆着一盆白花，不是订单线索|白门住户听见消息后指了旁边蓝门|门牌照片对比后发现少了一个字符|白门前有欢迎垫，仍不能随便交付|物业地图显示101另有其门，重核|白门上贴着“此门只收白纸”，再联系',
 '101A黑门字母A很醒目，但线索写的是甲|黑门口放了一个字母A摆件，确认非目标|系统提示英文后缀和中文后缀不同|黑门内传来顾客以外的声音，先不交付|黑门边有一幅蓝色画，门框仍是黑的|顾客发来蓝门框近照，核对失败|门牌写着A，快递员也在旁边解谜|黑门主人重新标明此门不是101甲|物业贴出门牌区别图，正确地址待核|黑门挂着字母灯，目标并非这户|顾客说黑色是邻居家，别送错哦|黑门地垫上写A计划，还是不符合|订单校验弹出后缀错误，请再确认|黑门边摆了蓝伞，门框颜色才是线索',
 '蓝门框与甲字同时吻合，顾客举起通关牌|顾客在门内发来门牌侦探荣誉贴|正确的蓝门边挂着小小放大镜摆件|门牌甲下方写着终于找对啦|顾客说自己家门牌是这栋楼的终极谜题|三个门牌的谜底终于被你破解|蓝门旁的灯亮起，像密室通关|顾客发来一张门牌对比图，给你打满分|物业称你是今日门牌核对小能手|蓝门打开后顾客笑称以后也要按线索送|甲字门牌特意加了标注，顾客感谢认真确认|门边留言板更新了正确送餐路线|顾客把你核对结果写进小区寻路指南|正确交付后顾客给门牌谜题画了一个大勾'
 ],
 E14:[
 '雨伞撑开像小屋，餐品安全转移|超大伞把门口变成临时收餐棚|顾客举伞靠近安全区，雨滴都落在外侧|伞面像盛开的蘑菇，餐袋保持干燥|顾客先给餐盒遮雨，再郑重道谢|雨伞上画着太阳，交接时像突然放晴|顾客拿出第二把伞给收餐架遮雨|伞下挂着防水收餐提示，交付完好|交接时顾客为雨伞取名临时厨房|雨点敲伞像音乐，餐品安静进入室内|顾客接餐后帮你指明安全的避雨区|雨伞的彩色条纹成了交付背景照|顾客笑说今天收餐仪式有专属帐篷|餐盒干干净净，顾客把雨天配送评为满分',
 '伞还没完全打开，先收好餐品|伞面半张像小船，请等顾客撑稳|雨滴落在外包装，先检查并擦干|顾客调整伞骨，请保持安全距离|伞被风吹偏，暂停交接后等待|收餐区还有雨点，先移到避雨位置|伞扣卡住了，顾客整理好再来|顾客打伞手忙脚乱，先确认安全|伞面翻起半边，需等它复位|风把伞吹得像花瓣，先保护好餐袋|顾客退一步整理雨具，等待绿色提示|伞下空间不足，换到安全遮雨处交付|雨声盖住提示，重新核对收餐动作|顾客先把自己的雨具收稳，再确认交接'
 ],
 E15:[
 '音量提示弹出，惊喜差点变成广播|顾客立即比了个安静手势，先私聊确认|楼上有人探头看，系统提示保持备注|旁边路人以为今天是所有人的生日|顾客发来保密表情包，重新私下交付|窗户开了一条缝，顾客请勿大声|生日气球晃了一下，惊喜险些提前揭晓|蛋糕盒还在保密包装里，先联系本人|附近孩子开始唱歌，顾客请改成静音|系统停止公开提示，生日惊喜正在保护|顾客悄悄举起“别说”牌，先核实身份|楼道回声太大，重新低声交接|顾客用消息提醒是秘密任务，不要喊名|惊喜预告差点抢先播出，安全系统暂停',
 '顾客收到暗号后悄悄来接蛋糕|全家藏在窗后，顾客给你一个小小感谢手势|蛋糕完好抵达，惊喜保密任务完成|顾客用静音气球表情回复了满屏感谢|门内挂着生日彩旗，你无声交付后离开|顾客说今天的秘密行动顺利完成|蛋糕盒像宝箱一样被安全接走|收餐人小声确认，转身去准备生日仪式|顾客把你列入生日惊喜幕后功臣|顾客给了一个写着秘密已送达的虚拟章|预备好的生日灯亮起，交付过程无人惊扰|顾客偷偷把一份祝福发到消息里|蛋糕被平稳放进准备好的保温架|顾客说最棒的惊喜，就是没有剧透',
 '系统提醒不得擅自拍摄他人或订单，先交付|蛋糕盒上的名字涉及隐私，跳过自拍请求|顾客提醒惊喜还不能公开，请保持封装|手持拍摄会晃动蛋糕，安全系统阻止|系统暂停相机动作，先核对收餐人|蛋糕尚未交接，不应作为拍照道具|顾客表示只需送达，无需拍摄|生日信息应保密，系统引导私下确认|相机画面没有授权，保持隐私不自拍|蛋糕装饰怕碰，先固定餐盒确认交付|系统提示不要泄露顾客姓名，取消拍照|顾客发来不公开的提醒，尊重备注|蛋糕照片不能擅发，先送到本人手中|骑手改为分享不含订单隐私的配送战绩'
 ]
};
// One result has a stable identifier, written into the receipt and pair checkpoint.
// Deterministic per assignment, choice and rider; no repeated lucky rerolls on reopen.
function eventPhase(event){return PARK_EVENTS.has(event.id)?'parked':'route'}
function eventResults(event,action,level){
 const row=SCRIPT[event.id]?.[action];if(typeof row!=='string')return [];
 const good=event.kind==='choice'?action===event.correct:action===0;
 const violation=!good&&(event.id==='E06'||event.id==='E08');
 return row.split('|').slice(0,RESULT_COUNTS[Math.max(0,Math.min(3,Math.floor(level)||0))]).map((text,i)=>({
  id:event.id+'-'+action+'-'+(i+1),action,text,good,violation,
  quality:good?1+i%3:-(event.kind==='balance'?10+i%3:4+i%3),
  tag:good?event.tag:''
 }));
}
function eventOutcome(event,action,level,seed){
 const pool=eventResults(event,action,level);if(!pool.length)return null;
 let h=2166136261;for(const c of String(seed)+'|'+event.id+'|'+action)h=Math.imul(h^c.charCodeAt(0),16777619);
 return pool[(h>>>0)%pool.length];
}
function eventOutcomeById(event,id,level,seed=''){
 if(typeof id!=='string')return null;
 if(id.startsWith('P-')){for(let a=0;a<(event.kind==='choice'?event.options.length:2);a++){const v=plotResults(event,a,level,seed).find(v=>v.id===id);if(v)return v}return null}
 for(let a=0;a<(event.kind==='choice'?event.options.length:2);a++){const outcome=eventResults(event,a,level).find(v=>v.id===id);if(outcome)return outcome}
 return null;
}
function validatedOutcome(p,id,level){
 if(!id)return null;
 const legacySeed=p.assignmentId+'|'+p.order.id+'|'+p.index,seed=id.startsWith('P-')&&p.plotSeed?legacySeed+'|'+p.plotSeed:legacySeed;
 const branch=eventOutcomeById(p.event,id,level,seed);
 if(!branch)return null;
 return (id.startsWith('P-')?plotOutcome(p.event,branch.action,level,seed):eventOutcome(p.event,branch.action,level,seed))?.id===id?branch:null;
}
// V2 actual narrative endings. These are story beats, not cosmetic rewrites:
// each slot carries an outcome class, distinct twist, animation and consequences.
// The old SCRIPT above remains readable for receipts created before V2.
const PLOT_BOOK={
 E01:'地图自动纠错~物业刚换好指路牌，你绕过三棵树直达门口|树竟是盆栽~顾客抱着盆栽出来：它才是导航里的地标|寻路大赛冠军~三位迷路骑手跟你到正确楼栋，顾客送来模拟小费|地图收藏家~顾客把你手上的错图收走，给你一份新的和感谢红包|树搬家了~园丁刚把地标挖走，必须重新核对|小区循环迷宫~你绕到相同树下，物业领你出迷宫|喷泉突然开机~导航路线穿过刚启动的喷泉，餐袋湿了一角|地图上的古董~错图引到展台，刹车碰倒一个展架，处理模拟损失|楼门自己开了~居民刚出门，你顺利核对门牌|两栋同名楼~顾客发现住的是东区同名楼，重新发定位|原来就在背后~你一转身顾客一直站在身后，尴尬交付|花盆是实景道具~转角的拍摄道具被碰翻，现场核实后游戏扣赔|地标成了网红~顾客在安全区拍照庆祝找到楼，主动感谢|导航倒着看~地图被倒拿一路，转弯晃了饮料再整理',
 E02:'电梯专送~门一开正好空梯，一层不停直接到达|顾客在电梯里~刚进梯就遇到下楼来拿外卖的人|电梯派对~一群加班的人庆祝午餐提前到，送上模拟小费|看错的楼层~电梯里有人主动告诉你近路，帮忙联系顾客|每层必停~电梯像观光车，所有层都有人上下|健身教练来访~电梯临时满载，顾客下楼再交付|门边餐袋晃了~门口拥挤，你及时退步整理餐袋|搬家现场~一箱搬家用品滑倒碰到餐盒，协商模拟补偿|电梯终于放假~等候时顾客正好从另一部梯出来|楼层按钮失忆~按键识别慢，物业确认楼层后再进|原来是货梯~工作人员用另一台合规电梯送你直达|泡沫箱大爆发~搬家泡沫箱散落，清理后模拟赔付|楼上送下来了~顾客干脆下楼接餐，感谢你安全等待|满梯的吸管~抱着奶茶的邻居退出时碰到餐袋，停下来复查',
 E03:'汤面静止~顾客开盖，葱花排得像钟表一样整齐|原来只要半碗~店家装了双层密封，打开后一滴没漏|水平仪认证~顾客真的拿水平仪验收，惊喜送来模拟小费|店家来围观~隔壁厨师发现包装很牢，感谢你展示固定方法|盖子打不开~顾客和店家远程研究盖子卡扣|扫码认错汤~汤盒底部贴错标签，重新确认|隐藏的小波浪~密封盖内积了几滴汤，停下来整理|袋底漏了~包装接缝突然渗汤，模拟餐损补偿|汤中彩蛋~顾客打开竟看到一颗完整爱心豆腐|顾客要拍照~不是查你，是先给汤拍一张证件照|汤被当海景~顾客把汤面拍成湖景笑倒了|双层盒也漏~备用层接住汤但外袋弄湿，补换包装扣模拟款|完美开盖~顾客邀请同事围观完整汤面，主动感谢|豆腐拼图~豆腐碎成拼图，说明情况再交付',
 E04:'一句话需求~顾客撤销十八条AI备注，只剩不要香菜|AI直接认错~机器人打印一张空白的检讨书|包子董事会~顾客发现真人核实比AI快，送模拟小费|老板点赞~店家感谢你停止一串矛盾订单|十八条备注变三十条~机器人仍在输出，人工联系客服|AI进循环~客服回消息时机器人把自己列进菜单|奶茶误配~商家按矛盾备注准备错饮料，重新打包|AI订错了两份~订单模拟差额处理，顾客取消额外餐|真人一句吃饭~终端终于只显示吃饭两个字|机器人打印到地上~纸卷卡住，重启再确认|AI要下班~它把订单写成自己的辞职信，顾客自己确认|自动加购误会~系统回退误加购物品并作游戏扣赔|客服真人胜出~顾客称真人交流省事，主动感谢|打印机吐了一地~重新核对订单和餐品包装',
 E05:'保安已经认识你~通行码刚显示就完成确认|门卫换班提前~新门卫看到有效凭证立刻放行|门卫请你指路~登记完后他请你告诉新同事配送区，送模拟感谢|业主下来接~顾客到岗亭交接并感谢等待|识别机暂停更新~屏幕正在加载，人工登记|通行码过期~顾客重新发码，合规等候|杆没抬全~你及时停住，餐袋晃动|登记架倒了~停车时碰倒塑料登记架，模拟补偿|门禁识别成功~抬杆完成，正常进入|楼栋改编号~物业临时核对新地址|门禁把饭认成业主~人工纠正后一秒放行|临时通行卡卡住~设备卡住，等待修复和游戏赔付处理|巡逻员指了捷径~在允许的骑行区送达，收感谢|扫码盒晃了一下~核实餐品后按规通行',
 E06:'鹅自己过完了~大鹅领着小鹅排队离开车道|鹅认错骑手~它以为你是供餐员，跑回饲主身边|鹅给你让路~饲主看到你安全停下主动感谢|鹅群仪仗队~鹅排成两列，饲主笑着感谢礼让|鹅妈妈开会~整群鹅站在路边嘎嘎交流，等它们散开|鹅把路当客厅~大鹅沿边绕一圈才走|大鹅甩水~它跳进水坑，餐袋外层被溅湿|鹅群落下饲料盆~紧停后饲料撒出，模拟清理补偿|鹅跑向饭盆~听到饲主招呼立刻离开|鹅的巡逻结束~它突然转身又等两拍才离开|鹅背着小鹅~原来妈妈在等掉队成员，安全离开|饲养员送来了清理单~现场安全处理，模拟赔付|鹅群表演谢幕~饲主在路边给你鼓掌，主动感谢|鹅尾巴扫到袋子~餐袋外层需要整理，鹅安然无恙',
 E07:'会议已结束~门刚开，顾客在安静接餐区等着|全员自动静音~手机消息一发，大家齐刷刷举起便当|唯一准时的人~会议延误半小时，唯独你准时，全员感谢|老板请客~收餐人核验后代同事送模拟小费|会议还要五分钟~顾客安排在指定区域等待|投影仪没关~你的订单号差点被投到大屏，改为私下确认|同事抱错餐袋~及时拦下，重新核对封签|会务搬椅撞到餐袋~餐盒倾斜，模拟补偿|顾客已经在门口~静音消息后他立即回来接|会议室改了~通知发错楼层，顾客来引路|所有人只点一份~原来饭是老板演示午餐预算用的|误拿了会议餐~核对退换后支付游戏餐损|静音配送受到表扬~顾客发来模拟小费|咖啡和便当险些换位~复核封签再交接',
 E08:'绿灯正好亮~你停稳后红灯转绿，按规定通行|路口排队散开~等待后非机动车道恢复顺畅|顾客发来安全奖励~知道你守规矩，主动给模拟小费|信号变换顺畅~路边志愿者提醒正确通行时机|又等了一轮~行人还在通过，继续等待|大风吹倒纸牌~志愿者处理路边杂物，绿灯后出发|紧急制动~警示响起，你停稳复查餐袋|路口小碰擦~与纸箱道具发生轻触，安全确认并模拟赔付|清空路口~车辆都让开，绿灯后继续|信号倒计时暂停~等待工作人员确认|交警正在执勤~原来路口正在演示文明出行，按规通行|警示后模拟扣款~危险操作被拦停，处理游戏费用|顾客说安全比准点重要~主动致谢|车筐剧烈一晃~安全制动，确认餐品后再走',
 E09:'猫自己让开~它听到屋内叫声马上回窝|猫认出了门铃~门口的位置空出来，核对交付|猫经理给星~饲主笑着表扬你的耐心并给模拟感谢|猫带路~它跑进正确门内，饲主出来接餐|猫睡回去了~只好等饲主把它抱开|猫把快递当枕头~主人挪开快递再交接|猫尾扫到袋子~检查封签再送，猫无恙|猫抓坏外袋~主人协助重新包装，模拟补偿|猫听见饭盆~瞬间跑回屋里|原来隔壁猫~真正顾客下楼确认收餐|猫把你当同事~它往门垫旁放了个玩具，主人乐了|猫抓翻纸杯~清理后补偿模拟损失|猫经理满意~主人发来感谢|猫突然打喷嚏~餐袋外层被碰，确认包装',
 E10:'满杯水平线~水平仪正好显示平稳|奶茶比水平仪稳~顾客怀疑仪器坏了，换一个还是一样|奶茶地震奖~顾客拍杯子特写，送模拟小费|奶茶校准成功~店家看到完整杯面，主动感谢|店员贴错糖度~重新查封签和订单|顾客找不到吸管~店家补发确认|珍珠集体漂移~杯盖里面晃动，停好再整理|封膜裂了一角~重新包装产生模拟赔付|吸管藏在袋侧~顾客自己找到，立即接走|水平仪没电~顾客找电池做测试|顾客其实用手机验平~屏幕朝向错误，重新放平竟通过|杯套浸湿了~更换包装并模拟赔偿|精准到毫米~顾客惊喜感谢|珍珠像跳舞~整杯晃动，安全整顿餐品',
 E11:'三位负责人同一张工牌~确认一次就完成交付|老板摘下行政帽~还是本人，免掉多余验证|三个部门一起给星~同一人发来模拟小费|财务当场确认~收到真实订单，事后感谢|行政在开会~他转身戴一副眼镜继续确认|签名表缺了一栏~重新确认而不是重复签|三个便当袋弄混~核对后恢复原包装|多放了一份~顾客退回多的餐，处理模拟差额|他自己来取~省了三个窗口|财务章锁柜里~等他拿出正确凭据|老板终于下班~一秒钟换回普通人的帽子|错误餐袋换回~模拟补偿包装|一人三重感谢~顾客笑着发来模拟小费|帽子掉进餐箱旁~重新核对包裹',
 E12:'汤稳稳越过~减速带变成平稳节拍|路上没有晃~安全减速，汤面不动|路边厨师围观~老板说这是稳汤冠军，主动感谢|包装经受考试~送达时顾客特地表示感谢|前面临时施工~安全停一下再走|减速带多了一道~等通行线确认|碗盖里有波浪~停稳检查餐盒|封口意外松动~补换包装，模拟赔付|路面刚修好~安全低速走完|小推车经过~礼让后慢慢走|珍珠全排队~饮料珠子凑成一排，顾客笑了|餐袋提绳开线~换袋和模拟补赔|原来是平衡挑战~顾客称没少一滴，主动感谢|筷子跳出盒~停稳整理封签',
 E13:'蓝门正好开~收餐人核对编号，立即交付|三扇门主人互相认识~邻居指出真实门号|门牌侦探~顾客欣赏你正确核对并送模拟小费|邻居主动指路~正确收餐人表示感谢|顾客甲乙打反~重新发送门牌照|蓝门今天重漆~核对有效订单再确认|邻居抱错餐~追回并检查封签|错放包装弄坏~补换餐袋产生模拟损失|正确顾客出门~一核对便交付|101甲还有副门~确认在另一个入口|原来三门通一户~顾客从另一扇门探出，验证身份|错拿袋子退回~封签破损，模拟补偿|物业送指路卡~收餐人主动感谢|猫把门牌挡住~重新检查袋子完整度',
 E14:'伞比小屋大~完全撑开后顾客安全接餐|雨正好停~交接时云开了，你直接送达|移动遮雨棚~顾客欣赏餐袋干燥并给模拟小费|顾客递来干毛巾~感谢你保护餐品|伞被风吹反了~等顾客在安全区调整|楼道里排队避雨~换到干燥交接处|雨点钻进外袋~检查密封再换袋|纸袋被浸软~包装损失模拟赔付|屋檐下面正好有人~顾客立即接走|伞卡在门框~收伞再交接|原来伞上画了大晴天~顾客撑开后大家都乐了|外袋被积水溅到~重新包装并模拟补偿|雨中送达感谢~顾客主动小费|一阵大风~保温袋摇晃，检查完再确认',
 E15:'暗号对上了~顾客笑着接走完整蛋糕|生日主人不在~家人在安全处替本人确认|秘密功臣~全家感谢没有剧透，送模拟小费|惊喜准点~收餐人主动给模拟感谢|家人换了暗号~重新私下核验|气球挡住门~家人挪开再交接|蛋糕盒倾斜~检查装饰和封签|装饰件掉了~重新安排包装，模拟补赔|寿星刚好上楼~私下确认完成交接|有人提前吹气球~等真正收餐者出现|原来今天给宠物过生日~家人核实是给人吃的蛋糕，笑成一团|外袋沾了奶油~店家确认补偿模拟费用|保密成功~家人发来感谢|彩带卷住提手~松开后检查蛋糕'
};
// Every event gets fourteen genuinely different narrative beats. The same
// action samples a weighted distribution; a bad decision is not predestined,
// but is deliberately worse in expectation and never earns a risky windfall.
const PLOT_PROFILE=[
 ['quick',0,1,0],['quick',0,2,0],['tip',0,3,8],['tip',1,2,5],
 ['delay',2,0,0],['delay',3,0,0],['spill',3,-5,0],['claim',4,-5,-35],
 ['quick',0,2,0],['delay',2,0,0],['twist',1,1,0],['claim',5,-7,-65],
 ['tip',1,3,12],['spill',4,-8,0]
];
const SAFE_PLOT_WEIGHTS=[25,21,9,8,6,5,2,1,16,4,8,1,3,1];
const RISK_PLOT_WEIGHTS=[1,2,1,2,10,13,17,23,2,11,3,17,1,16];
function plotHash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function plotResults(event,action,level,seed=''){
 const row=PLOT_BOOK[event.id];if(!row||!Number.isInteger(action)||action<0||action>=(event.kind==='choice'?event.options.length:2))return [];
 const safeChoice=event.kind==='choice'?action===event.correct:action===0,tier=Math.max(0,Math.min(3,Math.floor(level)||0));
 const actual=event.kind==='choice'?event.options[action]:action===0?'操作成功':'操作失误';
 return row.split('|').slice(0,RESULT_COUNTS[tier]).map((beat,i)=>{
  const [title,text]=beat.split('~'),[visual,delay,dq,amount]=PLOT_PROFILE[i];
  const violation=!safeChoice&&['E06','E08'].includes(event.id);
  const lucky=['quick','tip','twist'].includes(visual);
  const seconds=safeChoice?delay:(violation?4:2)+delay;
  const quality=safeChoice?dq:lucky?-1-i%2:Math.min(dq-3,event.kind==='balance'?-10:-4);
  const cashBase=amount<0?amount:safeChoice?amount:0;
  const spread=plotHash(seed+'|cash|'+event.id+'|'+action+'|'+i)%5;
  const claim=cashBase<0?(safeChoice?(i===7?7:12):(i===7?14:24)+(violation?4:0))+spread*(safeChoice?1:2):0;
  const cash=cashBase<0?-Math.round(claim*GEAR[tier].risk):cashBase>0?Math.round((cashBase+spread)*GEAR[tier].bonus):0;
  const good=safeChoice&&lucky;
  return {id:'P-'+event.id+'-'+action+'-'+(i+1),action,safeChoice,good,violation,quality,seconds,cash,visual:!safeChoice&&visual==='tip'?'twist':visual,plotTitle:title,weight:safeChoice?SAFE_PLOT_WEIGHTS[i]:Math.round(RISK_PLOT_WEIGHTS[i]*(action%2===0&&visual==='delay'?1.35:action%2===1&&visual==='claim'?1.3:1)),
   text:(event.kind==='choice'?'你选择'+actual+'。':'')+text+(!safeChoice&&violation?' 危险意图已被制止。':''),tag:good?event.tag:''};
 });
}
function plotOutcome(event,action,level,seed){
 const pool=plotResults(event,action,level,seed);if(!pool.length)return null;
 let pick=plotHash(seed+'|plot|'+event.id+'|'+action)%pool.reduce((a,b)=>a+b.weight,0);
 for(const v of pool){if(pick<v.weight)return v;pick-=v.weight}return pool[0];
}

function dayKey(ms=Date.now()){return new Date(ms+3*3600000).toISOString().slice(0,10)}
function gearFor(xp){let g=0;for(let i=0;i<GEAR.length;i++)if(xp>=GEAR[i].xp)g=i;return g}
// Rank governs rewards, fines, event branches and dispatch privileges; the chosen
// chassis governs actual travel speed and food-stability. Old accounts without
// an explicit selection keep their former highest unlocked vehicle.
function equippedGear(s){const rank=gearFor(s.xp),v=s.equippedGear;return Number.isInteger(v)&&v>=0&&v<=rank?v:rank}
function rideGear(p,xp){const rank=gearFor(xp),v=p?.vehicleGear;return Number.isInteger(v)&&v>=0&&v<=rank?v:rank}
function rideTheme(p,xp){return activeTheme({xp,equipmentTheme:p?.equipmentTheme})}
function currentTheme(s){const a=s.dispatch?.assigned;return a?.accepted?rideTheme(a,s.xp):activeTheme(s)}
function equipTheme(s,id){const a=dispatchState(s).assigned;const r=chooseTheme(s,id);return r.ok?{...r,nextOrder:!!a?.accepted&&rideTheme(a,s.xp)!==activeTheme(s)}:r}
function currentGear(s){const a=s.dispatch?.assigned;return a?.accepted?rideGear(a,s.xp):equippedGear(s)}
function equipGear(s,level){
 if(!Number.isInteger(level)||level<0||level>=GEAR.length)return {ok:false,message:'无效职业装备'};
 if(level>gearFor(s.xp))return {ok:false,message:'该装备尚未激活'};
 // Migrate an in-flight legacy assignment before changing the next vehicle.
 const a=dispatchState(s).assigned;s.equippedGear=level;
 return {ok:true,gear:level,nextOrder:!!a?.accepted&&rideGear(a,s.xp)!==level};
}

const DEFAULT_PREFS={distance:'any',food:'any',reward:'any'};
const PREFS={distance:['any','near','far'],food:['any','stable','liquid'],reward:['any','high']};
const LIMITS=[0,1,2,3];
const FREE_REFRESH_LIMITS=[1,2,3,4],AD_REFRESH_LIMIT=3,AD_TICKET_MS=60*60*1000;
function blankDispatch(cursor=0){return {cursor:cursor%orders.length,serial:0,assigned:null,settings:{...DEFAULT_PREFS},refusals:[],refreshes:[],adRefreshRewards:[],adRefreshTicket:null}}
function empty(){return {version:1,player:'local-'+Math.random().toString(36).slice(2,12),xp:0,equipmentTheme:'classic',ledger:[],bestStreak:0,streak:0,nextOrder:0,recording:true,dispatch:blankDispatch()}}
function dispatchState(s){
 if(!s.dispatch||typeof s.dispatch!=='object')s.dispatch=blankDispatch(Math.max(0,Math.floor(s.nextOrder||0)));
 const d=s.dispatch;d.cursor=Math.max(0,Math.floor(d.cursor||0))%orders.length;d.serial=Math.max(0,Math.floor(d.serial||0));
 if(!Array.isArray(d.refusals))d.refusals=[];
 if(!Array.isArray(d.refreshes))d.refreshes=[];
 if(!Array.isArray(d.adRefreshRewards))d.adRefreshRewards=[];
 if(!d.adRefreshTicket||typeof d.adRefreshTicket.id!=='string')d.adRefreshTicket=null;
 d.settings={...DEFAULT_PREFS,...d.settings};
 const level=gearFor(s.xp);
 for(const [i,k] of Object.keys(PREFS).entries())if(i>=level||!PREFS[k].includes(d.settings[k]))d.settings[k]='any';
 if(!d.assigned||!orders.some(o=>o.id===d.assigned.orderId)||!events.some(e=>e.id===d.assigned.eventId)||typeof d.assigned.id!=='string')d.assigned=null;
 if(d.assigned&&d.assigned.accepted&&!MODES.includes(d.assigned.mode))d.assigned.mode='normal';
 if(d.assigned?.accepted){d.assigned.vehicleGear=Number.isInteger(d.assigned.vehicleGear)?rideGear(d.assigned,s.xp):equippedGear(s);d.assigned.equipmentTheme=d.assigned.equipmentTheme!==undefined?rideTheme(d.assigned,s.xp):activeTheme(s);}
 return d;
}
function restore(raw){try{const s=JSON.parse(raw);if(s&&s.version===1&&Array.isArray(s.ledger)&&Number.isFinite(s.xp)){const result={...empty(),...s};if(!s.dispatch)result.dispatch=blankDispatch(Math.max(0,Math.floor(s.nextOrder||0)));dispatchState(result);result.equipmentTheme=activeTheme(result);if(result.equippedGear!==undefined)result.equippedGear=equippedGear(result);return result}}catch{}return empty()}
function matches(o,p){return (p.distance==='any'||(p.distance==='near'?o.distance<=460:o.distance>460))&&(p.food==='any'||(p.food==='stable'?o.fragility<1:o.fragility>=1))&&(p.reward==='any'||o.fare>=18)}
function preferenceCount(p){return orders.filter(o=>matches(o,p)).length}
function setPreferences(s,p){
 const d=dispatchState(s),level=gearFor(s.xp),next={...DEFAULT_PREFS,...p};
 for(const [i,k] of Object.keys(PREFS).entries()){if(!PREFS[k].includes(next[k]))return {ok:false,message:'无效接单条件'};if(i>=level&&next[k]!=='any')return {ok:false,message:'当前等级尚未解锁该条件'}}
 if(!preferenceCount(next))return {ok:false,message:'没有符合全部条件的订单，请放宽一项条件'};
 // A pending order is already assigned: filters affect only the next dispatch.
 d.settings=Object.fromEntries(Object.keys(PREFS).map(k=>[k,next[k]]));return {ok:true};
}
function assign(s,now=Date.now(),exclude=''){
 const d=dispatchState(s);if(d.assigned)return d.assigned;
 const pool=orders.map((o,i)=>({o,i})).filter(v=>matches(v.o,d.settings)&&v.o.id!==exclude);
 if(!pool.length)return null;
 let found=null;for(let j=0;j<orders.length;j++){const i=(d.cursor+j)%orders.length;found=pool.find(v=>v.i===i);if(found)break}
 if(!found)return null;
 d.assigned={id:'dispatch-'+(++d.serial),orderId:found.o.id,orderIndex:found.i,eventId:events[(s.nextOrder||0)%events.length].id,accepted:false,assignedAt:now,plotSeed:plotHash(s.player+'|'+now+'|'+d.serial).toString(36)};return d.assigned;
}
const MODES=['normal','urgent','pair'];
function modeUnlocked(s,mode){return mode==='normal'||(s.nextOrder>=3&&gearFor(s.xp)>=(mode==='urgent'?1:2))}
function nextTemplate(a,settings,exclude=''){
 for(let i=1;i<=orders.length;i++){
  const o=orders[(a.orderIndex+i)%orders.length];
  if(o.id!==a.orderId&&o.id!==exclude&&matches(o,settings))return o;
 }
 return null;
}
// Optional long-order playtest, selectable from the lower normal-task card.
 // It uses its own assignment identity and authored stage-2 route; ordinary
 // progression and the pending system order are preserved.
 const LONG_SECOND_TRIAL={enabled:true,orderId:'O02',index:1,distance:1060,coast:95,fast:77};
 function longSecond(order,index){return index===LONG_SECOND_TRIAL.index&&order.id===LONG_SECOND_TRIAL.orderId&&order.longTrial===true&&(!order.mode||order.mode==='normal')}
 function buildOffer(a,index,mode,settings){
 const template=orders.find(o=>o.id===a.orderId),event=events.find(e=>e.id===a.eventId);
 if(a.longTrial===true&&mode==='normal')index=LONG_SECOND_TRIAL.index;
 const base=mode==='normal'&&a.longTrial===true&&template.id===LONG_SECOND_TRIAL.orderId
  ?{...template,distance:LONG_SECOND_TRIAL.distance,longTrial:true}:template;
 let order=base,secondary=null,bonus=0,saved=0,firstStop=0;
 if(mode==='urgent'){
  bonus=base.fare>=18?8:6;
  order={...base,mode,fragility:base.fragility*1.12};
 }else if(mode==='pair'){
  // Pair is deterministic and uses compatible destinations in the same simulation district.
  secondary=orders.find(o=>o.id===a.secondaryId)||orders.map((_,j)=>orders[(a.orderIndex+j+1)%orders.length]).find(o=>o.id!==base.id&&o.shop!==base.shop&&o.place!==base.place&&o.district===base.district&&matches(o,settings));
  if(!secondary)return null;
  const pickupExtra=60,tail=160+(a.orderIndex%3)*20;
  firstStop=base.distance+pickupExtra;
  const distance=firstStop+tail;
  saved=base.distance+secondary.distance-distance;bonus=5;
  order={...base,mode,food:base.food+' + '+secondary.food,place:secondary.place,distance,fragility:Math.max(base.fragility,secondary.fragility)*1.08};
 }
 return {order,event,index,assignmentId:a.id,plotSeed:a.plotSeed||'',accepted:!!a.accepted,...(a.accepted?{vehicleGear:a.vehicleGear,equipmentTheme:a.equipmentTheme}:{}),spillFilm:a.spillFilm===true,adRescue:a.adRescue||'',mode,base,secondary,bonus,saved,firstStop,checkpoint:a.checkpoint||null,routeFit:secondary?Math.max(0,Math.round((1-(order.distance-base.distance)/secondary.distance)*100)):0};
}
function pick(s,now=Date.now()){
 const a=assign(s,now);if(!a)throw Error('no matching order');
 const mode=MODES.includes(a.mode)&&a.accepted?a.mode:'normal';
 return buildOffer(a,s.nextOrder||0,mode,dispatchState(s).settings)||buildOffer(a,s.nextOrder||0,'normal',dispatchState(s).settings);
}
function modeOffer(s,mode='normal',now=Date.now()){
 const a=assign(s,now),d=dispatchState(s);if(!MODES.includes(mode))return null;
 const offer=buildOffer(a,s.nextOrder||0,mode,d.settings);
 if(!offer)return {mode,available:false,reason:'当前条件暂无兼容的顺路订单'};
 const unlocked=modeUnlocked(s,mode),same=!a.accepted||(a.mode||'normal')===mode;
 return {...offer,available:unlocked&&same,reason:!same?'已接单，请返回对应页签继续':!unlocked?(s.nextOrder<3?'完成前三单后开放':mode==='urgent'?'熟练骑手解锁':'资深骑手解锁'):''};
}
function longOffer(s,now=Date.now()){
 if(!LONG_SECOND_TRIAL.enabled)return null;
 const a=assign(s,now),d=dispatchState(s);
 if(!a)return null;
 const preview={id:a.id,orderId:LONG_SECOND_TRIAL.orderId,orderIndex:LONG_SECOND_TRIAL.index,eventId:events[LONG_SECOND_TRIAL.index].id,longTrial:true,accepted:false};
 return {...buildOffer(preview,LONG_SECOND_TRIAL.index,'normal',d.settings),available:!a.accepted,reason:a.accepted?'已接单 · 完成本单后开放':''};
}
function acceptLong(s,id,now=Date.now()){
 if(!LONG_SECOND_TRIAL.enabled)return {ok:false,message:'长途试单已关闭'};
 const d=dispatchState(s),a=d.assigned;
 if(!a||a.id!==id)return {ok:false,message:'当前订单已更新'};
 if(a.accepted)return {ok:false,message:'已接单，请继续当前配送'};
 // A separate server-owned assignment. Suspend, rather than reject or
 // reroll, the original primary offer; preserve the exact ID/event/seed.
 const serial=++d.serial;
 d.assigned={id:'dispatch-'+serial,orderId:LONG_SECOND_TRIAL.orderId,orderIndex:LONG_SECOND_TRIAL.index,eventId:events[LONG_SECOND_TRIAL.index].id,
  longTrial:true,mode:'normal',accepted:true,vehicleGear:equippedGear(s),equipmentTheme:activeTheme(s),assignedAt:now,acceptedAt:now,plotSeed:plotHash(s.player+'|'+now+'|'+serial+'|long').toString(36),resumeAssignment:{...a}};
 return {ok:true,assignmentId:d.assigned.id};
}
function previewOffer(s,mode='normal',now=Date.now()){
 const a=assign(s,now),d=dispatchState(s);
 if(mode==='normal'&&a.longTrial&&a.accepted&&a.resumeAssignment){
  return {...buildOffer(a.resumeAssignment,s.nextOrder||0,'normal',d.settings),suspended:true,available:false,reason:'原订单 · 完成长途后恢复'};
 }
 if(mode==='normal'&&LONG_SECOND_TRIAL.enabled)return longOffer(s,now);
 const current=modeOffer(s,'pair',now);
 const tail=(a.mode==='pair'||mode==='pair')?current?.secondary:null;
 const cursor=tail?{orderIndex:orders.indexOf(tail),orderId:tail.id}:a;
 const o=nextTemplate(cursor,d.settings);if(!o)return null;
 const n={id:'preview',orderId:o.id,orderIndex:orders.indexOf(o),eventId:events[((s.nextOrder||0)+1)%events.length].id,accepted:false};
 return buildOffer(n,(s.nextOrder||0)+1,mode,d.settings);
}
function refusalInfo(s,now=Date.now()){const d=dispatchState(s),limit=LIMITS[gearFor(s.xp)],used=d.refusals.filter(x=>x.day===dayKey(now)).length;return {limit,used,remaining:Math.max(0,limit-used)}}
/** Refresh is a new, separately limited system dispatch, not a refusal, an order selector,
 * or a way to reroll the authored event sequence. The first three progression slots stay fixed. */
function refreshInfo(s,now=Date.now()){
 const d=dispatchState(s),a=d.assigned,day=dayKey(now),limit=FREE_REFRESH_LIMITS[gearFor(s.xp)];
 const used=d.refreshes.filter(r=>r.day===day&&r.source==='free').length;
 const adUsed=d.adRefreshRewards.filter(r=>r.day===day).length;
 const credits=d.adRefreshRewards.filter(r=>!r.usedAt).length;
 const reason=s.nextOrder<3?'完成前三单后开放刷新':a?.accepted?'已接单，不能刷新':
  !a?'暂无订单':!orders.some(o=>o.id!==a.orderId&&matches(o,d.settings))?'暂无其他符合条件的订单':'';
 return {limit,used,remaining:Math.max(0,limit-used),adLimit:AD_REFRESH_LIMIT,adUsed,adRemaining:Math.max(0,AD_REFRESH_LIMIT-adUsed),credits,available:!reason,reason};
}
function refresh(s,id,now=Date.now()){
 const d=dispatchState(s),a=d.assigned,info=refreshInfo(s,now);
 if(!a||id!==a.id)return {ok:false,message:'当前订单已更新'};
 if(!info.available)return {ok:false,message:info.reason};
 const credit=d.adRefreshRewards.find(r=>!r.usedAt);
 const source=info.remaining>0?'free':credit?'ad':'';
 if(!source)return {ok:false,message:'今日免费刷新已用完'};
 const old=d.assigned,oldCursor=d.cursor;
 d.cursor=(a.orderIndex+1)%orders.length;d.assigned=null;
 const next=assign(s,now,a.orderId);
 if(!next){d.cursor=oldCursor;d.assigned=old;return {ok:false,message:'暂无其他符合条件的订单，本次不扣次数'}};
 if(source==='ad')credit.usedAt=now;
 d.refreshes.push({id:a.id,day:dayKey(now),at:now,source,orderId:a.orderId,newAssignmentId:next.id});
 return {ok:true,source,assignmentId:next.id,...refreshInfo(s,now)};
}
/** Single active permit, account-scoped by SQLite. Native SDK completion is checked by
 * the installed client; this is replay/quota protection, NOT ad-provider SSV. */
function beginRefreshAd(s,id,ticketId,now=Date.now()){
 const d=dispatchState(s),a=d.assigned,info=refreshInfo(s,now);
 if(!a||a.id!==id)return {ok:false,message:'当前订单已更新'};
 if(!info.available)return {ok:false,message:info.reason};
 if(info.remaining||info.credits)return {ok:false,message:'还有可用刷新次数，请先使用'};
 if(!info.adRemaining)return {ok:false,message:'今日广告刷新已用完'};
 if(typeof ticketId!=='string'||!ticketId)return {ok:false,message:'刷新凭证无效'};
 if(d.adRefreshTicket&&d.adRefreshTicket.expiresAt>now&&d.adRefreshTicket.assignmentId===id)
  return {ok:true,ticket:d.adRefreshTicket.id};
 d.adRefreshTicket={id:ticketId,assignmentId:id,day:dayKey(now),expiresAt:now+AD_TICKET_MS};
 return {ok:true,ticket:ticketId};
}
function cancelRefreshAd(s,ticketId){
 const d=dispatchState(s);
 if(d.adRefreshTicket?.id===ticketId)d.adRefreshTicket=null;
 return {ok:true};
}
function completeRefreshAd(s,ticketId,now=Date.now()){
 const d=dispatchState(s);
 if(typeof ticketId!=='string'||!ticketId)return {ok:false,message:'刷新凭证无效'};
 const old=d.adRefreshRewards.find(r=>r.id===ticketId);
 if(old)return {ok:true,duplicate:true,refreshed:!!old.usedAt,...refreshInfo(s,now)};
 const ticket=d.adRefreshTicket;
 if(!ticket||ticket.id!==ticketId||ticket.expiresAt<now)return {ok:false,message:'刷新凭证失效'};
 if(d.adRefreshRewards.filter(r=>r.day===ticket.day).length>=AD_REFRESH_LIMIT)return {ok:false,message:'今日广告刷新已用完'};
 d.adRefreshTicket=null;
 const reward={id:ticketId,day:ticket.day,at:now,usedAt:null};
 d.adRefreshRewards.push(reward);
 // Another device may accept or change the assignment, or 05:00 may pass during ad play.
 // Retain the earned credit rather than discarding it or rerolling an active delivery.
 if(d.assigned?.id===ticket.assignmentId&&refreshInfo(s,now).available){
  // The reward itself funds this automatic refresh even if a new business day began.
  const a=d.assigned,oldCursor=d.cursor;
  d.cursor=(a.orderIndex+1)%orders.length;d.assigned=null;
  const next=assign(s,now,a.orderId);
  if(next){reward.usedAt=now;d.refreshes.push({id:a.id,day:dayKey(now),at:now,source:'ad',orderId:a.orderId,newAssignmentId:next.id})}
  else {d.assigned=a;d.cursor=oldCursor}
 }
 return {ok:true,refreshed:!!reward.usedAt,...refreshInfo(s,now)};
}
function accept(s,id,now=Date.now(),mode='normal'){
 const d=dispatchState(s),a=d.assigned;
 if(!a||a.id!==id)return {ok:false,message:'当前订单已更新'};
 if(!MODES.includes(mode))return {ok:false,message:'无效接单类型'};
 if(a.accepted)return (a.mode||'normal')===mode?{ok:true}:{ok:false,message:'本单已接，不能更换派单类型'};
 const offer=modeOffer(s,mode,now);if(!offer?.available)return {ok:false,message:offer?.reason||'暂不可接单'};
 a.mode=mode;if(offer.secondary)a.secondaryId=offer.secondary.id;
 a.accepted=true;a.acceptedAt=now;a.vehicleGear=equippedGear(s);a.equipmentTheme=activeTheme(s);return {ok:true};
}
function appliedRescueKind(granted,payload){
 if(!['time','quality','both'].includes(granted)||payload?.rescueApplied!==true)return '';
 const used=payload.rescueKind||granted;
 return ['time','quality','both'].includes(used)&&(granted==='both'||granted===used)?used:'';
}
function confirmHandoff(s,id,payload,now=Date.now()){
 const d=dispatchState(s),a=d.assigned,p=pick(s,now);
 if(!a||a.id!==id||!a.accepted||p.mode!=='pair')return {ok:false,message:'不是当前已接的顺路拼单'};
 if(a.checkpoint)return {ok:true,checkpoint:a.checkpoint};
 if(!payload||!Number.isFinite(payload.distance)||Math.abs(payload.distance-p.firstStop)>1||!Number.isFinite(payload.quality)||payload.quality<=0||payload.eventId!==p.event.id)return {ok:false,message:'尚未完成第一站交付'};
 const outcome=validatedOutcome(p,payload.eventResultId,gearFor(s.xp));
 if(payload.eventResultId&&!outcome)return {ok:false,message:'奇遇结果无效，请重新完成'};
 const plan=routePlan(p.order,p.index,rideGear(p,s.xp)),bound=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:min));
 const quality=Math.round(bound(payload.quality,1,100)),valid=new Set(plan.pickups.filter(x=>x.at<=p.firstStop).map(x=>x.id));
 const ids=Array.isArray(payload.experienceIds)?[...new Set(payload.experienceIds.filter(x=>valid.has(x)))]:[];
 const rescueKind=appliedRescueKind(a.adRescue,payload),rescueApplied=!!rescueKind,rescueExtra=['time','both'].includes(rescueKind)?15:0;
 const timing=plan.timing,used=bound(payload.rideSeconds,timing.fast*p.firstStop/p.order.distance,timing.deadline+timing.grace+rescueExtra-1);
 const passedGates=plan.pilot?.gates.filter(g=>g.at<=p.firstStop).length||0;
 const safeGates=Math.floor(bound(payload.safeGates,0,passedGates));
 const bestCombo=Math.floor(bound(payload.bestCombo,0,safeGates+2));
 const combo=Math.floor(bound(payload.combo,0,bestCombo));
 a.checkpoint={distance:p.firstStop,quality,violations:Math.min(5,Math.max((outcome?.violation?1:0)+roadRecords(payload.roadEvents).filter(v=>v.violation).length,Math.floor(bound(payload.violations,0,5)))),good:outcome?outcome.good:!!payload.good,...(outcome?{eventResultId:outcome.id,eventResultText:outcome.text}:{}),experienceIds:ids,combo,bestCombo,safeGates,rideSeconds:used,remaining:timing.deadline-used,timingVersion:5,roadEvents:roadRecords(payload.roadEvents),rideViolations:rideViolationCounts(payload.rideViolations),
  liveSeconds:bound(payload.liveSeconds??used,0,used+20),lastUnexpectedAt:bound(payload.lastUnexpectedAt??payload.liveSeconds??used,0,bound(payload.liveSeconds??used,0,used+20))};
 if(a.spillFilm===true)a.checkpoint.spillFilmUsed=payload.spillFilmUsed===true;
 if(rescueApplied){a.checkpoint.rescueApplied=true;a.checkpoint.rescueKind=rescueKind;a.checkpoint.rescueExtra=rescueExtra;a.checkpoint.remaining+=rescueExtra;}
 return {ok:true,checkpoint:a.checkpoint};
}
function refuse(s,id,now=Date.now()){
 const d=dispatchState(s),a=d.assigned,info=refusalInfo(s,now);
 if(!a||id!==a.id)return {ok:false,message:'当前订单已更新'};
 if(a.accepted)return {ok:false,message:'已经接单，无法拒接'};
 if(info.remaining<=0)return {ok:false,message:info.limit?'今日拒接次数已用完':'新手只能接单'};
 if(!orders.some(o=>o.id!==a.orderId&&matches(o,d.settings)))return {ok:false,message:'暂无其他符合条件的订单，本次不扣拒接次数'};
 const o=orders.find(o=>o.id===a.orderId);
 d.refusals.push({id:a.id,day:dayKey(now),at:now,orderId:o.id,food:o.food,place:o.place});
 d.cursor=(a.orderIndex+1)%orders.length;d.assigned=null;
 assign(s,now,o.id);return {ok:true,remaining:refusalInfo(s,now).remaining};
}
// Settlement owns these simulated extra earnings. The business day starts at 05:00 China time.
const DAILY_DELIVERY_REWARDS=Object.freeze([{orders:5,bonus:8},{orders:10,bonus:15},{orders:15,bonus:24},{orders:20,bonus:35},{orders:30,bonus:50}].map(v=>Object.freeze(v)));
const deliveredByReceipt=r=>Math.max(0,Math.min(r.mode==='pair'?2:1,Number.isInteger(r.deliveredCount)?r.deliveredCount:r.complete?1:0));
function dailyRewardProgress(s,day=dayKey()){
 const receipts=s.ledger.filter(r=>r.day===day),orders=receipts.reduce((n,r)=>n+deliveredByReceipt(r),0);
 const paid=new Set(receipts.flatMap(r=>Array.isArray(r.dailyRewards)?r.dailyRewards.map(v=>v.orders):[]));
 const milestones=DAILY_DELIVERY_REWARDS.map(v=>({...v,reached:orders>=v.orders,paid:paid.has(v.orders)}));
 return {day,orders,earned:receipts.reduce((n,r)=>n+(Number(r.dailyRewardBonus)||0),0),milestones,next:milestones.find(v=>!v.reached)||null};
}
function crossedDailyRewards(s,day,delivered){
 const {orders,milestones}=dailyRewardProgress(s,day);
 // Existing pre-update receipts count toward progress but are never credited retroactively.
 return milestones.filter(v=>!v.paid&&orders<v.orders&&orders+delivered>=v.orders).map(({orders,bonus})=>({orders,bonus}));
}
function stats(s, day=null){const l=day?s.ledger.filter(r=>r.day===day):s.ledger;const d=dispatchState(s);return l.reduce((a,r)=>{a.orders+=r.deliveredCount??(r.complete?1:0);a.attempts+=r.mode==='pair'?2:1;a.income+=r.income;a.penalty+=r.penalty;a.distance+=r.distance;a.good+=r.good?1:0;a.events+=r.eventId?1:0;a.violations+=r.violations||0;a.exp+=r.xp;a.late+=(r.lateSeconds>0?1:0);a.latePenalty+=r.latePenalty||0;if(Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5){a.rated++;a.ratingStars+=r.rating;a.fiveStar+=r.rating===5?1:0;a.ratingBonus+=r.ratingBonus||0}a.weatherBonus+=r.weatherBonus||0;a.dailyRewardBonus+=r.dailyRewardBonus||0;return a},{orders:0,attempts:0,income:0,penalty:0,distance:0,good:0,events:0,violations:0,exp:0,late:0,latePenalty:0,rated:0,ratingStars:0,fiveStar:0,ratingBonus:0,weatherBonus:0,dailyRewardBonus:0,refused:d.refusals.filter(r=>!day||r.day===day).length})}
/** First three settled-order slots only. Use authored, time-normalized beats so
 * a changed system-assigned distance does not change the intended pacing.
 * Times below are reference seconds at full legal acceleration, not a speed reward.
 * A complete safe route is always marked in green; slow gates span all lanes. */
const PILOT_ROUTES=[
 {name:'初次跑单',fast:25,coast:31,event:13,park:22,
  gates:[[3.6,2,'single','cone'],[6.8,0,'double','box'],[9.3,1,'double','cone'],[11,1,'slow','bump'],
   [15.5,2,'double','barrier'],[18.7,0,'double','cart'],[21,1,'double','water']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.35,2],[5.2,1],[6.1,0]],[[16.25,2],[17.05,1],[17.9,0]],[[19.35,0],[20.15,1],[21.35,1]]]},
 {name:'施工绕行',fast:31,coast:38,event:15.5,park:28,
  gates:[[3.7,2,'single','goose'],[6.4,0,'double','barrier'],[9,1,'double','cart'],[11.6,1,'slow','bump'],[13.6,2,'double','box'],
   [18,0,'double','cart'],[20.5,1,'double','barrier'],[22.9,2,'double','box'],[25,1,'slow','bump'],[27,0,'double','cone']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.35,2],[5.15,1],[5.9,0]],[[18.7,0],[19.55,1],[20.85,1]],[[23.5,2],[24.3,1],[26.1,0]]]},
 {name:'雨后街巷',fast:35,coast:43,event:17.7,park:32.6,
  gates:[[3.7,2,'single','water'],[6.3,0,'double','water'],[8.7,1,'double','barrier'],[11.1,1,'slow','bump'],[13.7,2,'double','water'],[15.7,1,'double','cart'],
   [20.1,0,'double','water'],[22.5,2,'double','cart'],[25,1,'double','water'],[27.2,1,'slow','bump'],[29.4,0,'double','water'],[31.4,1,'double','barrier']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.4,2],[5.2,1],[5.9,0]],[[20.75,0],[21.55,1],[23.15,2]],[[28,1],[29.85,0],[31.9,1]]]}
];
/** 96-second long sample: four paced phrases rather than stretched empty road.
 * First five familiar tutorial obstacles retain their exact world cadence;
 * extra phases add safe lane changes, braking and additional XP ribbons. */
const LONG_SECOND_DESIGN={
 name:'长途试跑',fast:LONG_SECOND_TRIAL.fast,coast:LONG_SECOND_TRIAL.coast,event:39.2,park:73.7,
 gates:[[3.7,2,'single','goose'],[6.4,0,'double','barrier'],[9,1,'double','cart'],[11.6,1,'slow','bump'],[13.6,2,'double','box'],
  [17.1,0,'double','cart'],[19.9,1,'double','water'],[22.7,2,'double','barrier'],[25.3,1,'slow','bump'],[28.2,0,'double','box'],[31.1,2,'single','goose'],[34.5,1,'double','cart'],
  [42.1,0,'double','water'],[45.1,1,'double','barrier'],[47.7,2,'double','cart'],[50.4,1,'slow','bump'],[52.8,2,'double','box'],[55.7,0,'double','water'],[58.2,2,'single','goose'],[61.2,1,'double','cart'],[64.1,0,'double','barrier'],[66.8,1,'slow','bump'],[69.9,0,'double','box'],[72.2,2,'double','water']],
 stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.35,2],[5.15,1],[5.9,0]],[[18.7,0],[19.55,1],[20.85,1]],[[23.5,2],[24.3,1],[26.1,0]],
  [[29.1,1],[29.8,1],[30.5,2]],[[43,1],[43.7,1],[44.3,1]],[[53.6,0],[54.3,0],[55,0]],[[67.6,0],[68.3,0],[69,0]]]
};
/** 27 post-onboarding stage designs. Each gives a different sequence of safe
 * lanes, brake beats and obstacle motifs on the same city assets. Two phrases
 * leave a deliberate breathing space around the scripted event. Durations
 * are sized from the existing V5 order timing; extra stages cycle after 30. */
const STREET_STAGES=[
 ['街巷初练','Rc Lx Mt Ms Rb Lt','Ld Rw Mb Lx Ms Rt'],
 ['纸箱街口','Lx Rc Mb Ms Lt Rw','Rt Ld Mx Rb Ms Lw'],
 ['校园早高峰','Rd Lb Mt Ms Rx Lw','Lw Rt Mb Rx Ms Ld'],
 ['鸭鸭小路','Rd Lx Mb Rs Lt Mw','Ld Rx Mt Lb Ms Rw'],
 ['施工小径','Lb Rt Ms Lx Rw Mt','Rt Lb Mx Rs Ld Mw'],
 ['雨后清晨','Rw Lw Mt Ms Rx Lb','Lw Rd Mb Rx Ms Lt'],
 ['园区回廊','Rc Lt Rb Ms Lx Mw','Ld Rb Lt Mw Rs Mx'],
 ['纸箱运转','Lx Rt Mb Ms Rd Lw','Rx Lt Mw Lb Ms Rd'],
 ['绿道绕行','Rd Lw Mx Ms Rb Lt','Lb Rw Md Lt Ms Rx'],
 ['喷泉广场','Lc Rw Mb Ms Ld Rt','Rw Lx Mt Rd Ms Lb'],
 ['写字楼前','Rb Lt Mx Ms Rw Ld','Lt Rb Mx Lw Ms Rd'],
 ['转角小铺','Ld Rx Mt Ms Lw Rb','Rx Ld Mb Rt Ms Lw'],
 ['早市快跑','Rx Ld Mb Ms Rt Lw','Lb Rd Mx Lt Ms Rw'],
 ['避水穿梭','Lw Rb Mt Ms Rx Ld','Rw Lw Mx Rb Ms Lt'],
 ['箱阵快递','Rx Lt Mx Ms Ld Rb','Lx Rt Mb Rx Ms Lw'],
 ['校园午后','Ld Rb Mt Ms Lx Rw','Rd Lw Mb Rx Ms Lt'],
 ['工地捷径','Rt Lb Mx Ms Rd Lw','Lb Rx Mt Ld Ms Rw'],
 ['街区折返','Lc Rt Lx Ms Rw Mt','Rd Lb Rx Ms Lt Mw'],
 ['市集前奏','Rd Lx Mt Ms Rb Lw','Lx Rw Mb Lt Ms Rd'],
 ['社区绕行','Lb Rd Mw Ms Rx Lt','Rt Ld Mx Rw Ms Lb'],
 ['广场连切','Rt Lx Mb Ms Rd Lw','Lw Rb Mt Rx Ms Ld'],
 ['雨后小巷','Lw Rd Mb Ms Rx Lt','Rw Lw Mx Lt Ms Rb'],
 ['住宅街区','Rd Lt Mx Ms Lb Rw','Ld Rx Mt Rb Ms Lw'],
 ['门岗挑战','Lb Rx Mt Ms Rw Ld','Rt Lb Mx Rd Ms Lw'],
 ['熟手连闪','Rx Lb Md Ms Rt Lw','Ld Rw Mb Lx Ms Rt'],
 ['街角回转','Ld Rw Mt Ms Lx Rb','Rx Lt Mw Lb Ms Rd'],
 ['城市传奇','Rt Lx Mb Ms Rd Lw','Lb Rx Mt Ld Ms Rw']
];
const laneToken={L:0,M:1,R:2},typeToken={c:'cone',d:'goose',x:'box',w:'water',b:'barrier',t:'cart',s:'bump'};
function streetDesign(order,index){
 const stage=3+((index-3)%STREET_STAGES.length+STREET_STAGES.length)%STREET_STAGES.length;
 const [name,before,after]=STREET_STAGES[stage-3];
 const coast=timingFor(order,index,0).coast,fast=coast*.81,event=fast*(.49+(stage%3)*.015),park=fast-3.25;
 // Six-gate phrases are progressively filled as there is room. Keep at least
 // 25 world units between gates even on the shortest job, and a real quiet
 // approach before the story and parking. Deliberate lane changes, never a
 // full-width fatal blockade. All brake beats are represented.
 const phrase=(tokens,start,end,offset)=>{
  const list=tokens.split(' '),n=Math.min(list.length,1+Math.floor((end-start)/1.75));
  const selected=list.slice(0,Math.max(1,n));
  if(!selected.some(t=>t[1]==='s')&&selected.length>2)selected[selected.length-1]='Ms';
  const step=(end-start)/Math.max(1,selected.length-1);
  return selected.map((token,i)=>{
   const lane=laneToken[token[0]],type=typeToken[token[1]],kind=token[1]==='s'?'slow':token[1]==='c'||token[1]==='d'?'single':'double';
   // Add small irregular timing changes only inside the available margin.
   const jitter=i>0&&i<selected.length-1?Math.min(.14,Math.max(0,(step-1.75)*.25))*((i+offset)%2?1:-1):0;
   return [start+step*i+jitter,lane,kind,type];
  });
 };
 const pre=phrase(before,3.65,event-1.95,stage),post=phrase(after,event+1.95,park-1.05,stage+1);
 // Four 3-star ribbons. The first is straight; the next three sit between
 // gates and lead into the marked safe lane, never inside a collision row.
 const row=(a,b,prefer)=>{
  const begin=a[0]+.38,end=b[0]-.34,mid=(begin+end)/2,lane=prefer??b[1];
  return [[begin,lane],[mid,lane],[end,lane]];
 };
 const stars=[[[.75,1],[1.48,1],[2.21,1]],row(pre[0],pre[1]),row(post[0],post[1]),row(post[post.length-2],post[post.length-1])];
 return {name,fast,coast,event,park,gates:[...pre,...post],stars,stage:stage+1};
}
/** Additional straight three-star ribbons between deliberate route beats.
 * Original 12 IDs and coordinates are never moved (old saves / pair checkpoint
 * compatibility). New IDs start at group 4. Gaps are measured in world units;
 * 6m steering margin accommodates the faster electric vehicles too. */
function denseExperience(order,index,design,gates,base){
 const scale=14.7*design.fast/order.distance,park=design.park*14.7,event=design.event*14.7;
 const mode=order.mode||'normal',baseOrder=orders.find(o=>o.id===order.id);
 const firstStop=mode==='pair'&&baseOrder?(baseOrder.distance+60)*scale:Infinity;
 const anchors=[{at:0,lane:1},{at:park/scale,lane:1},...gates,...base].sort((a,b)=>a.at-b.at);
 const candidates=[];
 for(let i=1;i<anchors.length;i++){
  const a=anchors[i-1],b=anchors[i],left=a.at*scale,right=b.at*scale;
  const lower=left+6,upper=right-6;if(upper-lower<9)continue;
  // Leave story, parking, and paired pick-up/handoff approaches clear;
  // do not occupy the large mid-route respite used by road encounters.
  if(left<event&&right>event)continue;
  const centre=(lower+upper)/2,pts=[centre-4.5,centre,centre+4.5];
  if(pts.some(x=>x<12||x>park-8||Math.abs(x-event)<25||
      (mode==='pair'&&(Math.abs(x-60*scale)<15||Math.abs(x-firstStop)<42*scale))))continue;
  candidates.push({centre,lane:b.lane,pts,left,right});
 }
 const target=longSecond(order,index)?6:mode==='normal'?(index===0?2:index<15?3:4):4;
 // Retain a clear pre-story roadside encounter window. In particular the
 // first football/tipsy tutorial must not be displaced beyond the story.
 if(index%4!==0){
  const quiet=candidates.filter(c=>c.right<event-23&&c.right-c.left>=26&&
   Array.from({length:Math.max(0,Math.floor((c.right-c.left-24)/2)+1)},(_,i)=>c.left+12+2*i)
    .some(x=>{const phase=((x%72)+72)%72;return phase>=30&&phase<66}))
   .sort((a,b)=>Math.abs(a.centre-event*.78)-Math.abs(b.centre-event*.78))[0];
  if(quiet&&candidates.length>target)candidates.splice(candidates.indexOf(quiet),1);
 }
 // Even distribution, not an unbroken wall of collectibles. Start nearest
 // each equally spaced target until the available safe gaps are exhausted.
 const selected=[];
 for(let n=0;n<target&&candidates.length;n++){
  const desired=park*(n+1)/(target+1);
  candidates.sort((a,b)=>Math.abs(a.centre-desired)-Math.abs(b.centre-desired));
  selected.push(candidates.shift());
 }
 selected.sort((a,b)=>a.centre-b.centre);
 return base.concat(selected.flatMap((r,g)=>r.pts.map((x,i)=>({id:'xp-'+(base.length/3+g)+'-'+i,at:x/scale,lane:r.lane}))));
}
/** Extend each already-authored collectible ribbon without moving an existing
 * ID or point. New indices 3/4 are allocated between the original three; the
 * sound chain follows physical road order, not ID suffix. Prefer equal spacing
 * on a straight lane; steerable lanes need time to settle before a pickup. */
function fiveStarExperience(order,design,gates,obstacles,base){
 const scale=14.7*design.fast/order.distance,event=design.event*14.7,park=design.park*14.7;
 const groups=new Map();for(const p of base){const key=p.id.split('-').slice(0,2).join('-');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p)}
 const first=orders.find(o=>o.id===order.id),stops=order.mode==='pair'?[60*scale,((first?.distance||0)+60)*scale]:[];
 const choose=(a,b,key,suffix)=>{
  const lo=a.at*scale,hi=b.at*scale,gap=hi-lo;
  for(const fraction of [.5,.40,.60,.30,.70,.25,.75,.19,.81]){
   const x=lo+gap*fraction;
   if(x-lo<2.15||hi-x<2.15||Math.abs(x-event)<20||x>park-5||stops.some(v=>Math.abs(x-v)<8))continue;
   const lanes=a.lane===b.lane?[a.lane]:[a.lane,b.lane];
   for(const lane of lanes){
    if(lane!==a.lane&&x-lo<3.5||lane!==b.lane&&hi-x<3.5)continue;
    if(obstacles.some(o=>o.lane===lane&&Math.abs(o.at*scale-x)<4))continue;
    if(gates.some(g=>g.kind==='slow'?Math.abs(g.at*scale-x)<3.8:g.lane!==lane&&Math.abs(g.at*scale-x)<3.8))continue;
    if(base.some(o=>o!==a&&o!==b&&Math.abs(o.at*scale-x)<2.15))continue;
    return {id:key+'-'+suffix,at:x/scale,lane};
   }
  }
  return null;
 };
 const result=[];
 for(const [key,row] of groups){
  row.sort((a,b)=>a.at-b.at);
  const a=choose(row[0],row[1],key,3),b=choose(row[1],row[2],key,4);
  result.push(...row.concat(a?[a]:[],b?[b]:[]).sort((x,y)=>x.at-y.at));
 }
 return result;
}

function pilotRoute(order,index){
 const mode=order.mode||'normal';
 if(mode==='normal'&&(!Number.isInteger(index)||index<0))return null;
 const base=PILOT_ROUTES[2];
 // Urgent is denser with a fair legal coast margin. Pair has an intermediate real handoff.
 let design=mode==='urgent'?{...base,name:'高价急单',fast:31,coast:38,event:15.7,park:28.2,
  gates:[[3.4,2,'single','cone'],[5.9,0,'double','cart'],[8.4,1,'double','barrier'],[10.8,1,'slow','bump'],[13.2,2,'double','box'],[18,0,'double','cart'],[20.4,1,'double','water'],[22.9,2,'double','barrier'],[25.1,1,'slow','bump'],[27.4,0,'double','cone']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.0,2],[4.8,1],[5.4,0]],[[18.7,0],[19.5,1],[21.1,1]],[[23.5,2],[24.3,1],[26.1,0]]]}:
 mode==='pair'?{name:'顺路拼单',fast:45,coast:56,event:16,park:42,
  gates:[[3.7,2,'single','cone'],[6.8,0,'double','box'],[9.6,1,'double','barrier'],[12,1,'slow','bump'],[14.1,2,'double','cart'],[19,0,'double','water'],[21.8,1,'double','barrier'],[24.6,2,'double','cart'],[27.4,1,'slow','bump'],[37,2,'double','water'],[39.2,1,'double','cone'],[41,0,'double','barrier']],
  stars:[[[.8,1],[1.6,1],[2.4,1]],[[4.4,2],[5.2,1],[6,0]],[[19.8,0],[20.6,1],[23,1]],[[38,2],[38.6,1],[40,1]]]}:(longSecond(order,index)?LONG_SECOND_DESIGN:(PILOT_ROUTES[index]||streetDesign(order,index)));
 if(mode==='urgent'){const k=28/31;design={...design,fast:28,coast:35,event:design.event*k,park:design.park*k,gates:design.gates.map(([t,...g])=>[t*k,...g]),stars:design.stars.map(row=>row.map(([t,lane])=>[t*k,lane]))}}
 const distance=order.distance,at=t=>distance*t/design.fast;
 const gates=design.gates.map(([t,lane,kind,type],i)=>({id:'gate-'+i,at:at(t),lane,kind,type}));
 const obstacles=[];
 for(const gate of gates){
  const lanes=gate.kind==='slow'?[0,1,2]:gate.kind==='single'?[gate.lane===1?0:1]:[0,1,2].filter(lane=>lane!==gate.lane);
  for(let i=0;i<lanes.length;i++){
   // Alternate the paired prop without moving the collision lane. Puddles and bumps
   // retain their coherent across-lane appearance.
   let type=gate.type;
   if(i&&type==='cart')type='barrier';
   if(i&&type==='box')type='cone';
   obstacles.push({at:gate.at,lane:lanes[i],type,hit:false,gateId:gate.id});
  }
 }
 const basePickups=design.stars.flatMap((row,g)=>row.map(([t,lane],i)=>({id:'xp-'+g+'-'+i,at:at(t),lane})));
 const pickups=fiveStarExperience(order,design,gates,obstacles,denseExperience(order,index,design,gates,basePickups));
 return {obstacles,pickups,pilot:{stage:mode==='normal'?(design.stage||index+1):3,name:design.name,fast:design.fast,coast:design.coast,
  deadline:mode==='urgent'?Math.ceil(design.coast*1.18):mode==='pair'?Math.ceil(design.coast*1.17):Math.ceil(design.coast*1.25),eventAt:at(design.event),parkingAt:at(design.park),
  // Preserve the established visual peak speed (~14.4 world units/s) while keeping
  // the distance and pricing data intact. Each route uses one internally unified scale.
  worldScale:14.7*design.fast/distance,gates}};
}
/** V5-compatible timing contract: retain the onboarding trio, extend standard
 * jobs gradually to one minute, then interleave progressively longer jobs.
 * Scene-time world distance is sized by streetDesign; gear speed gain remains
 * +10% and the UI's delivery distance remains the authored order distance. */
const NORMAL_DEADLINES=[32,39,44,46,48,50,53,55,57,60,60,60,60,62,60,65,60,66,60,68,60,70,60,72,60,74,60,76,60,80];
function normalDeadline(index){
 const i=Math.max(0,Math.floor(Number(index)||0));
 return i<NORMAL_DEADLINES.length?NORMAL_DEADLINES[i]:i%2===0?60:80;
}
/** Numbers are simulation seconds, not geographic travel or road speeds. */
function timingFor(order,index,gearLevel=0){
 const mode=order.mode||'normal';
 const baseCoast=longSecond(order,index)?LONG_SECOND_TRIAL.coast:mode==='urgent'?35:mode==='pair'?56:index<0?31:normalDeadline(index)-1;
 const gain=mode==='pair'?.40:.45;
 const deadline=Math.ceil(baseCoast)+1,speedFactor=gearLevel>0?1.10:1,coast=baseCoast/speedFactor;
 return {version:5,coast,fast:coast/(1+gain),gain,deadline,grace:mode==='pair'?24:20,baseCoast,speedFactor};
}
function roadRecords(raw){
 if(!Array.isArray(raw))return [];
 const ids=new Set();return raw.slice(0,12).flatMap(x=>{
  if(!x||typeof x.id!=='string'||!/^[-_a-zA-Z0-9:]{1,100}$/.test(x.id)||ids.has(x.id)||!['gate','elder','football','tipsy','box','duck','police','signal','zebra','turn','door','driver'].includes(x.kind))return [];
  ids.add(x.id);return [{id:x.id,kind:x.kind,text:typeof x.text==='string'?x.text.slice(0,100):'',seconds:Math.max(0,Math.min(12,Number(x.seconds)||0)),loss:Math.max(0,Math.min(30,Number(x.loss)||0)),violation:!!x.violation,...(typeof x.plotTitle==='string'?{plotTitle:x.plotTitle.slice(0,30),visual:String(x.visual||''),cash:Math.max(-1000,Math.min(500,Math.round(Number(x.cash)||0))),safeChoice:!!x.safeChoice}:{})}];
 });
}
/** One shared route definition for the 3D run and settlement validation. */
function routePlan(order,index,gearLevel){
 const timing=timingFor(order,index,gearLevel),pilot=pilotRoute(order,index);if(pilot)return {...pilot,timing,pilot:{...pilot.pilot,deadline:timing.deadline}};
 const obstacles=[],distance=order.distance,eventAt=distance*.57;
 const types=['cone','bump','water','goose','box'],count=9+Math.min(4,Math.floor((index-3)/6));
 for(let n=0;n<count;n++){
  const at=50+n*(distance-110)/count;
  if(Math.abs(at-eventAt)<28)continue;
  obstacles.push({at,lane:(index+n*2+1)%3,type:types[(index+n)%types.length],hit:false})
 }
 const pickups=[],centers=[27,Math.round(distance*.30),Math.round(distance*.70),Math.round(distance*.79)];
 let previousLane=1;
 for(let g=0;g<centers.length;g++){
  const preferred=g===0?1:(index+g*2+1)%3;
  const lanes=[preferred,(preferred+1)%3,(preferred+2)%3];
  if(g>0)lanes.sort((a,b)=>Number(a===previousLane)-Number(b===previousLane));
  // A row is chosen as a whole. No XP is placed next to a hazard, event or parking zone.
  let row=null;
  for(const shift of [0,-4,4,-8,8,-12,12]){
   const dates=[centers[g]+shift-7,centers[g]+shift,centers[g]+shift+7];
   if(dates.some(at=>at<15||at>distance-68||Math.abs(at-eventAt)<32||pickups.some(p=>Math.abs(p.at-at)<12)))continue;
   const lane=lanes.find(l=>dates.every(at=>obstacles.every(o=>o.lane!==l||Math.abs(o.at-at)>=15)));
   if(lane===undefined)continue;
   row=dates.map((at,i)=>({id:'xp-'+g+'-'+i,at,lane}));previousLane=lane;break;
  }
  if(row)pickups.push(...row)
 }
 return {obstacles,pickups,timing};
}
function pickupXP(input,p,gearLevel){
 if(!Array.isArray(input.experienceIds)||!Number.isFinite(input.distance))return 0;
 const valid=new Set(routePlan(p.order,p.index,gearLevel).pickups.filter(x=>x.at<=input.distance+1e-6).map(x=>x.id));
 return [...new Set(input.experienceIds.slice(0,80))].filter(id=>valid.has(id)).length;
}

// Simulated financial ledger: the same authoritative inputs determine both
// the old total and every displayed line. Cumulative rounding keeps fractional
// gear multipliers exact, including the interaction between categories.
const ROAD_LABEL={gate:'门岗通行',elder:'道路礼让',football:'足球突发',tipsy:'醉汉避让',box:'纸箱奇遇',duck:'鸭子奇遇',police:'交警临检',signal:'信号灯通行',zebra:'斑马线礼让',turn:'机动车未打转向灯右转',door:'车门突发',driver:'后车追尾险情'};
function rideViolationCounts(raw){
 const count=k=>Math.max(0,Math.min(5,Math.floor(Number(raw?.[k])||0)));
 return {motorLane:count('motorLane'),motorCollision:count('motorCollision'),wrongWay:count('wrongWay')};
}
function mergedRideViolations(saved,raw){
 const a=rideViolationCounts(saved),b=rideViolationCounts(raw);
 return {motorLane:Math.max(a.motorLane,b.motorLane),motorCollision:Math.max(a.motorCollision,b.motorCollision),wrongWay:Math.max(a.wrongWay,b.wrongWay)};
}
function deductionBreakdown({quality,violations,complete,lateSeconds,risk,eventTitle,outcome,roadEvents,rideViolations}){
 const lines=[];let base=0,rounded=0;
 const add=(id,label,detail,amount)=>{if(Number.isFinite(amount)&&amount>0)lines.push({id,label,detail,amount})};
 const scaled=(id,label,detail,units)=>{if(!units)return;const next=Math.round((base+units)*risk);add(id,label,detail+(risk===1?'':' · Lv倍率 ×'+risk),next-rounded);base+=units;rounded=next};
 const q=Math.max(0,Math.min(100,Math.round(quality))),damage=Math.ceil((100-q)/20);
 scaled('damage','餐品破损', '餐品完整度 '+q+'%',damage);
 let left=Math.max(0,Math.min(5,Math.floor(violations||0)));
 const count=(id,label,n)=>{n=Math.max(0,Math.min(left,n));if(n){scaled(id,label,n+' 次 · 模拟违规扣减',n*5);left-=n}};
 // Canonical event and road outcomes are preferred over client-only riding
 // classification. Any remaining count is explicit, never fabricated as an event.
 const road=Array.isArray(roadEvents)?roadEvents:[];
 if(outcome?.violation)count('violation:event','奇遇违规 · '+(eventTitle||'骑手奇遇'),1);
 for(const v of road)if(v.violation)count('violation:'+v.id,(ROAD_LABEL[v.kind]||'道路事件')+' · 违规',1);
 const riding=rideViolationCounts(rideViolations);
 count('violation:motorLane','机动车道违规占道',riding.motorLane);
 count('violation:motorCollision','机动车碰撞违规',riding.motorCollision);
 count('violation:wrongWay','机动车道逆行',riding.wrongWay);
 count('violation:riding','其他骑行违规',left);
 if(!complete)scaled('incomplete','未完成配送','配送未完成模拟扣减',3);
 const late=Math.max(0,Math.ceil(Number(lateSeconds)||0));
 add('late','配送超时','超时 '+late+' 秒',late?Math.round((2+Math.ceil(late/4))*risk):0);
 if(outcome)add('cash:event',(eventTitle||'骑手奇遇')+' · 赔付',outcome.plotTitle||'奇遇模拟赔付',Math.max(0,-(Number(outcome.cash)||0)));
 for(const v of road)add('cash:'+v.id,(ROAD_LABEL[v.kind]||'道路事件')+(v.kind==='police'?' · 模拟处罚':' · 赔付'),v.plotTitle||'道路事件模拟扣减',Math.max(0,-(Number(v.cash)||0)));
 return lines;
}
// Old saves never recorded the exact risk or item allocation. Show only
// directly preserved amounts and an explicitly labelled residual.
function receiptDeductions(receipt){
 const total=Math.max(0,Math.round(Number(receipt?.penalty)||0));
 if(!total)return [];
 const raw=receipt?.deductions;
 if(Array.isArray(raw)&&raw.every(v=>v&&typeof v.id==='string'&&typeof v.label==='string'&&typeof v.detail==='string'&&Number.isInteger(v.amount)&&v.amount>0)&&raw.reduce((a,v)=>a+v.amount,0)===total)return raw;
 let left=total;const lines=[];
 const add=(id,label,detail,amount)=>{const n=Math.min(left,Math.max(0,Math.round(Number(amount)||0)));if(n){lines.push({id,label,detail,amount:n});left-=n}return n};
 add('late','配送超时','超时 '+(receipt.lateSeconds||0)+' 秒',receipt.latePenalty);
 let known=add('cash:event',(receipt.eventTitle||'骑手奇遇')+' · 赔付',receipt.eventPlotTitle||'奇遇模拟赔付',Math.max(0,-(Number(receipt.eventCash)||0)));
 for(const v of Array.isArray(receipt.roadEvents)?receipt.roadEvents:[])known+=add('cash:'+v.id,(ROAD_LABEL[v.kind]||'道路事件')+(v.kind==='police'?' · 模拟处罚':' · 赔付'),v.plotTitle||'道路事件模拟扣减',Math.max(0,-(Number(v.cash)||0)));
 add('cash:legacy','其他奇遇赔付','历史记录未保存具体奇遇',Math.max(0,(Number(receipt.eventCompensation)||0)-known));
 add('legacy','历史其他扣减','旧版本未保存分项，不推测扣减原因',left);
 return lines;
}

// One evaluation per settled dispatch (both stops must qualify for a pair).
// Only current, timed receipts with the canonical main event and plausible elapsed time can earn the subsidy.
function orderRating({complete,deliveredCount,quality,violations,lateSeconds,timed,elapsed,minElapsed,safeEvent,roadSafe}){
 if(!deliveredCount||violations>=3)return 1;
 if(!complete||quality<60||violations>=2||lateSeconds>8)return 2;
 if(violations||quality<85||lateSeconds>3)return 3;
 if(timed&&elapsed>=Math.max(0,minElapsed-1)&&quality>=95&&lateSeconds===0&&safeEvent&&roadSafe)return 5;
 return 4;
}
function settle(s,input,now=Date.now()){
 if(s.ledger.some(v=>v.id===input.id))return s.ledger.find(v=>v.id===input.id)
 const d=dispatchState(s),p=pick(s,now);
 // Legacy v0.1 offline settlements lack an assignment ID; only the one system-matched order is eligible.
 if(input.orderId!==p.order.id||input.assignmentId&&input.assignmentId!==p.assignmentId||input.eventId&&input.eventId!==p.event.id)throw Error('wrong dispatched order')
 if(input.assignmentId&&!p.accepted)throw Error('order not accepted');
 if(p.order.longTrial&&(input.id!==p.assignmentId||input.assignmentId!==p.assignmentId))throw Error('wrong long assignment');
 if(!p.accepted){accept(s,p.assignmentId,now);p.vehicleGear=d.assigned.vehicleGear;p.equipmentTheme=d.assigned.equipmentTheme;}
 const stored=p.checkpoint?.eventResultId;
 if(stored&&input.eventResultId&&stored!==input.eventResultId)throw Error('event result changed after handoff');
 const outcomeId=stored||input.eventResultId,outcome=validatedOutcome(p,outcomeId,gearFor(s.xp));
 if(outcomeId&&(!outcome||input.eventId!==p.event.id))throw Error('invalid event result');
 if(outcome)input={...input,good:outcome.good,tag:outcome.tag,violations:Math.max(outcome.violation?1:0,input.violations||0)};
 const g=GEAR[gearFor(s.xp)],o=p.order
 const quality=Math.max(0,Math.min(100,Math.round(input.quality)));
 const timing=timingFor(o,p.index,rideGear(p,s.xp)),timed=input.timingVersion===5&&Number.isFinite(input.rideSeconds);
 const rescueKind=appliedRescueKind(p.adRescue,p.checkpoint)||appliedRescueKind(p.adRescue,input),rescueApplied=!!rescueKind,rescueExtra=['time','both'].includes(rescueKind)?15:0;
 const elapsed=timed?Math.max(p.checkpoint?.rideSeconds||0,Math.min(timing.deadline+timing.grace*2+rescueExtra,Math.max(0,input.rideSeconds))):0;
 const completed=!!input.complete&&quality>0&&(p.mode==='normal'&&!timed&&!o.longTrial||input.distance>=o.distance-1)&&(!timed||elapsed<timing.deadline+timing.grace+rescueExtra);
 const pair=p.mode==='pair',firstDelivered=pair&&!!p.checkpoint;
 if(firstDelivered&&input.distance<p.firstStop-1)throw Error('result precedes saved handoff');
 if(pair&&completed&&!firstDelivered)throw Error('first handoff not completed');
 const firstQuality=firstDelivered?Math.max(1,Math.min(100,Math.round(p.checkpoint.quality))):0;
 const deliveredCount=pair?(completed?2:firstDelivered?1:0):completed?1:0;
 const canonicalRoad=timed?roadRecords([...(p.checkpoint?.roadEvents||[]),...(Array.isArray(input.roadEvents)?input.roadEvents:[])]):[];
 const violations=Math.max(0,Math.min(5,Math.floor(Math.max(input.violations||0,p.checkpoint?.violations||0,(outcome?.violation?1:0)+canonicalRoad.filter(v=>v.violation).length))))
 const lateSeconds=timed?Math.max(0,Math.ceil(elapsed-timing.deadline-1e-6)):0;
 const latePenalty=lateSeconds?Math.round((2+Math.ceil(lateSeconds/4))*g.risk):0;
 const cash=[Number(outcome?.cash)||0,...canonicalRoad.map(v=>Number(v.cash)||0)];
 const eventCompensation=cash.reduce((a,v)=>a+Math.max(0,-v),0),eventBonus=cash.reduce((a,v)=>a+Math.max(0,v),0);
 const deductions=deductionBreakdown({quality,violations,complete:completed,lateSeconds,risk:g.risk,eventTitle:p.event.title,outcome,roadEvents:canonicalRoad,rideViolations:mergedRideViolations(p.checkpoint?.rideViolations,input.rideViolations)});
 const deduction=deductions.reduce((sum,v)=>sum+v.amount,0);
 const qualifies=completed&&lateSeconds===0&&quality>=90&&violations===0&&(!pair||firstQuality>=90);
 const baseFare=pair?(firstDelivered?p.base.fare:0)+(completed?p.secondary.fare:0):completed?o.fare:0;
 const rating=orderRating({complete:completed,deliveredCount,quality:pair?Math.min(quality,firstQuality):quality,violations,lateSeconds,timed,elapsed,minElapsed:timing.fast,safeEvent:!!outcome&&(outcome.safeChoice??outcome.good),roadSafe:canonicalRoad.every(v=>!v.violation&&v.safeChoice!==false)});
 const ratingBonus=rating===5?3*deliveredCount:0;
 // Climate is derived from the persisted assignment and never trusted from the client.
 const climate=climateFor(p),weatherBonus=climate.weatherBonus*deliveredCount;
 const dailyRewards=crossedDailyRewards(s,dayKey(now),deliveredCount),dailyRewardBonus=dailyRewards.reduce((sum,m)=>sum+m.bonus,0);
 const gross=(deliveredCount?Math.round(baseFare*g.bonus+(input.good?4:0)+((pair?firstQuality:quality)>=90?3:0))+(qualifies?p.bonus:0):0)+eventBonus+ratingBonus+weatherBonus+dailyRewardBonus;
 const baseExp=pair?(firstDelivered?p.base.exp:0)+(completed?p.secondary.exp:0):completed?o.exp:0;
 const xpBase=deliveredCount?Math.max(1,Math.round(baseExp+((outcome?.safeChoice??input.good)?9:1)+(quality>=90?5:0)-violations*8)):0;
 const xpPickup=deliveredCount?pickupXP(input,p,rideGear(p,s.xp)):0;
 const xp=xpBase+xpPickup;
 const r={id:input.id,assignmentId:p.assignmentId,vehicleGear:rideGear(p,s.xp),equipmentTheme:rideTheme(p,s.xp),day:dayKey(now),at:now,orderId:o.id,eventId:input.eventId||'',eventTitle:input.eventTitle||'',food:o.food,place:o.place,complete:completed,
 quality,good:!!input.good&&completed,violations,penalty:deduction,deductions,rating,ratingBonus,weather:climate.weather,weatherName:climate.weatherName,weatherBonus,dailyRewards,dailyRewardBonus,gross,income:gross-deduction,distance:Math.round(Math.max(0,Math.min(o.distance,input.distance||0))),xp,xpBase,xpPickup,tag:String(input.tag||''),...(outcome?{eventResultId:outcome.id,eventResultText:outcome.text,eventChoice:outcome.action,eventPhase:eventPhase(p.event),...(outcome.plotTitle?{eventPlotTitle:outcome.plotTitle,eventVisual:outcome.visual,eventCash:outcome.cash,eventSecondsCost:outcome.seconds,eventQuality:outcome.quality}:{})}:{})};
 // Optional new receipt fields are display/QA metadata, never additional XP or income.
 if(eventCompensation||eventBonus){r.eventCompensation=eventCompensation;r.eventBonus=eventBonus}
 const driverCompensation=canonicalRoad.filter(v=>v.kind==='turn'||v.kind==='driver').reduce((n,v)=>n+Math.max(0,Number(v.cash)||0),0);if(driverCompensation)r.driverCompensation=driverCompensation;
 if(timed){r.timingVersion=5;r.deadline=timing.deadline;r.rideSeconds=Math.round(elapsed*10)/10;r.lateSeconds=lateSeconds;r.latePenalty=latePenalty;r.roadEvents=canonicalRoad;}
 if(p.mode!=='normal'){
  r.mode=p.mode;r.deliveredCount=deliveredCount;r.modeBonus=qualifies?p.bonus:0;r.offeredBonus=p.bonus;
  if(pair){r.secondaryId=p.secondary.id;r.firstDelivered=firstDelivered;r.firstQuality=firstQuality;r.firstFood=p.base.food;r.secondFood=p.secondary.food;r.firstPlace=p.base.place;r.secondPlace=p.secondary.place;r.saved=p.saved;
   r.safeDeliveredCount=violations===0?(firstDelivered&&firstQuality===100?1:0)+(completed&&quality===100?1:0):0;
  }
 }
 const pilot=pilotRoute(o,p.index)?.pilot;
 if(pilot&&input.pilotStage===pilot.stage){
  const bound=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
  r.pilotStage=pilot.stage;r.bestCombo=bound(Math.max(input.bestCombo||0,p.checkpoint?.bestCombo||0),pilot.gates.length+(pair?3:2));
  r.safeGates=bound(Math.max(input.safeGates||0,p.checkpoint?.safeGates||0),pilot.gates.length);r.gateCount=pilot.gates.length;
  if(!timed)r.rideSeconds=Number.isFinite(input.rideSeconds)?Math.round(Math.max(0,Math.min(timing.deadline+timing.grace*2,input.rideSeconds))*10)/10:0;
  r.eventSeconds=Number.isFinite(input.eventSeconds)?Math.round(Math.max(0,Math.min(600,input.eventSeconds))*10)/10:0;
 }
 if(p.spillFilm){r.spillFilm=true;r.spillFilmUsed=p.checkpoint?.spillFilmUsed===true||input.spillFilmUsed===true;}
 if(rescueApplied)r.adRescue=rescueKind;
 if(completed&&violations===0){r.adBonusBaseFare=baseFare;r.adBonusBaseXp=xpBase;}
 if(o.longTrial)r.longTrial=true;
 s.ledger.push(r);s.xp+=xp;
 if(o.longTrial){
  // Long trial counts toward real XP and daily delivery statistics but does
  // not advance authored progress or consume/refill the primary offer.
  const old=d.assigned.resumeAssignment;
  d.assigned=old&&!old.accepted&&!old.longTrial&&typeof old.id==='string'?old:null;
 }else{s.nextOrder++;d.cursor=(pair?orders.findIndex(v=>v.id===p.secondary.id)+1:d.assigned.orderIndex+1)%orders.length;d.assigned=null;}
 s.streak=completed&&quality===100&&violations===0?s.streak+1:0;s.bestStreak=Math.max(s.bestStreak,s.streak)
 return r
}
const RiderCore={GEAR,activeTheme,equipTheme,rideTheme,currentTheme,equippedGear,rideGear,currentGear,equipGear,orders,events,dayKey,gearFor,empty,restore,stats,pick,settle,dispatchState,refusalInfo,setPreferences,preferenceCount,accept,acceptLong,refuse,DEFAULT_PREFS,routePlan,modeUnlocked,modeOffer,longOffer,previewOffer,confirmHandoff,refreshInfo,refresh,beginRefreshAd,cancelRefreshAd,completeRefreshAd,eventPhase,eventResults,eventOutcome,eventOutcomeById,plotResults,plotOutcome,timingFor,rideViolationCounts,deductionBreakdown,receiptDeductions,orderRating,DAILY_DELIVERY_REWARDS,dailyRewardProgress}
export default RiderCore;
