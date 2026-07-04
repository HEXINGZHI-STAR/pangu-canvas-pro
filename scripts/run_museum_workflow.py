# -*- coding: utf-8 -*-
"""
模拟盘古工作流引擎的拓扑排序和prompt构建，
用于基于 museumNightProject 节点数据生成小说。
"""
import json
import sys
import os
from pathlib import Path

# 节点类型配置（与 nodeTypes.js 一致）
NODE_TYPES = {
    'character': {'label': '角色', 'executable': True},
    'scene': {'label': '场景', 'executable': True},
    'plot': {'label': '剧情', 'executable': True},
    'chapter': {'label': '章节', 'executable': True},
    'item': {'label': '道具', 'executable': True},
    'faction': {'label': '势力', 'executable': False},
    'input': {'label': '输入', 'executable': False},
    'paragraph': {'label': '段落', 'executable': True},
    'aiAgent': {'label': 'AI Agent', 'executable': True},
    'aiText': {'label': 'AI文本', 'executable': True},
    'aiImage': {'label': 'AI绘图', 'executable': True},
}

# 从 JS 文件中提取的节点和边数据（手动整理）
NODES = [
    # 概念输入（不可执行）
    {'id': 'node_concept', 'data': {'type': 'input', 'title': '子夜博物馆', 'description': '【都市奇幻/冒险/轻喜剧/悬疑/热血】参考：博物馆奇妙夜×古墓丽影×镇魂×深夜书店\n核心设定：每到午夜12点，汉城市博物馆的三万件展品全部复活！兵马俑打架、古画里的人跑出来串门、恐龙化石在走廊里狂奔、李白抱着酒坛在展厅里吟诗、钟馗举着宝剑追着"鬼"跑、就连孙悟空都从《西游记》插画里蹦出来要大闹博物馆。\n但最近复活现象越来越失控——地下二层封印了三千年的商代血鼎正在渗出黑血，七天后的月食之夜，封印彻底破碎，被封印的上古凶灵将带着万千邪物冲出地面，吞噬整座城市。主角林夜是新来的夜班保安，他必须在七天内集齐三块青铜碎片重新封印血鼎。而他左臂的神秘胎记，注定了他是唯一能完成这件事的人。\n第一晚差点被斩首，第二晚木乃伊围城，第三晚翼龙飞上天，第四晚钟馗捉鬼把博物馆拆了，第五晚孙悟空大闹天宫……每一夜都是生死倒计时，每一晚都有新的"惊喜"！', 'tags': ['都市奇幻', '冒险', '悬疑', '生死倒计时', '文物拟人', '热血', '轻喜剧']}},

    # 势力（不可执行）
    {'id': 'node_faction1', 'data': {'type': 'faction', 'title': '守夜人', 'description': '林夜为首的守护阵营：秦甲、秋香、湛卢、飞天、李太白、钟馗（打架时）、霸王龙、司母戊鼎、瓷枕大夫、孙悟空（看心情），以及老馆长和苏小玉。目标是守护博物馆、封印血鼎。', 'tags': ['主角阵营', '正义', '伙伴', '全员集结']}},
    {'id': 'node_faction2', 'data': {'type': 'faction', 'title': '血鼎邪灵', 'description': '以血鼎为首的邪灵阵营：被蛊惑的邪化文物、木乃伊军团（后叛变）、邪化武将、上古凶灵。目标是冲破封印、吞噬城市。', 'tags': ['反派阵营', '邪恶', '邪灵', '灭世']}},
    {'id': 'node_faction3', 'data': {'type': 'faction', 'title': '中立·看热闹', 'description': '不站队的吃瓜群众：各种小型文物、诗人画家、唐三彩马（只负责跑）、金缕玉衣（太重动不了）。他们不帮忙也不添乱，就是嗑瓜子看热闹。', 'tags': ['中立', '吃瓜群众', '围观']}},
    {'id': 'node_faction4', 'data': {'type': 'faction', 'title': '守夜人历代', 'description': '三千年来守护封印的祭司家族（林夜一族），以及历代博物馆守夜人（老馆长为代表）。五十年前那支考古队也是守夜人，他们的血和生命延续了五十年的封印。', 'tags': ['传承', '历代守护者', '三千年前', '五十年前']}},

    # 角色
    {'id': 'node_protag', 'data': {'type': 'character', 'title': '林夜', 'gender': '男', 'role': '主角 / 夜班保安 / 商代祭司后裔', 'description': '24岁，历史系毕业的废柴青年，找不到工作当了博物馆夜班保安。嘴贱怕死但关键时刻异常靠谱，能背出所有文物的年代和来历，是唯一能在文物暴走时还能和他们谈判（挨揍）的人。左臂有一个和商代血鼎纹路一模一样的神秘胎记——他是三千年前封印血鼎的商代祭司后裔，这也是为什么血鼎的邪气无法侵蚀他。', 'tags': ['主角', '嘴贱', '历史学霸', '隐藏血脉', '废柴逆袭']}},
    {'id': 'node_qinjiang', 'data': {'type': 'character', 'title': '秦甲', 'gender': '男', 'role': '兵马俑百夫长 / 战力担当', 'description': '复活的兵马俑百夫长，杀人如麻的战场老将，一见面就要把林夜当细作斩了，后来成了林夜最忠诚的兄弟。武器是一把30斤重的青铜戈，打架时喜欢喊"风！大风！"。缺点是超级路痴，经常在通风管道里迷路，有一次在管道里转了三个晚上才出来。最后决战为救林夜被邪气侵蚀，最后一刻恢复神智刺穿了血鼎。', 'tags': ['战力担当', '路痴', '古板', '忠诚', '催泪']}},
    {'id': 'node_qiuxiang', 'data': {'type': 'character', 'title': '秋香', 'gender': '女', 'role': '古画美人 / 情报头子', 'description': '唐伯虎《三笑姻缘图》里走出来的美人，表面是吐槽役，实际上是博物馆所有古画的情报头子——所有画里的人都是她的眼线，博物馆里没有她不知道的秘密。会轻功，能从一幅画跳到另一幅画里传送，打架时用发簪当暗器。对林夜有好感但嘴上不说，决战时为保护林夜被困在烧毁的画里。', 'tags': ['情报担当', '轻功', '毒舌', '眼线遍布', '暗恋']}},
    {'id': 'node_jianling', 'data': {'type': 'character', 'title': '湛卢', 'gender': '男', 'role': '春秋名剑剑魂 / 战力天花板', 'description': '春秋名剑湛卢的剑魂，平时是一把安静的古剑，出鞘后变成穿黑衣的冷峻少年。话少但一剑能劈碎防弹玻璃，是博物馆里的武力天花板。唯一的弱点是怕生锈，每天晚上都要林夜给他擦剑，擦不干净就闹脾气。和方天画戟是宿敌，决战时为挡致命一击剑身碎裂，后被瓷枕大夫修好。', 'tags': ['战力天花板', '高冷', '怕生锈', '一剑破万法', '傲娇']}},
    {'id': 'node_libai', 'data': {'type': 'character', 'title': '李太白', 'gender': '男', 'role': '诗仙 / 酒鬼 / 范围攻击法师', 'description': '宋代《李白行吟图》里蹦出来的诗仙，复活后第一件事就是找酒喝。喝醉了就吟诗，诗能影响现实——吟山水诗能激活画中景物（"飞流直下三千尺"激活《庐山瀑布图》真的流出瀑布），吟剑诗能化出剑气（"十步杀一人"剑气纵横），吟豪放诗能唤来罡风。酒品极差，喝多了就抱着秦甲哭，还管霸王龙叫"吾之坐骑也"。', 'tags': ['诗仙', '酒鬼', '范围攻击', '搞笑担当', '酒品差']}},
    {'id': 'node_zhongkui', 'data': {'type': 'character', 'title': '钟馗', 'gender': '男', 'role': '捉鬼天师 / 暴走狂战士', 'description': '《钟馗捉鬼图》里跑出来的捉鬼天师，嫉恶如仇到了偏执的程度——所有会动的东西在他眼里都是"鬼"，包括秦甲、湛卢甚至林夜。手持斩鬼剑，见谁打谁，是博物馆里最危险的不稳定因素。但血鼎破封、邪灵真正出现时，他是第一个冲上去的人："等了一千年，终于有真鬼了！"', 'tags': ['捉鬼天师', '狂战士', '敌我不分', '正义偏执', '真鬼克星']}},
    {'id': 'node_wukong', 'data': {'type': 'character', 'title': '孙悟空', 'gender': '男', 'role': '齐天大圣 / 海外来的搅局者', 'description': '不是真的孙悟空，而是清代《西游记》彩绘插图里蹦出来的石猴，只有原版大圣三成法力，但已经足够横扫博物馆了。刚来就大闹博物馆要"大闹天宫"，把秦甲、湛卢、拉美西斯全打了一遍，最后被林夜用《西游记》原著骗了——"大圣你看，如来佛祖在五楼等你呢！"后来在决战中帮了大忙。', 'tags': ['齐天大圣', '搅局者', '战力超群', '好骗', '亦正亦邪']}},
    {'id': 'node_feitian', 'data': {'type': 'character', 'title': '飞天', 'gender': '女', 'role': '敦煌飞天 / 治疗辅助', 'description': '敦煌壁画里飞出来的飞天仙女，温柔善良，会飞，能用飘带治疗受伤的文物。是博物馆里唯一能劝住钟馗和孙悟空的人。平时在敦煌厅跳舞，她跳舞的时候连秦甲都会停下练剑偷偷看。决战时用飘带缠住了血鼎召唤的邪物军团，给林夜争取了封印时间。', 'tags': ['飞天', '治疗', '温柔', '万人迷', '空中支援']}},
    {'id': 'node_mummy', 'data': {'type': 'character', 'title': '拉美西斯', 'gender': '男', 'role': '埃及法老王 / 傲娇反派', 'description': '埃及展区的木乃伊法老王，复活后坚信自己还是埃及统治者，要把其他文物收编为臣民。会召唤蝗虫和圣甲虫，生气时下诅咒但每次都反噬自己（变青蛙头、长蝗虫翅膀）。和秦甲是死对头，一见面就打。被血鼎蛊惑叛变，但决战时刻反水："本王乃埃及法老，岂会屈身于华夏邪物！"用自己三千年修为封印了血鼎的大部分法力。', 'tags': ['法老王', '傲娇', '诅咒反噬', '后期反水', '秦甲死对头']}},
    {'id': 'node_dino', 'data': {'type': 'character', 'title': '霸王龙', 'gender': '？', 'role': '恐龙化石 / 坐骑 / 拆迁办主任', 'description': '恐龙厅的霸王龙骨架，复活后变成十几米高的巨兽，一开始追着林夜跑了三层楼，后来发现林夜给它爆米花吃就赖上他了。智商相当于三岁小孩，喜欢吃爆米花（虽然没有胃），开心了甩尾巴一尾巴抽碎一面墙。林夜骑着它冲出博物馆追翼龙，成了当晚街上最靓的仔。', 'tags': ['巨兽', '萌物', '拆迁队', '坐骑', '三岁智商']}},
    {'id': 'node_cizhen', 'data': {'type': 'character', 'title': '瓷枕大夫', 'gender': '男', 'role': '宋代瓷枕 / 文物医生', 'description': '地下修复室里宋代瓷枕化成的老大夫，医术高明但脾气古怪，说话文白夹杂，治文物要收"诊金"——必须给他讲一个现代世界的故事。能修好任何破损的文物，包括碎成几十片的湛卢。但他治不了邪气侵蚀，说那是"心病，需心药医"。是知道五十年前往事的老人之一。', 'tags': ['医生', '脾气古怪', '宋代瓷枕', '故事收集者', '知情人']}},
    {'id': 'node_siding', 'data': {'type': 'character', 'title': '司母戊鼎', 'gender': '男', 'role': '商代大方鼎 / 话痨老大哥', 'description': '青铜器展厅里最大的方鼎，三千多岁的老大哥，话特别多，见谁都要拉着讲商代的故事。知道血鼎的来历——三千年前它亲眼看着血鼎被祭司（林夜的祖先）封印。虽然不能动（太重了搬不动），但它的鼎身能发出震天声波震退邪物，决战时发出的鼎鸣声震碎了一半邪灵。', 'tags': ['老大哥', '话痨', '商代活化石', '声波攻击', '血鼎克星']}},
    {'id': 'node_xiaoyu', 'data': {'type': 'character', 'title': '苏小玉', 'gender': '女', 'role': '白天讲解员 / 考古队队长之女', 'description': '博物馆的白天讲解员，温柔甜美，看起来是普通女生，实际上是五十年前失踪考古队队长的女儿。她从小就知道文物会复活的秘密，一直在博物馆等待能重新封印血鼎的人。林夜出现后她一开始接近他是有目的的，但后来真的爱上了他。决战时用父亲留下的洛阳铲帮了林夜。', 'tags': ['女主角', '神秘', '考古队后裔', '知晓秘密']}},
    {'id': 'node_guanzhang', 'data': {'type': 'character', 'title': '馆长', 'gender': '男', 'role': '博物馆馆长 / 守夜人后裔', 'description': '60多岁的老头，平时笑眯眯的像个普通老人，实际上是历代守夜人的后裔，守护博物馆已经四十年了。他一直在等待祭司后裔出现——也就是林夜。五十年前他是考古队里最年轻的队员，是唯一逃出来的人，这四十年来一直活在愧疚中。油尽灯枯前把能暂停时间3秒的怀表交给林夜。', 'tags': ['馆长', '守夜人后裔', '五十年幸存者', '愧疚', '隐藏高手']}},
    {'id': 'node_villain', 'data': {'type': 'character', 'title': '血鼎邪灵', 'gender': '男', 'role': '最终BOSS / 商代邪鼎', 'description': '地下二层封印了三千年的商代青铜鼎，吸收了三千年人祭血气凝聚成邪灵。能蛊惑人心、放大负面情绪、污染文物。三千年前被商代祭司（林夜的祖先）用血封印，七天后的月食之夜是它力量最强的时候。它没有固定实体，靠吞噬邪念壮大，最终要冲出地面吞噬整座城市。', 'tags': ['最终BOSS', '邪灵', '蛊惑人心', '无实体', '灭世危机']}},

    # 道具
    {'id': 'node_item1', 'data': {'type': 'item', 'title': '三块青铜碎片', 'description': '封印血鼎的关键。三千年前祭司封印血鼎时鼎身碎成三块，被藏在博物馆三个角落：一块被霸王龙当牙签叼着，一块在古画《清明上河图》里，一块在拉美西斯绷带里当护身符。集齐三块加上祭司后裔的血，就能重新封印血鼎。', 'tags': ['关键道具', '任务目标', '封印钥匙']}},
    {'id': 'node_item2', 'data': {'type': 'item', 'title': '馆长的怀表', 'description': '守夜人历代相传的怀表，能暂停时间3秒，一生只能用一次。老馆长在决战前把它交给林夜。这3秒在最终决战中救了林夜一命——就在血鼎的攻击要击中林夜时，他按下了怀表。', 'tags': ['传家宝', '时间停止', '一次性道具', '救命神器']}},
    {'id': 'node_item3', 'data': {'type': 'item', 'title': '洛阳铲', 'description': '苏小玉父亲（五十年前考古队队长）留下的洛阳铲，五十年前他用这把铲子和血鼎战斗过，铲身上还沾着黑色的鼎血。苏小玉一直带在身边，决战时用它刺向血鼎。', 'tags': ['考古遗物', '苏小玉武器', '五十年前的见证']}},
    {'id': 'node_item4', 'data': {'type': 'item', 'title': '秦甲的青铜戈', 'description': '秦甲用了两千年的青铜戈，三十斤重，砍过无数敌人，最后被秦甲交到林夜手里。决战时被邪化的秦甲就是用这把戈刺穿了血鼎。战后这把戈被放回秦甲的兵马俑身边，但秦甲的手一直紧紧握着戈。', 'tags': ['武器', '秦甲遗物', '催泪']}},

    # 场景
    {'id': 'node_museum', 'data': {'type': 'scene', 'title': '汉城市博物馆', 'sceneType': '地上三层+地下三层', 'atmosphere': '白天庄严，夜晚杀机四伏', 'description': '成立于1958年的省级博物馆，馆藏文物三万余件。地上三层是公共展区，地下一层是仓库和修复室，地下二层是禁地，地下三层连馆长都不知道有什么。五十年前第一批考古队进入地下二层后无人生还，从此地下二层被水泥封死。', 'tags': ['主场景', '博物馆', '禁地', '五十年悬案']}},
    {'id': 'node_hall1', 'data': {'type': 'scene', 'title': '青铜器展厅', 'sceneType': '一层展厅', 'atmosphere': '肃杀剑气', 'description': '商周青铜重器云集，鼎爵剑戈应有尽有。午夜是武将演武场，几百个兵马俑和青铜兵器每晚在这里切磋，喊杀声震三层。湛卢展柜在C位，司母戊鼎占了半面墙，方天画戟被锁在特制展柜里（防止它和湛卢打架）。', 'tags': ['演武场', '剑气', '秦甲驻地', '湛卢展柜', '司母戊鼎']}},
    {'id': 'node_hall2', 'data': {'type': 'scene', 'title': '书画展厅', 'sceneType': '二层展厅', 'atmosphere': '风雅暗藏杀机', 'description': '历代名家字画悬挂四壁，画中人能走出来串门，但钟馗、张飞这类角色出来也能打人。秋香是大姐头，所有画中人都听她指挥。紧急时能把人拉进画里躲避追杀，但如果画被烧毁里面的人就永远出不来了。', 'tags': ['情报站', '传送门', '秋香地盘', '画中世界', '李太白/钟馗驻地']}},
    {'id': 'node_hall3', 'data': {'type': 'scene', 'title': '恐龙化石厅', 'sceneType': '一层大厅', 'atmosphere': '史前蛮荒', 'description': '霸王龙骨架立在大厅中央，周围是三角龙、翼龙、猛犸象化石。复活后是最危险的展区——几吨重的恐龙打起来整栋楼都在晃，天花板的翼龙会俯冲抓人。霸王龙的窝就在这里，它把林夜给的爆米花藏在化石肚子下面。', 'tags': ['巨兽战场', '恐龙乐园', '拆迁现场', '霸王龙窝', '翼龙栖息地']}},
    {'id': 'node_hall4', 'data': {'type': 'scene', 'title': '埃及展区', 'sceneType': '一层特展厅', 'atmosphere': '诡异诅咒弥漫', 'description': '半年新来的埃及特展，木乃伊、黄金面具、圣甲虫饰品一应俱全。拉美西斯复活后把这里变成皇宫，走廊飘沙子，墙上冒象形文字，走错路就被圣甲虫追。他的金棺在展厅最深处，被他改造成了法老宝座。', 'tags': ['埃及风', '诅咒', '拉美西斯皇宫', '圣甲虫走廊']}},
    {'id': 'node_hall5', 'data': {'type': 'scene', 'title': '敦煌特展厅', 'sceneType': '二层特展厅', 'atmosphere': '仙气飘飘', 'description': '刚来一个月的敦煌壁画特展，飞天就是从这里飞出来的。展厅里飘着仙乐，墙上的莲花会发光，是博物馆里最和平的地方——直到钟馗追鬼追到这里，被飞天的飘带捆了三天才放下来。', 'tags': ['敦煌', '飞天', '仙气', '治疗圣地', '唯一安全区']}},
    {'id': 'node_hall6', 'data': {'type': 'scene', 'title': '地下二层·封印之地', 'sceneType': '地下禁地', 'atmosphere': '阴森血气弥漫', 'description': '五十年前被水泥封死的禁地，电梯不到，楼梯被封，只能从通风管道爬进去。血鼎就放在中央，四周刻满符文，地上还有五十年前考古队员的血迹和遗物。越靠近血鼎邪气越重，普通文物靠近就会失控暴走。', 'tags': ['最终战场', '禁地', '封印', '五十年悬案现场', '血鼎囚笼']}},
    {'id': 'node_hall7', 'data': {'type': 'scene', 'title': '文物修复室', 'sceneType': '地下一层', 'atmosphere': '像医院又像停尸房', 'description': '修复文物的地方，半修复的文物堆得到处都是。复活后这里是文物医院——断胳膊的兵马俑接胳膊，裂缝的瓷器补瓷，画坏的古画重新装裱。瓷枕大夫在这里坐诊，治伤要讲现代故事当诊金。', 'tags': ['医院', '修复', '瓷枕大夫坐诊', '临时避难所']}},
    {'id': 'node_hall8', 'data': {'type': 'scene', 'title': '保安监控室', 'sceneType': '一层角落', 'atmosphere': '林夜的大本营', 'description': '林夜上班的地方，几十块监控屏幕能看到博物馆每个角落（但监控永远拍不到复活的文物，屏幕上总是雪花）。有一张破沙发、一个微波炉、一柜子泡面。林夜在这里囤了大量零食和爆米花（喂霸王龙的）。', 'tags': ['主角大本营', '监控室', '泡面仓库', '爆米花囤积点']}},
    {'id': 'node_hall9', 'data': {'type': 'scene', 'title': '博物馆天台', 'sceneType': '室外楼顶', 'atmosphere': '开阔但危险', 'description': '博物馆楼顶天台，能俯瞰整座城市。翼龙飞走那天就是从这里冲出去的。月食之夜，林夜站在这里能看到血红色的月亮一点点被吞噬。最终决战的战场之一，霸王龙和邪化巨兽在这里打成一团，把天台踩出了好几个洞。', 'tags': ['天台', '翼龙起飞点', '月食观测点', '决战战场']}},
    {'id': 'node_hall10', 'data': {'type': 'scene', 'title': '纪念品商店', 'sceneType': '一层大厅旁', 'atmosphere': '零食天堂', 'description': '博物馆出口的纪念品商店，卖文创产品、仿古纪念品，还有一个零食柜。李太白每天晚上都来偷酒（花雕酒、仿古酒壶），拉美西斯来偷金色包装的巧克力（当成黄金），霸王龙来偷爆米花。林夜的工资一半都花在赔偿商店损失上。', 'tags': ['零食店', '小偷聚集地', '林夜的噩梦', '工资销毁机']}},
    {'id': 'node_hall11', 'data': {'type': 'scene', 'title': '馆长办公室', 'sceneType': '三层顶层', 'atmosphere': '神秘', 'description': '馆长在三楼的办公室，古色古香，墙上挂着各种老照片，包括五十年前那支考古队的合影。抽屉里锁着守夜人历代传下来的笔记、以及那块能暂停时间3秒的怀表。馆长平时不让任何人进来，油尽灯枯前才把林夜叫进来交托一切。', 'tags': ['馆长办公室', '秘密基地', '五十年照片', '怀表存放处']}},
    {'id': 'node_hall12', 'data': {'type': 'scene', 'title': '通风管道网络', 'sceneType': '全馆遍布', 'atmosphere': '迷宫', 'description': '遍布整个博物馆的通风管道，是秋香和飞天的快速通道，也是秦甲的噩梦——他每次走管道都迷路。管道里还住着一些小型文物（小陶俑、铜钱、玉片），形成了一个小小的"管道社会"。', 'tags': ['迷宫', '快速通道', '秦甲噩梦', '管道社会', '碎片线索']}},

    # 剧情
    {'id': 'node_plot1', 'data': {'type': 'plot', 'title': '第一夜·斩首惊魂', 'description': '林夜第一天上夜班，12点整所有展品复活。刚打卡就被秦甲用戈架脖子，被秋香吐槽，被霸王龙追三层楼，最后靠背出秦甲战功履历保命。秦甲放话："明日此时若你还在，吾必斩汝！"林夜以为是梦，直到看到监控屏幕上复活的兵马俑在练拳。', 'tags': ['开篇', '生死一线', '初遇', '下马威']}},
    {'id': 'node_plot2', 'data': {'type': 'plot', 'title': '单元剧·文物大乱斗', 'description': '前几天每晚都有文物闹事：方天画戟越狱和湛卢单挑劈了兵器厅；钟馗跑出来捉鬼把所有文物打了一遍；李太白醉酒吟诗激活《庐山瀑布图》把三楼淹了；拉美西斯召唤蝗虫灾；孙悟空蹦出来大闹博物馆。林夜每天晚上都在鸡飞狗跳中度过。', 'tags': ['单元剧', '搞笑', '鸡飞狗跳', '每日副本']}},
    {'id': 'node_plot3', 'data': {'type': 'plot', 'title': '翼龙飞天·城市追逐', 'description': '翼龙被邪气惊扰撞破天窗飞了出去，在城市上空盘旋，天亮前必须找回来！林夜骑着霸王龙冲出博物馆，在汉城街道上展开史诗级追逐战。从商业街追到汉江大桥，飞天在天上拽翼龙，李白在楼顶召唤罡风，最后合力把翼龙引了回来。', 'tags': ['高燃', '追逐战', '骑恐龙逛街', '城市冒险']}},
    {'id': 'node_plot4', 'data': {'type': 'plot', 'title': '白日惊魂·兵马俑动了', 'description': '第三天下午，一个兵马俑在游客面前突然动了！举起戈就要砍人！林夜正好在博物馆补觉，冲上去把兵马俑扑倒，才没酿成惨案。但这意味着邪气已经开始在白天扩散了。苏小玉找到林夜，告诉他血鼎、7天倒计时、他的胎记——主线正式开启。', 'tags': ['转折', '白日惊魂', '真相揭露', '主线开启']}},
    {'id': 'node_plot5', 'data': {'type': 'plot', 'title': '馆长的秘密·守夜人传承', 'description': '馆长终于把林夜叫到办公室，给他看了五十年前考古队的照片，讲述了那支队伍无一生还的真相——他们是上一代守夜人，试图加固封印但失败了。馆长交给林夜一块能暂停时间3秒的怀表，告诉他三千年前祭司封印血鼎的故事，以及林夜就是祭司后裔的事实。说完馆长油尽灯枯。', 'tags': ['回忆杀', '传承', '身世揭秘', '五十年前真相']}},
    {'id': 'node_plot6', 'data': {'type': 'plot', 'title': '碎片收集·背叛与牺牲', 'description': '要封印血鼎必须找齐三块青铜碎片。第一块在霸王龙那里（当牙签叼着），林夜和秦甲联手打败邪化战国将军拿到；第二块在《清明上河图》画里，秋香进画寻找却被黑火困在画中；第三块在拉美西斯绷带里，但他已被血鼎蛊惑。秦甲为保护林夜挡下致命一击，被邪气侵蚀。', 'tags': ['收集', '虐心', '叛变', '战友倒下']}},
    {'id': 'node_plot7', 'data': {'type': 'plot', 'title': '决战·月食子夜', 'description': '第七天月食之夜，血鼎冲破封印，整座博物馆变成人间地狱。被蛊惑的文物军团杀来，林夜身边只剩飞天、李太白、刚修好的湛卢、苏小玉。关键时刻钟馗杀到："等了一千年，终于有真鬼了！"司母戊鼎鼎鸣震退邪灵，孙悟空踩着筋斗云回来，拉美西斯反水封印血鼎法力，被邪化的秦甲最后一刻恢复神智刺穿鼎身，林夜用三块碎片和自己的血完成封印。', 'tags': ['决战', '热血', '全员集结', '牺牲', '封印']}},

    # 章节
    {'id': 'node_chapter1', 'data': {'type': 'chapter', 'title': '第一章 午夜12点的斩首令', 'description': '林夜入职博物馆夜班保安，刚打完卡就遇到所有展品复活。被秦甲用青铜戈架在脖子上差点斩首，靠背出秦甲的战功履历暂时保命，但秦甲说"明日此时若你还在，吾必斩汝"。林夜以为是梦，直到被霸王龙追了三层楼，又看到书画展厅里李白对他举酒坛笑。', 'tags': ['开篇', '生死一线', '爆笑', '钩子']}},
    {'id': 'node_chapter2', 'data': {'type': 'chapter', 'title': '第二章 方天画戟战湛卢', 'description': '方天画戟从展柜飞出来，要和"天下第一剑"湛卢单挑。整个兵器厅被劈得稀烂，几百个兵马俑被迫站队打群架。林夜靠历史知识劝架，湛卢认林夜为主。结尾听到三楼传来李白吟诗声和瀑布声。', 'tags': ['单元剧', '搞笑', '兵器打架', '名场面']}},
    {'id': 'node_chapter3', 'data': {'type': 'chapter', 'title': '第三章 诗仙醉酒淹三楼', 'description': '李太白偷喝纪念品商店的花雕酒喝醉了，对着《庐山瀑布图》吟"飞流直下三千尺"把画里瀑布激活了，又吟"君不见黄河之水天上来"把《黄河万里图》也激活，三楼被淹。秦甲怕水乱蹦，李白把他认成贺知章抱着哭。林夜哄走李白，钟馗出现收水。', 'tags': ['单元剧', '李太白', '发酒疯', '画中瀑布', '灾难现场']}},
    {'id': 'node_chapter4', 'data': {'type': 'chapter', 'title': '第四章 钟馗捉鬼·全员恶人', 'description': '钟馗从画里跑出来了！这位捉鬼天师眼里所有会动的都是鬼——秦甲是"陶鬼"、湛卢是"剑鬼"、秋香是"画皮鬼"、连林夜都是"吊死鬼"。他举着斩鬼剑追着所有人打，把博物馆搅得天翻地覆。最后飞天出面用飘带捆住钟馗，林夜发现自己能听懂所有文物说话。', 'tags': ['单元剧', '钟馗', '敌我不分', '全员挨打', '飞天救场']}},
    {'id': 'node_chapter5', 'data': {'type': 'chapter', 'title': '第五章 法老王的蝗虫灾', 'description': '拉美西斯召唤蝗虫和圣甲虫，黑血从地下渗出（血虫灾）。秦甲大喊"风！大风！"冲上去砍血虫但越砍越多。拉美西斯下诅咒每次都反噬自己（变青蛙头）。林夜发现他是傲娇，他也感受到了地下邪气。翼龙被邪气惊扰冲破天窗。', 'tags': ['单元剧', '木乃伊', '蝗灾', '秦甲vs拉美西斯']}},
    {'id': 'node_chapter6', 'data': {'type': 'chapter', 'title': '第六章 翼龙飞了！骑龙追缉', 'description': '翼龙飞了出去在城市上空盘旋！林夜发现霸王龙三岁智商给爆米花就乖，骑着它冲出博物馆追翼龙。飞天在天上和翼龙搏斗，李白在楼顶吟"大鹏一日同风起"召唤罡风。秦甲骑共享单车、拉美西斯打出租车追。最后合力把翼龙引回来，发现房梁上蹲着毛脸猴子。', 'tags': ['高燃', '追逐战', '骑恐龙逛街']}},
    {'id': 'node_chapter7', 'data': {'type': 'chapter', 'title': '第七章 大圣闹馆·孙悟空登场', 'description': '清代《西游记》彩绘里的孙悟空蹦出来，三成功力横扫全场——一棒打飞秦甲、吹翻拉美西斯、把湛卢打插天花板。林夜用《西游记》原著骗他"如来佛祖在五楼等你"，悟空直奔五楼佛造像厅乖乖坐了一夜。天亮文物归位，苏小玉微笑着对林夜说"昨晚很热闹吧"。', 'tags': ['高燃', '孙悟空', '大闹博物馆', '群殴大圣', '被骗走']}},
    {'id': 'node_chapter8', 'data': {'type': 'chapter', 'title': '第八章 白日惊魂·兵马俑动了', 'description': '第三天下午，一个兵马俑在游客面前突然动了举戈要砍人！林夜冲出去扑倒兵马俑。白天也能动意味着邪气在扩散。苏小玉给林夜看监控录像，揭露五十年前考古队失踪真相、血鼎封印、七天倒计时、林夜的祭司血脉。监控里秦甲和被蛊惑的拉美西斯打了起来。', 'tags': ['转折', '白日惊魂', '公共危机', '苏小玉揭露真相']}},
    {'id': 'node_chapter9', 'data': {'type': 'chapter', 'title': '第九章 五十年前的真相', 'description': '馆长用怀表挡下拉美西斯，坦白一切：五十年前他是考古队最年轻队员，血鼎蛊惑人心导致队员互相残杀，苏小玉父亲自杀，只有他靠怀表逃出。他等了祭司后裔四十年，怀表能暂停时间3秒。馆长告知三块碎片位置后油尽灯枯离世。林夜决定收集碎片封印血鼎。', 'tags': ['回忆杀', '真相', '守夜人传承', '身世揭晓', '馆长牺牲']}},
    {'id': 'node_chapter10', 'data': {'type': 'chapter', 'title': '第十章 第一块碎片·恶斗牙签', 'description': '司母戊鼎告知碎片位置。林夜带秦甲、湛卢闯地下二层，血虫如潮水。第一块碎片被霸王龙当牙签叼着，但旁边邪化战国将军守护。秦甲用身体挡针雨，林夜用胎记金光逼退邪气拿到碎片。秦甲第一次喊林夜"主公"。瓷枕大夫说邪气侵蚀修不了。', 'tags': ['战斗', '碎片1', '恐龙牙签', '秦甲认主']}},
    {'id': 'node_chapter11', 'data': {'type': 'chapter', 'title': '第十一章 第二块碎片·画中世界', 'description': '第二块碎片在《清明上河图》里。秋香带林夜进入画中北宋汴梁城寻找碎片，但血鼎邪气烧进画里，画中世界开始燃烧坍塌。秋香把碎片扔出画外，自己被困在燃烧的画中，最后回眸一笑："笨蛋，我才不会死呢。"林夜攥着碎片眼眶通红。', 'tags': ['虐心', '碎片2', '画中世界', '秋香被困', '催泪']}},
    {'id': 'node_chapter12', 'data': {'type': 'chapter', 'title': '第十二章 秦甲之死·末将告辞', 'description': '第三块碎片在拉美西斯绷带里，但他已被血鼎蛊惑，木乃伊军团宣战。林夜带湛卢、飞天杀到埃及展区中了埋伏。秦甲为保护林夜挡下致命一击，陶身碎裂大半被邪气侵蚀。最后清醒时刻把青铜戈塞到林夜手里："主公……末将只能送你到这里了。"转身被邪气吞噬。', 'tags': ['虐心', '催泪', '秦甲牺牲', '叛变', '战友反目']}},
    {'id': 'node_chapter13', 'data': {'type': 'chapter', 'title': '第十三章 月食·子夜决战（上）', 'description': '第七天月食之夜血月当空，血鼎冲破封印邪物军团涌出。林夜身边只剩飞天、李太白、刚修好的湛卢、苏小玉。钟馗杀到"等了一千年终于有真鬼了！"，李白吟"十步杀一人"剑气纵横，悟空踩着筋斗云回来"听说有架打？"司母戊鼎鼎鸣震碎一半邪灵，全员集结。', 'tags': ['高燃', '决战开篇', '全员集结', '援军到达']}},
    {'id': 'node_chapter14', 'data': {'type': 'chapter', 'title': '第十四章 月食·子夜决战（下）', 'description': '血鼎邪灵真身太过强大，钟馗被打飞、悟空金箍棒断裂、李白酒坛碎裂、飞天飘带被扯断。拉美西斯反水"本王乃埃及法老，岂会屈身于华夏邪物！"用三千年修为封印血鼎法力后消散。湛卢为林夜挡下致命一击剑身断裂。林夜用怀表暂停3秒不够，关键时刻秦甲的碎陶片中青铜戈飞起来刺穿血鼎！林夜将三块碎片按入血鼎，胎记金光共鸣完成封印。月食结束月光洒落。三个月后秦甲被修好（路痴更严重）、秋香从画里出来、湛卢修好、拉美西斯回来、悟空去五楼、李白继续偷酒、苏小玉成了林夜女朋友。林夜坐在监控室泡方便面，听走廊里秦甲和钟馗又打起来了，笑说"又是一个热闹的夜晚"。', 'tags': ['大结局', '决战', '热血', '反水', '牺牲', '治愈', '留白']}},
]

