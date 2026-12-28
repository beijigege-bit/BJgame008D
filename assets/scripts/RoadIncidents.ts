/** Roadside interactions are independent of the delivery-parking event library.
 * Append new text at the end to preserve saved result IDs. */
export type Choice={label:string;seconds:number;loss:number;violation:boolean;results:string[]};
export type Incident={kind:string;title:string;story:string;choices:Choice[]};
type Result={id:string;text:string;seconds:number;loss:number;violation:boolean};

function choice(label:string,seconds:number,results:string,loss=0,violation=false):Choice{
    return {label,seconds,loss,violation,results:results.split('|')};
}

/** These incidents may only trigger at the entrance to a gated destination.
 * Neither pedestrians crossing nor footballs nor drunk walkers belong here. */
export const gateIncidents:Incident[]=[
    {kind:'guard',title:'门卫不让进',story:'门卫：没有登记不能进。你停在闸杆前，保温袋里传来咕嘟一声。',choices:[
        choice('出示配送码登记',3,'门卫扫了配送码，顺手给保温袋安排了访客身份|门卫一看订单备注说又是那位不吃香菜的住户，核验后放行|登记笔上绑了根长绳，门卫说昨天它差点跟一份黄焖鸡私奔了|门卫填访客姓名时笔一停：这位“超大碗螺蛳粉”先生的名字可真长！核验后开门|门卫读着订单称呼：原来“暴走饭团”是一位顾客|登记机说请稍候，门卫对着餐袋补了句：各位食材，马上轮到你们|门卫核对楼栋，发现自己刚才把六栋看成了六楼|他给外卖袋留出宽度，仿佛在指挥飞机进库|门卫说今天第一百次登记，给你口头颁了个纪念章|登记屏提示验证成功，门卫补充“请照顾好那碗汤”|门卫画了张地图，三角形是楼，圆形是喷泉，那团猫是他画得最像的东西|登记按钮被按得发亮，门卫叫它日常健身器|门卫核对信息说人进去了就好，别让奶茶迷路|访客机吐出一张纸条，门卫看到“欢迎参观”：对着自己的岗亭做了个请进展馆的手势'),
        choice('致电顾客确认',5,'顾客接起来先问是不是他的饭，门卫替你回答是的|顾客说门卫认识他家狗，门卫先核对本人再放行|顾客正在开会，小声说是我的饭，旁边同事突然都开始讨论午餐战略|顾客从窗台挥手，门卫要求先电话核实身份|电话接通时锅碗敲得山响，顾客说在试镜厨房节目，其实正在找吃饭的碗|顾客背错门号后陷入沉思：昨天还是五号楼，怎么今天我住六号楼了？|门卫听见顾客说马上下来，笑称今天又有人算错电梯时间|顾客手机在播如何做饭，暂停视频接订单：今天这道菜叫放过自己|电话对面传来孩子报门牌号的声音，大人连忙重新核验|顾客定位显示健身房，核验后改成办公室：锻炼计划显然输给了一份盖浇饭|顾客说快到家了，门卫问他是否在自己楼下|顾客在电话里说谢谢三遍，门卫摆手说登记一次就够|顾客说保温袋比他的空调房还适合休息，确认后门开了|通话完成时岗亭时钟响了一声，门卫说这次准点赶上开门')
    ]},
    {kind:'reader',title:'门禁认错人',story:'智能门禁看向餐袋：“欢迎，新住户！”门卫叹气，说机器今天格外热情。',choices:[
        choice('请门卫人工核验',3,'门卫拍了拍机器，说明你不是刚买房的麻辣烫|门卫绕到侧面核验，机器仍在给餐袋打招呼|人工核验通过，保温袋被系统误称为热心邻居|门卫把设备调回访客模式，屏幕才停止欢迎业主|机器给保温袋提示着装不规范，门卫盯着袋子：总不能让它自己脱雨衣吧！|门卫登记完毕，门禁认真祝你用餐愉快|门卫已核验订单，机器还提示请眨眼，他指着袋子说它只会冒热气|门卫说每次它误认热水壶都要重新校准|人工窗口终于给你放行，智能机亮起尴尬的蓝灯|门卫把机器的昵称改成慢半拍，随后登记放行|门卫解释机器只认二维码，不懂每个袋子都不是住户|门卫确认来访事由，系统却显示“欢迎第二次见面”|机器显示识别满分，门卫给它鼓掌：恭喜，你终于认出人与一碗汤的区别|设备识别结束，门卫夸你是今天唯一会等机器的人'),
        choice('重新扫码等验证',4,'你换了角度扫码，屏幕把欢迎住户改成了欢迎骑手|二维码终于对焦，机器发出像开饭铃一样的滴声|屏幕亮起绿灯，刚才的问候记录被悄悄清空|机器扫到配送码前还优雅地识别了三片香菜，门卫说请退出美食拍摄模式|屏幕开出一朵电子小花，像送给餐袋的入园纪念礼物|扫描框精准捕捉配送码，却还把袋子框成了人形|系统自豪地宣布认证成功，门卫说它今天终于没把店铺菜单录进业主名单|屏幕等待时显示请微笑，下一秒切回访客界面|你把码举平，机器像舞台追光一样追上了它|识别完成，门禁屏幕的进度条刚好跑完一圈|机器在反光处转了半天，最终识别到了正确二维码|系统语音播报请进，响得岗亭里的人都抬了头|扫描仪闪了三次，岗亭的猫睁眼四次：机器都比猫更认真上班|门禁终于批准进门，屏幕把等候画成了一个小沙漏')
    ]},
    {kind:'mic',title:'对讲机串台',story:'门岗对讲机传来食堂叫号声。门卫指着物业分机号提醒你别按错。',choices:[
        choice('按正确物业分机',2,'物业说已登记，食堂那头还在喊八号粉面|正确分机接通，背景打印机开始打节拍，物业核验声仿佛在念午间快板|物业核验订单后赞许你拨对了今天最难的四位数字|物业问来访事由，串台的食堂大喊不要葱！门卫无奈地重新确认配送|物业确认楼号后干脆给对讲机重新贴了标签|分机接通第一句是您好，第二句是我不是食堂|物业核对来访信息时旁边有人争论加蛋，前台随口说你这单不能记两遍蛋|对讲机终于清净了，门卫说这才叫工作频道|物业确认后，前台顺手把食堂号码贴到另一侧|你拨对分机，门卫把手里的备用号码表郑重收好|物业核验完成，刚才的餐点叫号被关进静音模式|正确频道只响了一声，门卫宣布《今天吃什么》广播剧暂时停播|物业提醒你左转找楼，声音比食堂报菜名平静太多|前台听清配送码，在另一边说总算来了一通正经电话'),
        choice('请门卫帮忙联系',4,'门卫接过对讲机先说不是点餐，才把物业叫出来|门卫切频道还比了个收声手势，仿佛兼职主持深夜美食电台|门卫关掉误开的食堂分机，叫号声戛然而止|他打了个内部电话，顺便提醒他们频道标签掉了|门卫把设备摆正，物业总算接听：欢迎回到不是点菜的频道|核验成功，门卫宣布对讲机今日不再兼职报菜名|他听清物业回复后才开门，食堂频道仍在忙碌|通讯录首页只有物业和食堂两个号码，门卫说这本书分为工作篇和生活篇|门卫按着通话键，另一头的同事说今天已经串台五次了|门卫完成确认后，把拨号步骤教给刚换班的同事|对讲机被调整为单一频道，门卫说总算能安心喝水|门卫大声播报登记完成，隔壁岗亭还以为今天新开了午间新闻栏目|门卫修好了串台，刚才的食堂报菜成了岗亭笑话|他确认物业放行时把话筒递回底座，仿佛给电台主持人谢幕')
    ]},
    {kind:'pass',title:'临时通行证',story:'园区只认蓝色访客码。顾客发来的两张图里，一张是访客码，一张是午饭菜单。',choices:[
        choice('核对蓝码并扫描',2,'蓝码通过，菜单那张仍老老实实留在聊天框|扫描器只认蓝码，午饭菜单差一点成了通行证|核验通过时屏幕闪了一下，保温袋获得台前通行权限|访客二维码生效，门卫提醒菜单不要喂给机器|读码器成功识别，午餐照片在旁边失去了竞选访客代表的机会|系统显示来访一次，你为餐品保留了真正的目的地|蓝码滴一声，前台松口气：之前她研究半天，才知道图片里的黑点全是芝麻|扫描结束，门卫说菜单虽好看却不能进门|扫描器发出叮的一声，门卫说恭喜本次到站乘客，西红柿炒蛋|访客码验证成功，顾客随后撤回了错误照片|你点开正确图片，屏幕的绿色勾号终于有了工作|门禁检测到有效时间，菜单里的酸辣粉仍无有效期|蓝码亮起，门卫夸你在两张图中抓重点的本领|凭证生成后屏幕问是否携带宠物，门卫说你这袋不是活蹦乱跳的水煮鱼'),
        choice('请前台代登记',5,'前台问来访人数，门卫笑说只能填一人，奶茶不算|登记很认真，连餐袋差点也被分配一张访客牌|前台写下送餐，打印机吐出两张纸：一张登记凭证，一张她自己的外卖小票|来访单填好，门卫发现手写蓝码比菜单直观多了|前台先确认收餐人，才把位置标在楼层图上|登记夹里弹出一张食堂促销券，前台说办公设备也盼着下班吃饭|核验时前台说今日访客全在找午饭，原来是饭点到了|登记表让选随行物品，前台看着一杯奶茶：本来不想给它办理个人访客|前台看了两张图，确认菜单不能拿来换通行证|登记完后她盖了个特别端正的章，像给传票盖章一样庄重|前台确认授权后，访客屏只剩一个绿色大字“进”|前台找蓝笔登记蓝码，门卫掏出支粉笔：这颜色搭配显然不是现在最重要的事|通行凭证长得像超市小票，前台说既没折扣也不能兑换第二杯奶茶|前台核实后将新地址圈成地图重点，防止让午饭去错楼')
    ]},
    {kind:'shift',title:'门卫交接班',story:'刚换班的门卫拿到一本旧登记册，两位同事正在互相确认今天的来访记录。',choices:[
        choice('按新岗亭流程登记',3,'新门卫打开空白一页，邀请你成为本班第一位访客|登记完毕，两位门卫终于不用在旧本子里寻找今天|新门卫把第一笔登记写出开学第一天的认真劲儿，就差给保温袋发文具盒|核验通过，旧班门卫放心把杯子带回了休息室|新门卫清楚记录了楼号，交班过程获得了圆满结尾|登记签字后，旧门卫说他的最后一项任务正式结束|新门卫重新核验配送码，顺带教会系统如何打开今日页面|登记册打开崭新一页，门卫郑重其事地写下本班第一位客人：一份午餐的陪同人员|两位门卫交接顺利，新门卫给你指出不绕路的门内指引|旧门卫已经把外套穿到一半，又探回头确认登记：他说这叫最后一道下班题|新门卫贴好值守牌，旧门卫拿走水杯的表情像终于放了暑假|门禁启动后，新门卫拿起登记笔宣布今日工作正式上线|新岗亭的第一条登记规规矩矩，门卫甚至检查了标点|新门卫开局成功，旧门卫指着保温袋说看吧，第一单任务奖励是闻了个饭香'),
        choice('等交接后请他们核验',5,'门卫数钥匙数到最后，发现钥匙圈上还挂着一枚小煎蛋造型挂件|新门卫接过对讲机，旧门卫提醒别切到食堂频道|两人互相核对楼号，你终于成了他们共同完成的事项|交班完成后旧门卫说下班第一件事就是找饭|交接单填写完还剩一格，后来专门留给你的来访号|两位门卫擦掉玻璃上的雾，老门卫感慨今天的天气连岗亭都像个蒸笼|旧班提醒新班最容易写错的门牌，恰好是此单目的地|核验成功时两位门卫异口同声说请进，像排练过一样|五秒钟的交接等候仿佛听完一整篇《对讲机如何充电》，课程实践就是核验你的配送码|交班簿还剩一个签名格，两位门卫都以为应该对方签，签完才破案|门卫交接完备用通行表，下一张便用于核验你的信息|等待结束后新门卫说工作已就绪，旧门卫补充：我也已就绪，目的地食堂|两位门卫核对清楚后，新门卫把旧钥匙放回标记好的柜子|交班本合上的一刻，电子钟报了整点，两位门卫同时做出任务完成的表情')
    ]},
    {kind:'directory',title:'楼号登记乌龙',story:'入口楼栋指示图刚换过，登记板还用旧编号。门卫提醒先确认楼号才能放行。',choices:[
        choice('核对门牌与订单地址',3,'核对完成，原本写着A栋的箭头终于不再指向B栋|门卫拿出新版平面图，旧图被贴上了“退休”标签|订单地址找到正确楼栋，门卫用地图上的十个方块给你颁发了园区解谜证书（口头）|你逐字比对门牌，门卫终于发现那一横不是装饰|核对无误后门卫夸订单写得清楚，不像他手里的旧图|新版地图粉楼蓝楼并排，门卫说它现在像积木说明书，至少不会装反|门卫对照地址找到正确入口，顺手把旧指示箭头扶正|门牌确认成功，旧登记表上的旧地址被划了一条整齐的线|你俩找了五个不同之处，门卫宣布今天社区找不同比赛冠军就是登记板|送餐信息核实后，岗亭贴了一张小便签说明新编号|门卫取出楼号对照表说楼栋更名是确定任务，不是给顾客开放抽奖功能|核对通过，门卫把新地图上折角的部分认真展开了|指示图说明楼栋已更名，订单地址终于获得官方认证|你和门卫从二十个相似方块里找到唯一正确楼号'),
        choice('请顾客发新地址并登记',5,'顾客在新楼照片里画了一个巨大的红圈，把半栋楼和一株树都圈进去了|顾客自己也习惯说旧编号，门卫帮他确认了新版名字|顾客用消息解释别走错门，门卫说这比旧图还清楚|地址补充好了，顾客把指路图里的三个猜测箭头删掉了|顾客发来的新照片拍到了整张门牌，终于不用放大到像素块|门卫收到新编号，在值班本上补充了今日第一条更名记录|顾客承认楼名刚改，自己回家都绕了一圈：本园区欢迎挑战模式暂缓开放|电话核验后顾客提供了完整门牌号，门卫把它念得格外认真|顾客说盆栽旁边就是我家，门卫指指照片里一整排盆栽：咱先核实门牌吧|新地址确认成功，顾客笑称园区改名字比他换外卖口味还勤|门卫重新登记时顾客把旧地图撤回，现场少了一份历史文物|顾客标记好新楼栋，门卫把错误的门口指向讲解清楚|登记完成后顾客发来谢谢，庆祝这单不用考地理|顾客发来三行地址备注，门卫读完说这够出一道阅读理解题了，关键还是楼号')
    ]}
];

/** Independent road event: elderly pedestrian has priority, unsafe crossing is blocked. */
export const elderIncident:Incident={kind:'elder',title:'奶奶要过马路',story:'奶奶提着买菜袋，正要穿过前方非机动车道。请先停稳、确认她安全通过。',choices:[
    choice('减速避让，确认安全再走',4,'奶奶安全过了马路，回头给你竖了个大拇指|她拎着一袋葱走过，葱摇成了今天第一面胜利旗|奶奶走完说汤要是洒了算不算提前给路边树浇水？两位都笑了，安全通过|奶奶到对面才拍了拍手腕：今天的步数目标是买完菜，不是竞速破纪录|奶奶挥挥手，身后的买菜袋随着脚步晃得像小钟摆|奶奶到安全区域才掏出购物清单，盯着“买葱”两字又看了看手里三捆葱|奶奶安全通过后说真不错，今天的菜和你的饭都不洒|她过完路抚平菜袋，露出里面一棵比整个袋子都想出头的大白菜|奶奶礼貌道谢，看看计步器：买了一次菜，完成了一项支线任务|她走到路边才整理帽子，原来风把帽檐吹歪了|奶奶到了对面回头竖起拇指，又低头看菜篮：土豆今天也给你五星好评|她到对面后拿出老花镜，发现买菜清单上还写着买葱|奶奶让你别着急，刚买的鸡蛋也是怕晃的|她过街成功后像过了自己的一小关，也给你送来一声谢谢'),
    choice('停稳，礼貌示意慢慢过',5,'奶奶放心点头，说自己还以为遇到了交通志愿者|她看清你的手势才慢步过去，笑说今天的礼让特别有仪式感|奶奶摆手表示明白，过完还把菜袋里的菜叶扶正|她走到安全区域后对你说慢点好，饭到了人也到了|奶奶看见礼让动作后笑起来，过路过程像一场友好接力|她指指旁边的斑马线，确认你也看清后才安全通行|奶奶安全到达后也比了个暂停手势，说你像个交警预备队，她今天只是买菜演习|她走到对面才把购物袋换了只手，还给你一个感谢眼神|奶奶说年轻人有耐心，刚才的手势比她的老花镜还清楚|奶奶看懂手势安全通过，忍不住拍拍菜袋：别紧张，今天不坐刺激项目|奶奶到对面才找钥匙，掏出来先看一眼：这串怎么比保温袋还沉|奶奶说最近练步行，这次算第一次解锁双人合作过街成就|她在对面安全站定，给你的保温袋也夸了一句乖|奶奶过完路比了个赞，说原本买的是西红柿，没想到顺便收获了一份安心'),
    choice('直接冲过去（危险）',8,'安全系统及时拦停，车筐晃了晃，得让奶奶先过去再检查餐品|系统阻止危险抢行，奶奶安全通过后你收到文明骑行提醒|车辆自动停稳，保温袋轻轻一颤，恢复前还得重新确认餐品|危险动作被拦住，计时提示抢行不但没省时间反而要多等|系统制动并提示礼让行人，奶奶平安走过后才能继续|试图绕行被安全引导制止，餐袋晃动后补了一次检查|路线指引变成红色停靠提示，等待奶奶通过后才恢复|抢行意图触发安全提示，模拟扣减后你必须停住等待|保护行人功能启动，车辆在安全距离内停下，请重新确认通路|违规尝试被锁定，奶奶安全走完，餐品状态已记录损耗|警示音提醒行人优先，车辆停止，礼让后再重新出发|系统及时阻止抢行，保温袋状态提醒你这可不是加速的路段|安全保护生效，尝试抢过去的时间反倒耗在重新确认餐品上|危险操作被拦停，奶奶安然通过，配送记录记下了一次不规范尝试',10,true)
]};