EDGES = [
    ('node_concept', 'node_museum'), ('node_concept', 'node_faction1'), ('node_concept', 'node_faction2'),
    ('node_concept', 'node_faction3'), ('node_concept', 'node_faction4'),
    ('node_museum', 'node_item1'), ('node_museum', 'node_item2'), ('node_museum', 'node_item3'), ('node_museum', 'node_item4'),
    ('node_faction4', 'node_guanzhang'), ('node_faction1', 'node_protag'), ('node_faction4', 'node_protag'),
    ('node_faction2', 'node_villain'), ('node_item2', 'node_guanzhang'), ('node_item1', 'node_villain'),
    ('node_guanzhang', 'node_protag'), ('node_item3', 'node_xiaoyu'), ('node_item4', 'node_qinjiang'),
    ('node_protag', 'node_qinjiang'), ('node_protag', 'node_qiuxiang'), ('node_protag', 'node_jianling'),
    ('node_protag', 'node_libai'), ('node_protag', 'node_zhongkui'), ('node_protag', 'node_wukong'),
    ('node_protag', 'node_feitian'), ('node_protag', 'node_mummy'), ('node_protag', 'node_dino'),
    ('node_protag', 'node_cizhen'), ('node_protag', 'node_siding'), ('node_protag', 'node_xiaoyu'),
    ('node_villain', 'node_mummy'), ('node_qinjiang', 'node_mummy'),
    ('node_qinjiang', 'node_hall1'), ('node_siding', 'node_hall1'), ('node_qiuxiang', 'node_hall2'),
    ('node_libai', 'node_hall2'), ('node_zhongkui', 'node_hall2'), ('node_dino', 'node_hall3'),
    ('node_mummy', 'node_hall4'), ('node_feitian', 'node_hall5'), ('node_villain', 'node_hall6'),
    ('node_cizhen', 'node_hall7'), ('node_protag', 'node_hall8'), ('node_protag', 'node_hall9'),
    ('node_guanzhang', 'node_hall11'), ('node_qinjiang', 'node_hall12'), ('node_protag', 'node_hall10'),
    ('node_hall1', 'node_plot1'), ('node_hall2', 'node_plot2'), ('node_hall3', 'node_plot3'),
    ('node_hall8', 'node_plot4'), ('node_hall11', 'node_plot5'), ('node_hall6', 'node_plot6'),
    ('node_hall9', 'node_plot7'), ('node_hall4', 'node_plot2'), ('node_hall5', 'node_plot2'),
    ('node_hall7', 'node_plot6'), ('node_hall10', 'node_plot2'), ('node_hall12', 'node_plot6'),
    ('node_jianling', 'node_plot2'), ('node_wukong', 'node_plot2'), ('node_xiaoyu', 'node_plot4'),
    ('node_item1', 'node_plot6'), ('node_qinjiang', 'node_plot6'), ('node_zhongkui', 'node_plot7'),
    ('node_mummy', 'node_plot7'), ('node_siding', 'node_plot7'), ('node_villain', 'node_plot7'),
    ('node_plot1', 'node_chapter1'), ('node_plot2', 'node_chapter2'), ('node_plot2', 'node_chapter3'),
    ('node_plot2', 'node_chapter4'), ('node_plot2', 'node_chapter5'), ('node_plot3', 'node_chapter6'),
    ('node_plot2', 'node_chapter7'), ('node_plot4', 'node_chapter8'), ('node_plot5', 'node_chapter9'),
    ('node_plot6', 'node_chapter10'), ('node_plot6', 'node_chapter11'), ('node_plot6', 'node_chapter12'),
    ('node_plot7', 'node_chapter13'), ('node_plot7', 'node_chapter14'),
]