/** Actual lane impacts, separate from gate or scheduled roadside events. Each
 * type gets one interactive story per assignment; subsequent impacts keep their
 * normal physical penalties. Choices charge handling time after the impact. */
export const boxIncident:Incident={kind:'box',title:'纸箱开盲盒',story:'咚！骑手停稳，纸箱散开滚到安全区。箱主跑来：“等等，我的宝贝！”',choices:[
    choice('靠边停好，帮忙收拾',3,'箱里全是小纸箱，套娃套到最后只剩一张写着“谢谢”的纸|箱主说这是公司的搬家箱，里面最大的资产是一把会议室遥控器|一卷胶带滚了出来，箱主宣布它是今天唯一成功逃离工位的同事|纸箱里冒出一只带帽子的塑料鸭，箱主说这是他的办公桌吉祥物|盒底掉出一叠采购单，第一项正好是更结实的纸箱|你把散落纸盒叠好，箱主举着最小的盒子说这是纸箱家族幼儿园|箱主掏出一张快递单，原来他寄的是一箱空气缓冲袋|纸盒里装着一打空杯，箱主说他的奶茶创业项目还没买奶茶|最后捡起的是一个写着“轻拿轻放”的大贴纸，箱主郑重贴回箱顶|箱主一边道谢一边找出一只计算器：它刚刚算出了本次纸箱损耗为零|原来箱中是废纸模型奖杯，箱主颁了你一个口头最佳救箱奖|纸箱里都是折叠好的纸帽，箱主戴了一顶又给箱子戴了一顶|箱主把箱盖重新合上，发现里面的泡沫比自己的行李还讲究|收拾完才发现箱上写着“请勿翻滚”，箱主说今天这条申请被驳回了'),
    choice('联系箱主，检查餐品再走',4,'箱主赶来先看了你的汤，宣布纸箱不重要，汤才是今天的重点保护对象|箱主接电话说箱中没有宝贝，只有一位已经退休的键盘|你打开餐袋检查，饭团丝毫未动，箱主说它比自己开会还坐得住|箱主搬走空箱，一脸认真感谢你帮它完成了搬家前的抗震项目|箱主说原本打算回收纸箱，没想到先收到一个意外提醒|餐品检查完毕，箱主从纸箱中找出备用胶带，接着给自己的盒子办了加固手续|箱主拿走箱子，顺手拍掉上面的灰，称这次运输包装终于有了实战经验|你确认汤盒盖紧，箱主说下次给自己的纸箱也配一个盖子|箱主一看是装气泡膜的盒子，笑称里面的保护层比外壳还贵|箱主把纸箱放到门内，告诉你它只是出来透气，现在已结束自由活动|你检查餐袋，箱主检查纸箱，两人同时点头宣布各自的物品已通过质检|箱主说盒中全是假花，幸好不用给它们做心理辅导|箱主接走纸箱，发现贴着“站立摆放”的箭头刚刚退休了|你重新确认包装，箱主抱着盒子给它上了一堂不要占道的安全课')
]};
export const duckIncident:Incident={kind:'duck',title:'鸭鸭来碰瓷？',story:'嘎！紧急刹停时车筐轻触鸭子的尾羽，它毫发无伤，蹦到路边叉翅膀，仿佛要投诉。',choices:[
    choice('停稳，确认鸭子没事',3,'鸭子嘎了三声，摇摇屁股继续走，仿佛刚念完三条差评|鸭子绕着餐袋走一圈，没找到鱼，立刻撤回了自己的五星预约|鸭子伸长脖子看了看，你还以为它在核对自己的订单号|鸭子抖了抖羽毛，庄严地给空气盖了一个鸭掌印|鸭子走回路边踩上水坑，原来它只是想赶上自己的洗澡时间|鸭子先嘎后点头，像一位刚批准通行的迷你门卫|它安全走开，身后两只鸭子排成一列，居然自行组织了步行小队|鸭子昂首离开，尾羽完整，仿佛刚刚赢得一场无声辩论|鸭子看了一眼保温袋，嫌弃地转身：原来你送的不是它的午饭|鸭子扇了扇翅膀，抖出一根本来就松掉的羽毛，当场宣布换季|鸭子低头盯着自己的倒影，完全忘了刚才为何发脾气|鸭子摇摇摆摆走到安全处，走路比你的导航还自信|它在草堆旁嘎了一声，附近的鸭群竟然整齐回应，像在开例会|确认鸭子没事后它拍了拍翅膀，转身迈出六亲不认的安全步伐'),
    choice('请饲主把鸭子带回安全区',4,'饲主拿着小盆一喊，鸭子秒变乖宝宝，原来它的紧急联系人是饭盆|饲主赶来喊“别加班”，鸭子立刻归队，原来它每天负责门口巡逻|鸭子看到饲主转身就走，刚才的嚣张气势瞬间只剩一根尾羽|饲主说它每次见到外卖袋都以为有投喂，今天终于学会了认错|鸭子回到院子，饲主给它关好门，它隔着栅栏还礼貌地嘎了一声|饲主用食盆把鸭子引回安全区，它一路像下班打卡一样急切|饲主介绍鸭子的名字叫“不着急”，它果然花了好几秒才肯回家|饲主轻声招呼，鸭子居然带回两位鸭同事，像刚完成集体出勤|鸭子听见吃饭的提示就掉头，饲主说它的导航只认两个字：开饭|饲主接回鸭子，确认无伤，说家里的戏精今天终于有了观众|饲主指向院门，鸭子竟自己走了过去，像一台会嘎嘎报站的小车|饲主把鸭子领回草地，鸭子一屁股坐下，宣布自己的巡街任务结束|饲主笑着说这只鸭喜欢围观送餐，但今天已经取消了围观资格|鸭子回家后还对着院门嘎了一声，饲主翻译：谢谢，骑车慢点')
]};
export const collisionIncidents=[boxIncident,duckIncident] as const;

const RESULT_COUNTS=[11,12,13,14] as const;
function hash(s:string):number{
    let h=2166136261;
    for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);
    return h>>>0;
}
/** Zero-based rider tier 0..3, stable deterministic result for a seeded incident.
 * Replaying the same interaction/choice cannot reroll it. */
export function incidentResult(incident:Incident,index:number,level:number,seed:string):Result|undefined{
    if(!Number.isInteger(index)||index<0)return undefined;
    const c=incident.choices[index];
    if(!c||!c.results.length)return undefined;
    const tier=Math.max(0,Math.min(3,Math.floor(Number.isFinite(level)?level:0)));
    const count=Math.min(c.results.length,RESULT_COUNTS[tier]);
    const i=hash(seed+'|'+incident.kind+'|'+index)%count;
    return {id:incident.kind+'-'+index+'-'+(i+1),text:c.results[i],seconds:c.seconds,loss:c.loss,violation:c.violation};
}

// V2 Road choices: same selection can change the actual scene, cost and receipt.
// Slot order stays stable as advanced riders unlock extra twists.
const ROAD_PLOT:Record<string,string>={
 elder:'奶奶摆手让你先走~她已经安全走到路边，挥手示意你继续|奶奶居然是竞走冠军~刚确认安全，她迈着飞快的小碎步走到对面|买菜途中遇见粉丝~奶奶认出你刚送的餐，感谢你停车等候|奶奶的菜篮有惊喜~她在安全区发现你没碰到菜，送来模拟感谢|一棵葱掉了~奶奶慢慢捡回葱，等她回到安全区|奶奶忽然忘了买什么~她回头看购物单，骑手继续等|菜篮翻了~奶奶转身时踉跄，骑手紧急停住，菜篮碰了车筐，帮忙清理|好心也有意外~你已减速避让，奶奶向后失衡滑坐路边，车篮与购物袋轻触。协助检查并产生模拟赔付|奶奶比导航还熟~她在对面站稳，顺手指了合规近路|拐杖原来是道具~她在安全区演练广场舞节目，多等一会儿|奶奶突然扔下拐杖~她安全跑回路边捡孙子的玩具，原来步法练得很熟|购物袋碰翻了~避让时奶奶忽然回头踩滑，购物袋掉落，安全处理并产生模拟赔付|奶奶有个急事~她安全走完才发现菜篮里是给孙子的生日礼物，开心道谢|土豆滚成一排~篮子倾斜，土豆滚到车筐旁，停稳并清理',
 box:'只有空气~箱子里是一箱空缓冲袋，箱主说不用收拾太久|快递套娃~大箱里套了五个小箱，最小的只有一颗糖|纸箱模型被救~箱主发现作品没坏，主动感谢|原来是回收纸箱~箱主谢你帮忙移到回收点|纸箱滚成队列~好多小箱滚开，你停好逐个拾回|胶带粘在车筐上~箱主过来揭掉胶带，耽搁片刻|箱中纸杯飞出来~杯子碰到餐袋外层，重新整理|道具纸箱压坏了~箱主检查被压坏的展览道具，模拟赔偿|箱主当场折好箱子~他把箱子折成薄薄一片|盒子里竟有弹簧~箱盖弹开，又要把它盖上|最大的箱子最轻~空箱被风吹跑，箱主抱住它哈哈大笑|快递里是易碎模型~检查后发现模型零件坏了，模拟赔付|箱主送来包装补贴~你帮助整理，箱主主动感谢|纸盒里的饮料洒了~清理纸盒，复查餐品',
 duck:'嘎一声撤诉~它安然无恙，甩甩翅膀回安全区|鸭子后退两步~它自己走回饭盆旁，骑手确认后离开|鸭鸭经理给星~饲主看它平安，笑着感谢你的处理|鸭子走秀~饲主把鸭子领到安全区并送来模拟感谢|鸭子堵路控诉~它嘎嘎叫了半天才被引开|一整排鸭子来了~鸭群在路边集合，等饲主带走|鸭子甩了一身水~水花溅到外袋，骑手整理后继续|鸭子的盆倒了~它撞翻饲料盆，饲主确认动物没受伤并处理模拟补偿|鸭友催它回家~两只鸭互相呼唤，平安离开|鸭子走错院子~饲主找了一会才领回|鸭鸭投诉大会~它对着自己的倒影嘎个不停，终于回窝|饲料袋被碰破~鸭子完好无伤，清理撒落饲料并模拟赔付|饲主感谢耐心~把鸭群带回安全区并主动致谢|鸭掌带来水花~路边水花让包装湿了一点，重新检查',
 guard:'门卫认识订单~核对后秒放行|门卫替你找到楼号~直接指到合法配送区|门卫原来也是顾客~核验后他顺便感谢你等候|岗亭给你点赞~登记无误，居民发来感谢|登记本写满~门卫找下一本才放行|顾客手机没信号~人工确认后通行|保温袋碰到登记架~停稳检查餐品|登记板被碰坏~协商处理模拟财物补偿|顾客下来接了~核对本人免去绕行|物业刚换门号~门卫重新指路|门卫把餐袋当访客~纠正登记，全场笑了|门口物件倒了~现场清理后模拟赔付|门卫指了安全配送道~顾客主动感谢|岗亭水杯倾了~先清理包装再通行',
 reader:'人脸机认出了保温袋~人工确定凭证后立即通行|读码机器忽然醒了~凭证有效，闸杆抬起|门禁给饭袋发欢迎语~居民笑着感谢|人工核验超快~物业奖励你的耐心|机器进入更新模式~稍等人工接手|识别框卡住~重新扫描|扫码牌突然掉下来~餐袋轻晃|读码机旁支架倒了~安全处理模拟赔付|门禁语音终于改口~核验成功|机器识别了自己的二维码~重新调试|AI向袋子鞠躬~原来开错访客模式|设备旁的牌碰坏~模拟处理财物损失|顾客在岗亭~当场确认并感谢|机器打印一长卷~收拾后检查餐袋',
 mic:'岗亭广播突然放行~门卫核验后关掉广播|门卫的麦克风恢复~登记成功|广播夸你守规矩~顾客听见后感谢|对讲机接通顾客~确认后直接送达|话筒没电~门卫换电池|对讲机串台~联系正确楼栋|话筒架晃到车筐~先检查餐袋|话筒架落地~处理模拟财物补偿|备用对讲机响了~人工登记成功|顾客电话在会议中~等消息确认|广播里传来早餐叫号~原来切错频道|岗亭线缆杂物散落~清理并模拟付费|居民帮忙核验~主动致谢|纸登记单被风吹散~收拾并检查餐品',
 pass:'访客码一秒通过~门卫扬起手势放行|顾客已在入口~本人确认接餐|物业做了快捷登记~顾客感谢你配合|通行证夹在备注~核对成功并收到感谢|访客码过期~重新申请正确码|访客机吐空白票~人工登记|票机纸卷碰了餐袋~整理包装|证件架被撞歪~处理模拟财物赔付|门卫找到有效凭证~顺利进入|临时证需要核对~多等片刻|原来通行证是食堂饭票~纠正后大家笑了|临时卡外壳破了~模拟补偿|工作人员熟悉流程~配合后主动感谢|证件单散了一地~整理并检查餐袋',
 shift:'新旧门卫同时放行~核对完成立刻进|换班交接已办完~有效登记直接通过|门卫感谢耐心~居民送来模拟感谢|交接单秒找到~顾客主动感谢|上班门卫找钥匙~稍等片刻|换班登记不一致~人工核对|交接箱歪了~整理餐袋|交接文件盒碰坏~模拟处理赔付|备用门卫到岗~核对后正常进入|交接本落在另一桌~等待登记|两位门卫用同一个名字~原来是同姓，核验后放行|交接物品散落~安全清理模拟扣赔|物业协助核验~居民表示感谢|门卫水壶盖掉了~检查餐袋',
 directory:'新楼栋写在牌上~一眼找到合法入口|物业贴好了地图~核对后立刻走|居民夸你没猜路~主动感谢|顾客本人下楼~确认接餐并感谢|新旧楼号冲突~门卫重新查表|地图朝反了~人工确认正确方向|地图牌突然倒下~停稳检查餐袋|标牌支架碰坏~模拟财物补偿|正确楼号在背面~翻过牌子顺利通过|两栋楼号像双胞胎~重新核实|地图上原来画的是回收站~全场方向感失灵，重新核对|纸地图落进水坑~换新并模拟补偿|物业提供配送路线~顾客感谢你守规矩|地图架晃到外袋~检查后通行'
};
const ROAD_PROFILE:[string,number,number,number][]=[
 ['quick',0,0,0],['quick',1,0,0],['tip',1,0,6],['tip',2,0,4],
 ['delay',3,0,0],['delay',4,0,0],['spill',4,5,0],['claim',6,6,-45],
 ['quick',0,0,0],['delay',3,0,0],['twist',1,0,0],['claim',7,8,-75],
 ['tip',1,0,10],['spill',4,7,0]
];
const ROAD_SAFE=[26,17,7,6,10,8,3,2,16,8,8,1,3,2];
const ROAD_RISK=[1,1,1,1,9,12,19,31,1,10,2,24,1,18];
export type PlotRoadResult=Result&{plotTitle:string;visual:string;cash:number;weight:number;safeChoice:boolean};
export function plotIncidentResults(incident:Incident,index:number,level:number,seed:string):PlotRoadResult[]{
 const choice=incident.choices[index],row=ROAD_PLOT[incident.kind];if(!choice||!row)return [];
 const tier=Math.max(0,Math.min(3,Math.floor(level)||0)),safeChoice=!choice.violation;
 // Avoidance can still end in an unlucky mishap. Reckless intent can produce
 // a ridiculous near-miss, but never faster travel, cash or a reward.
 return row.split('|').slice(0,RESULT_COUNTS[tier]).map((beat,i)=>{
  let [title,text]=beat.split('~');const [visual,seconds0,loss0,amount0]=ROAD_PROFILE[i];
  let seconds=safeChoice?seconds0+(index===1?1:0):5+seconds0,loss=safeChoice?loss0:4+loss0+i%2,amount=amount0;
  if(incident.kind==='elder'){
   if(visual==='claim'){amount=-(safeChoice?(i===7?15:24):(i===7?36:48));title=safeChoice?(i===7?'避让也翻车！':'菜篮飞啦！'):(i===7?'模拟碰擦事故':'急刹没躲过');text=safeChoice?(i===7?'你减速避让时奶奶忽然向后踉跄，菜篮碰到车筐，她滑坐在路边。协助检查、联系处理，产生游戏模拟赔付。':'她忽然转身，购物袋滚到骑行道，停车后发现菜品摔坏，协助处理并模拟赔付。'):(i===7?'危险抢行导致模拟轻微碰擦，车辆紧急停住。协助检查与处理，出现游戏模拟赔付。':'急停时购物袋被碰翻，骑手确认奶奶安全并处理游戏模拟损失。')}
   if(!safeChoice&&['quick','tip','twist'].includes(visual)){if(i===0){title='拐杖都飞了！';text='奶奶吓得把拐杖丢到路边，飞快跑回安全区。原来她是广场舞领队！'}else if(i===10){title='广场舞隐藏高手！';text='奶奶一个夸张的转身动作，退回人行道。安全站稳后才拍拍菜篮。'}else{text='危险抢行被拦停，奶奶安全回到路边。'+text}text+=' 危险行为仍记一次。';amount=0;loss=4+i%2}
   if(!safeChoice&&!['quick','tip','twist','claim'].includes(visual))text='危险抢行被及时拦停。'+text;
  }
  if(!safeChoice&&amount>0)amount=0;
  const spread=hash(seed+'|amount|'+incident.kind+'|'+index+'|'+i)%7;
  const claim=amount<0?(incident.kind==='elder'?Math.abs(amount):safeChoice?(i===7?8:14):(i===7?15:26))+spread*(safeChoice?1:2):0;
  const cash=amount<0?-Math.round(claim*[1,1.1,1.22,1.35][tier]):amount>0?Math.round((amount+spread)*[1,1.35,1.8,2.3][tier]):0;
  return {id:'P-'+incident.kind+'-'+index+'-'+(i+1),plotTitle:title,text,visual:incident.kind==='elder'?(visual==='claim'?'elderClaim':!safeChoice&&['quick','tip','twist'].includes(visual)?'elderRun':visual):visual,cash,seconds,loss,violation:!safeChoice,safeChoice,weight:safeChoice?(index===1&&['spill','claim'].includes(visual)?Math.max(1,Math.floor(ROAD_SAFE[i]/2)):ROAD_SAFE[i]):ROAD_RISK[i]};
 });
}
export function plotIncidentResult(incident:Incident,index:number,level:number,seed:string){
 const pool=plotIncidentResults(incident,index,level,seed);if(!pool.length)return undefined;
 let draw=hash(seed+'|plot|'+incident.kind+'|'+index)%pool.reduce((a,b)=>a+b.weight,0);
 for(const v of pool){if(draw<v.weight)return v;draw-=v.weight}return pool[0];
}