def topological_sort(nodes, edges):
    """与 JS 引擎一致的拓扑排序"""
    node_ids = [n['id'] for n in nodes]
    graph = {nid: [] for nid in node_ids}
    in_degree = {nid: 0 for nid in node_ids}

    for src, tgt in edges:
        graph[src].append(tgt)
        in_degree[tgt] += 1

    queue = [nid for nid in node_ids if in_degree[nid] == 0]
    result = []
    while queue:
        current = queue.pop(0)
        result.append(current)
        for nxt in graph[current]:
            in_degree[nxt] -= 1
            if in_degree[nxt] == 0:
                queue.append(nxt)

    if len(result) != len(node_ids):
        raise Exception('循环依赖!')
    return result


def build_node_prompt(node, all_nodes, edges, node_outputs):
    """模拟 buildNodePrompt 构建 prompt"""
    ntype = node['data']['type']
    config = NODE_TYPES.get(ntype, {'label': ntype})

    lines = []
    lines.append(f"【节点任务】{config['label']}：{node['data']['title']}\n")
    lines.append("【当前节点信息】")
    lines.append(f"标题：{node['data']['title']}")
    if node['data'].get('gender'):
        lines.append(f"性别：{node['data']['gender']}")
    if node['data'].get('role'):
        lines.append(f"身份/定位：{node['data']['role']}")
    if node['data'].get('sceneType'):
        lines.append(f"场景类型：{node['data']['sceneType']}")
    if node['data'].get('atmosphere'):
        lines.append(f"氛围：{node['data']['atmosphere']}")
    if node['data'].get('description'):
        lines.append(f"描述：{node['data']['description']}")
    if node['data'].get('tags'):
        lines.append(f"标签：{', '.join(node['data']['tags'])}")

    # 盘古关联设定
    related = [n for n in all_nodes if n['id'] != node['id'] and n['data']['type'] in ('scene', 'plot', 'chapter', 'faction', 'input')]
    if related:
        lines.append("\n【盘古关联设定】")
        for n in related[:8]:
            lbl = NODE_TYPES.get(n['data']['type'], {}).get('label', n['data']['type'])
            desc = n['data'].get('description', '暂无描述')
            if len(desc) > 200:
                desc = desc[:200] + '...'
            lines.append(f"- [{lbl}] {n['data']['title']}：{desc}")

    # 前置输入
    inputs = []
    for src, tgt in edges:
        if tgt == node['id'] and src in node_outputs:
            src_node = next((n for n in all_nodes if n['id'] == src), None)
            src_title = src_node['data']['title'] if src_node else src
            content = node_outputs[src]
            if len(content) > 500:
                content = content[:500] + '...'
            inputs.append((src_title, content))

    if inputs:
        lines.append("\n【前置输入】")
        for i, (src_title, content) in enumerate(inputs):
            lines.append(f"[输入{i+1}] 来自 {src_title}：\n{content}\n")

    # 参考设定（faction/input 类型的引用）
    refs = []
    for src, tgt in edges:
        if tgt == node['id']:
            src_node = next((n for n in all_nodes if n['id'] == src), None)
            if src_node and src_node['data']['type'] in ('faction', 'input'):
                if src not in node_outputs:
                    refs.append(src_node)
    if refs:
        lines.append("\n【参考设定】")
        for rn in refs:
            lbl = NODE_TYPES.get(rn['data']['type'], {}).get('label', rn['data']['type'])
            lines.append(f"- [{lbl}] {rn['data']['title']}：{rn['data'].get('description', '')}")

    # 创作要求
    lines.append("\n【盘古小说创作要求】")
    lines.append("你是一位专业中文网络小说作家，熟悉各大平台节奏与读者爽点。请严格按以下要求输出：\n")

    if ntype == 'character':
        lines.append("1. 生成一份角色小传，包含：核心性格、外貌关键词、人物前史、目标与动机、软肋、成长弧线。")
        lines.append("2. 给出 3 句符合身份的标志性台词。")
        lines.append("3. 说明该角色在「起承转合」中可能承担的戏剧功能。")
    elif ntype == 'scene':
        lines.append("1. 生成一段可直接嵌入正文的小说场景描写，500-1200字。")
        lines.append("2. 突出五感体验、空间层次和情绪渲染，开头抓人，结尾留余韵或悬念。")
        lines.append("3. 场景需服务于核心冲突，暗示后续走向。")
    elif ntype == 'item':
        lines.append("1. 生成道具设定：外观细节、来历、功能、限制条件。")
        lines.append("2. 说明道具的象征意义和在关键剧情中的用途。")
    elif ntype == 'plot':
        lines.append("1. 生成一个关键桥段/情节大纲，按「起→承→转→合」四段呈现。")
        lines.append("2. 每段都要有明确的冲突推进和情绪变化，结尾留钩子。")
    elif ntype == 'chapter':
        lines.append("1. 生成完整小说章节，3000-5000字，专业分段、对话自然。")
        lines.append("2. 章节结构按「起（引入+钩子）→承（推进+冲突升级）→转（反转/高潮）→合（收尾+下章钩子）」展开。")
        lines.append("3. 注重心理描写、场景渲染、人物互动，结尾必须有悬念或情感落点。")
        lines.append("4. 风格：都市奇幻轻喜剧，节奏快，对话幽默，有网文爽感。")

    lines.append("\n【输出格式】直接输出内容，不要加\"好的\"\"明白了\"等开场白。")

    return '\n'.join(lines)