/** Shared canonical dynamic response: a collision interrupts the ride without
 * depicting injury. The renderer and server agree on exact receipt data. */
export function dynamicRoadResult(kind:'football'|'tipsy',blocked:boolean){
    const text=kind==='football'?(blocked?'撞到追球的孩子，停车确认双方平安。':'足球滚过，孩子挥手道谢。稳稳让行！'):(blocked?'醉汉突然踉跄，紧急避让导致餐品晃动':'保持距离，醉汉晃到了安全区。');
    return {id:'street-'+kind+'-0:'+(blocked?'blocked':'safe'),kind,text,seconds:blocked?7:3,loss:blocked?(kind==='football'?14:11):0,violation:blocked};
}
export type TrafficKind='signal'|'zebra'|'turn'|'door';
/** Native road encounters. Conservative safe choices never incur a fine;
 * unsafe actions are intercepted or require a simulated incident response. */
export const trafficIncidents:Record<TrafficKind,Incident>={
 signal:{kind:'signal',title:'红灯亮了',story:'红灯已亮，前方是斑马线。要赶时间，也必须先保证行人和来车安全。',choices:[
  choice('停在线前，等绿灯再走',1,'红灯转绿，整齐排队的车一起出发|路口的灯变绿，刚好听到顾客说不急|你停稳后路口清空，餐袋一点没晃|红灯倒数结束，行人全部走到对面|旁边骑手竖起大拇指，绿灯一亮才出发|停车时保温袋还稳稳坐着|路口确认安全，信号灯亮绿|行人经过，回头笑着点头|等待片刻让出完整通道|前车顺利通过，跟着绿灯安全出发|刚才急着赶路的心情也跟着红灯停下来|灯变绿时导航发来提示安全第一|停车检查发现餐袋拉链没拉好，顺手整理|红灯转绿，终于能继续准时送餐'),
  choice('抢红灯冲过去（危险）',6,'抢行被拦，等待剩余红灯并接受模拟处罚|行人正过街，紧急刹停后重新排队|红灯警示亮起，闯灯记录写进小票|前方车辆开始通行，危险动作被制止|抢行没节省时间，检查餐品后继续|路口安全指引要求停车等候|餐袋急刹晃了，重新固定并接受处理|交管提示红灯必须停，回到安全区|准备穿越时交叉车流出现，赶紧停住|倒计时还没结束，你被引导回到等待线|冲动起步导致餐袋晃动，重新确认通路|路口警示系统提醒不得抢行|斑马线仍有行人，停下并等待|红灯还亮着，抢行意图被及时拦停',8,true)]},
 zebra:{kind:'zebra',title:'斑马线有人过街',story:'前方几位行人正走上斑马线。请在停止线前减速，确保安全通行。',choices:[
  choice('停车等行人全部通过',1,'行人安全走完，挥手向你道谢|小朋友牵着大人的手过街，你稳稳停住|行人提着快递走完，转身点头|大家依次通过，餐袋没有晃|路口变得清爽，安全继续配送|一位爷爷顺手夸奖你的礼让|牵狗的人过完街，狗也回头看了你一眼|路人安全离开斑马线，通路恢复|行人走到安全区后你才出发|购物袋里的橘子没有掉，饭也稳稳的|你让出整个通道，路口再没拥堵|一群人依次通过，没有互相抢行|斑马线上最后一位行人走完|安全通过，顾客也发来不用着急的消息'),
  choice('挤过去抢先通行（危险）',5,'挤行被制止，停车礼让后重新确认通路|行人尚未通过，急刹导致餐品晃动|抢先通行触发警示，等待并接受处理|有人刚走到车前，车辆及时停下|试图穿行导致路线堵住，重新礼让|警示音响起，停车确认行人安全|抢行没能省时，餐品需要复查|行人过街仍有优先通行空间，停止抢行|危险动作被拦下，重新回到等待线|前方行人停了一下，骑手紧急停车|抢行打断过街节奏，停稳并让行|系统提示斑马线不可抢行，计入违规|急于绕行导致餐袋晃，重新整理|所有行人安全通过后才恢复配送',7,true)]},
 turn:{kind:'turn',title:'汽车突然右转',story:'左侧机动车未打转向灯，正在向右侧非机动车道转弯。不要和它争抢通行。',choices:[
  choice('松手刹停，保持距离',1,'汽车先完成右转，通道恢复安全|司机反应过来，挥手致歉|车辆驶过后，你从原车道继续|你提前减速，免去一次紧急刹车|车转完才确认前方畅通|司机终于想起转向灯，骑手已经停稳|车头转向时你留出空间|保温袋稳稳的，等待没有白费|确认车辆驶离后安全继续|转弯车通过，路旁行人也松一口气|你停在冲突点外，等车转完|汽车离开后，非机动车道完整恢复|司机尴尬地致歉，骑手保持距离|礼让转弯车后，正常路线清晰可见'),
  choice('从车头前抢过去（危险）',5,'车辆突然转入，急刹后检查餐袋|车头切入通道，危险穿行被拦停|餐品受震，先停车检查再处理|转弯路径和骑行路线冲突，必须等待|抢行失败，留在安全距离内等候|车辆右转速度超出预期，骑手紧急停住|饭盒晃动，需重新固定|车轮压向冲突点，骑手提前停住|你试图抢行，通路还未完全打开|突然右转造成险情，停车确认双方安全|司机驶过后才有安全间隙，重新等待|抢行导致保温袋抖动，检查包装|两条路线冲突，你必须停下来|右转车切入前方，急刹后处理餐品',10,false)]},
 door:{kind:'door',title:'停靠车辆突然开门',story:'停靠的汽车右侧车门突然打开，侵入非机动车道。这就是常说的“开门杀”风险。',choices:[
  choice('提前减速停稳，等待车门关闭',1,'乘客先关好门，挥手示意抱歉|车门收回，安全距离重新出现|你提前减速，没有擦到车门|司机提醒乘客先观察再开门|乘客确认安全后收好背包，关门离开|停稳后你发现车门后还有购物袋|车门关闭，原来的路线恢复|你留出距离，避免了突然碰撞|司机致歉，确认车门完全关闭|旁边路人提醒乘客观察来车|车门缓慢合上，骑手安全通过|保持距离后，餐盒也稳稳当当|你待在车门范围之外，确认安全|乘客收起打开的车门，通道恢复'),
  choice('贴着车门冲过去（危险）',6,'急刹造成餐袋晃动，停车复查|车门突然伸入，危险穿行被制止|你紧急避让，先停稳确认双方安全|车门尚未关好，抢行反而耽搁|餐盒外袋擦到车筐，重新整理|车门打开得比预想更远，及时停住|避让时保温袋晃动，需要检查|通路还被车门阻挡，重新停车等待|贴近车门险些发生碰撞，停止穿行|车门范围超出估计，骑手紧急停下|停车确认安全后才可继续|乘客关门前，骑手重新保持距离|危险动作被及时制止，餐袋受震|车门侵入车道，急刹并检查餐品',12,false)]}
};
export function trafficRoadResult(kind:TrafficKind,index:number,level:number,key:string){
 const incident=trafficIncidents[kind],base=incidentResult(incident,index,level,key);if(!base)return undefined;
 const variant=Number(base.id.split('-').at(-1));
 if(kind==='turn'){
  // Only specific actual abrupt-cutoff outcomes involve damage and the
  // driver voluntarily compensating the rider. Clean avoidance never pays.
  const compensates=index===0?[5,10,13].includes(variant):[9,13].includes(variant);
  if(compensates){const cash=8+hash(key+'|cutoff-compensation')%9;
   const text=index===0?'未打灯的车突然别过来，你急刹后汤袋漏了一点。司机认错，把“汤的精神损失费”也算进模拟赔付 '+cash+'。':'司机突然右转造成险情，停稳核对后对方承担餐损并模拟赔付 '+cash+'。';
   return {...base,id:'traffic-'+kind+'-0:'+base.id,kind,plotTitle:'司机自带赔礼小票',text,seconds:index===0?3:6,loss:index===0?4:10,cash,safeChoice:index===0,violation:false};
  }
 }
 return {...base,id:'traffic-'+kind+'-0:'+base.id,kind,plotTitle:index===0?'安全通过':kind==='signal'?'闯灯模拟处理':kind==='zebra'?'斑马线抢行':'紧急避险',cash:index===0?0:kind==='signal'?-12:kind==='zebra'?-8:0,safeChoice:index===0};
}
export const driverCutoffIncident:Incident={kind:'driver',title:'后车快成了风',story:'后方快车没保持安全距离，与你发生实际接触。先停车确认双方安全，再处理餐损。',choices:[
 choice('停稳检查，请对方妥善处理',2,'司机慌得把导航音量关成静音，先确认双方安全|司机说自己被午饭香味追着跑，承认没留够距离|司机确认餐袋没有漏，诚恳道歉并让出车道|司机拿出一张纸巾当临时旗帜，记录餐损后处理|司机承认后方太快，把汤的损失也计入模拟赔偿|司机刚说车熟路，路已经提醒他要保持距离|你们检查包装，司机把车停在安全位置|司机发现不是赶飞机，关掉催促导航后道歉|餐袋里的汤晃了一圈，司机确认后主动模拟赔付|司机把保温袋比作乘客，承认要留足安全空间|司机检查餐损后表示愿意承担模拟赔付|司机发现自己赶的不是订单，先互相确认安全|司机说下次要像送蛋糕一样开车，认真记录餐损|拿出纸巾清理餐袋，司机主动负责模拟赔付'),
 choice('停稳，联系交管协助处理',3,'双方停在安全区，交管确认情况并记录|司机终于不催了，配合记录车辆情况|交管提示后车保持安全距离，处理后继续|司机礼貌致歉，双方确认没有受伤|交管核对餐损，司机承担模拟赔偿|配送员和司机都把车留在安全区，等待处理|司机将导航改为安全模式，交管确认后放行|双方配合完成现场信息核对|记录餐品受损后，对方接受模拟赔付|先确认人员平安，再登记餐品情况|交管提醒快车不可以催着前车冲|司机配合交管处理，确认并模拟赔偿|确认安全后，车流恢复正常秩序|双方完成记录，礼貌地从安全车道分别出发')
]};
export function driverCutoffResult(index:number,level:number,key:string){
 const base=incidentResult(driverCutoffIncident,index,level,key);if(!base)return undefined;
 const variant=Number(base.id.split('-').at(-1)),paid=index===0?[5,9,11,14].includes(variant):[5,9,12].includes(variant),cash=paid?8+hash(key+'|driver-payment')%9:0;
 return {...base,id:'driver-cutoff-0:'+base.id,kind:'driver' as const,plotTitle:paid?'司机承担餐损':'先确认双方平安',text:base.text+(paid?' · 对方模拟赔付 '+cash:'。'),cash,violation:false,safeChoice:true};
}
/** Police intervention is never a rewarded outcome and is canonicalized on
 * the server, like the existing dynamically triggered road incidents. */