def main():
    out_dir = Path(__file__).resolve().parent.parent / '子夜博物馆'
    out_dir.mkdir(exist_ok=True)
    chap_dir = out_dir / 'chapters'
    chap_dir.mkdir(exist_ok=True)

    order = topological_sort(NODES, EDGES)
    node_map = {n['id']: n for n in NODES}

    # 输出执行顺序信息
    print("=== 盘古工作流引擎 - 拓扑排序结果 ===\n")
    exec_order = []
    for nid in order:
        node = node_map[nid]
        ntype = node['data']['type']
        exe = NODE_TYPES.get(ntype, {}).get('executable', False)
        status = "[执行]" if exe else "[跳过]"
        lbl = NODE_TYPES.get(ntype, {}).get('label', ntype)
        print(f"  {status} [{lbl}] {node['data']['title']}")
        if exe:
            exec_order.append(nid)

    print(f"\n共 {len(NODES)} 个节点，可执行 {len(exec_order)} 个\n")

    # 将执行顺序和节点信息保存为JSON供参考
    info = {
        'execution_order': exec_order,
        'total_nodes': len(NODES),
        'executable_nodes': len(exec_order),
        'output_dir': str(out_dir)
    }
    with open(out_dir / '_workflow_info.json', 'w', encoding='utf-8') as f:
        json.dump(info, f, ensure_ascii=False, indent=2)

    print(f"工作流信息已保存到 {out_dir / '_workflow_info.json'}")


if __name__ == '__main__':
    main()