export function policeRoadResult(){
 return {id:'motor-police-0:checked',kind:'police' as const,plotTitle:'交警请你靠边',text:'违规占用机动车道或逆行，被交警现场教育。请在允许的路段向右回到非机动车道。',seconds:6,loss:0,violation:true,cash:-12,safeChoice:false};
}
/** Verify the chosen branch's deterministic ID; never trust client-supplied
 * narrative, penalty amounts or correctness. Movement itself remains client simulated. */
export function validateRoadEvents(raw:unknown,level:number,key:string,plotSeed=''){
    if(raw===undefined||raw===null)return [];
    if(!Array.isArray(raw)||raw.length>12)throw Error('invalid road outcomes');
    const results:any[]=[],seen=new Set<string>();
    for(const rec of raw){
        const id=rec?.id;if(typeof id!=='string'||seen.has(id))continue;
        const traffic=/^traffic-(signal|zebra|turn|door)-0:[a-z]+-(\d+)-(\d+)$/.exec(id);
        if(traffic){const kind=traffic[1] as TrafficKind,slot='traffic-'+kind+'-0';
         const routeIndex=/\|[A-Z0-9]+\|(\d+)$/.exec(key);if(routeIndex&&(['signal','zebra','turn','door'][Number(routeIndex[1])%4]!==kind))throw Error('wrong traffic route');
         if(seen.has(slot))throw Error('duplicate traffic incident');
         const v=trafficRoadResult(kind,Number(traffic[2]),level,key+(plotSeed?'|'+plotSeed:'')+'|'+slot);
         if(!v||v.id!==id)throw Error('invalid traffic branch');
         seen.add(slot);seen.add(id);results.push(v);continue}
        const driver=/^driver-cutoff-0:driver-(\d+)-(\d+)$/.exec(id);
        if(driver){if(seen.has('driver-cutoff-0'))throw Error('duplicate driver incident');
         const v=driverCutoffResult(Number(driver[1]),level,key+(plotSeed?'|'+plotSeed:'')+'|driver-cutoff-0');
         if(!v||v.id!==id)throw Error('invalid driver branch');seen.add('driver-cutoff-0');seen.add(id);results.push(v);continue}
        if(id==='motor-police-0:checked'){seen.add(id);results.push(policeRoadResult());continue}
        const dyn=/^street-(football|tipsy)-0:(safe|blocked)$/.exec(id);
        if(dyn){const r=dynamicRoadResult(dyn[1] as 'football'|'tipsy',dyn[2]==='blocked');if(seen.has('street'))throw Error('duplicate street outcome');seen.add('street');seen.add(id);results.push(r);continue}
        const m=/^(gate-[01]|street-elder-0|collision-(?:box|duck)-0):(P-)?([a-z]+)-(\d+)-(\d+)$/.exec(id);
        if(!m)throw Error('invalid road outcome');
        const isGate=m[1].startsWith('gate-'),isCollision=m[1].startsWith('collision-'),incident=isGate?gateIncidents.find(e=>e.kind===m[3]):isCollision?collisionIncidents.find(e=>m[1]==='collision-'+e.kind+'-0'):elderIncident;
        if(!incident||incident.kind!==m[3])throw Error('invalid road incident');
        const outcome=(m[2]?plotIncidentResult:incidentResult)(incident,Number(m[4]),level,key+(m[2]&&plotSeed?'|'+plotSeed:'')+'|'+m[1]);
        if(!outcome||m[1]+':'+outcome.id!==id)throw Error('invalid road branch');
        const slot=isGate||isCollision?m[1]:'street';
        if(seen.has(slot))throw Error('duplicate road incident');seen.add(slot);seen.add(id);
        results.push({...outcome,id,kind:isGate?'gate':isCollision?incident.kind:'elder'});
    }
    return results;
}
