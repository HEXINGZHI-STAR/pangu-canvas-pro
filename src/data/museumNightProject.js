const museumProject = {
  id: 'proj_museum005',
  name: '子夜博物馆（博物馆奇妙夜·逻辑版）',
  nodes: [
    {
      id: 'node_concept',
      type: 'custom',
      position: { x: 40, y: 520 },
      data: {
        type: 'input',
        title: '子夜博物馆',
        description: '【都市奇幻/冒险/轻喜剧/悬疑/热血】\n参考：博物馆奇妙夜×古墓丽影×镇魂×深夜书店\n\n核心设定：\n每到午夜12点，汉城市博物馆的三万件展品全部复活！\n兵马俑打架、古画里的人跑出来串门、恐龙化石在走廊里狂奔、\n李白抱着酒坛在展厅里吟诗、钟馗举着宝剑追着"鬼"跑、\n就连孙悟空都从《西游记》插画里蹦出来要大闹博物馆。\n\n但最近复活现象越来越失控——\n地下二层封印了三千年的商代血鼎正在渗出黑血，\n七天后的月食之夜，封印彻底破碎，\n被封印的上古凶灵将带着万千邪物冲出地面，吞噬整座城市。\n\n主角林夜是新来的夜班保安，\n他必须在七天内集齐三块青铜碎片重新封印血鼎。\n而他左臂的神秘胎记，注定了他是唯一能完成这件事的人。\n\n第一晚差点被斩首，第二晚木乃伊围城，第三晚翼龙飞上天，\n第四晚钟馗捉鬼把博物馆拆了，第五晚孙悟空大闹天宫……\n每一夜都是生死倒计时，每一晚都有新的"惊喜"！\n\n而在这一切背后，还藏着五十年前考古队神秘失踪的真相，\n以及林夜自己身世的秘密——',
        tags: ['都市奇幻', '冒险', '悬疑', '生死倒计时', '文物拟人', '热血', '轻喜剧']
      }
    },
    {
      id: 'node_protag',
      type: 'custom',
      position: { x: 330, y: 40 },
      data: {
        type: 'character',
        title: '林夜',
        gender: '男',
        role: '主角 / 夜班保安 / 商代祭司后裔',
        description: '24岁，历史系毕业的废柴青年，找不到工作当了博物馆夜班保安。嘴贱怕死但关键时刻异常靠谱，能背出所有文物的年代和来历，是唯一能在文物暴走时还能和他们谈判（挨揍）的人。左臂有一个和商代血鼎纹路一模一样的神秘胎记——他是三千年前封印血鼎的商代祭司后裔，这也是为什么血鼎的邪气无法侵蚀他。',
        tags: ['主角', '嘴贱', '历史学霸', '隐藏血脉', '废柴逆袭']
      }
    },
    {
      id: 'node_qinjiang',
      type: 'custom',
      position: { x: 330, y: 200 },
      data: {
        type: 'character',
        title: '秦甲',
        gender: '男',
        role: '兵马俑百夫长 / 战力担当',
        description: '复活的兵马俑百夫长，杀人如麻的战场老将，一见面就要把林夜当细作斩了，后来成了林夜最忠诚的兄弟。武器是一把30斤重的青铜戈，打架时喜欢喊"风！大风！"。缺点是超级路痴，经常在通风管道里迷路，有一次在管道里转了三个晚上才出来。最后决战为救林夜被邪气侵蚀，最后一刻恢复神智刺穿了血鼎。',
        tags: ['战力担当', '路痴', '古板', '忠诚', '催泪']
      }
    },
    {
      id: 'node_qiuxiang',
      type: 'custom',
      position: { x: 330, y: 360 },
      data: {
        type: 'character',
        title: '秋香',
        gender: '女',
        role: '古画美人 / 情报头子',
        description: '唐伯虎《三笑姻缘图》里走出来的美人，表面是吐槽役，实际上是博物馆所有古画的情报头子——所有画里的人都是她的眼线，博物馆里没有她不知道的秘密。会轻功，能从一幅画跳到另一幅画里传送，打架时用发簪当暗器。对林夜有好感但嘴上不说，决战时为保护林夜被困在烧毁的画里。',
        tags: ['情报担当', '轻功', '毒舌', '眼线遍布', '暗恋']
      }
    },
    {
      id: 'node_jianling',
      type: 'custom',
      position: { x: 330, y: 520 },
      data: {
        type: 'character',
        title: '湛卢',
        gender: '男',
        role: '春秋名剑剑魂 / 战力天花板',
        description: '春秋名剑湛卢的剑魂，平时是一把安静的古剑，出鞘后变成穿黑衣的冷峻少年。话少但一剑能劈碎防弹玻璃，是博物馆里的武力天花板。唯一的弱点是怕生锈，每天晚上都要林夜给他擦剑，擦不干净就闹脾气。和方天画戟是宿敌，决战时为挡致命一击剑身碎裂，后被瓷枕大夫修好。',
        tags: ['战力天花板', '高冷', '怕生锈', '一剑破万法', '傲娇']
      }
    },
    {
      id: 'node_libai',
      type: 'custom',
      position: { x: 330, y: 680 },
      data: {
        type: 'character',
        title: '李太白',
        gender: '男',
        role: '诗仙 / 酒鬼 / 范围攻击法师',
        description: '宋代《李白醉酒图》里蹦出来的诗仙，复活后第一件事就是找酒喝，把博物馆纪念品商店的酒心巧克力全偷吃完了。喝醉了就吟诗，诗能变成实体攻击——"飞流直下三千尺"是真的能喷出水柱，"十步杀一人"是真的能隔空伤人。但酒品极差，喝多了就抱着秦甲哭，还管霸王龙叫"吾之坐骑也"。',
        tags: ['诗仙', '酒鬼', '范围攻击', '搞笑担当', '酒品差']
      }
    },
    {
      id: 'node_zhongkui',
      type: 'custom',
      position: { x: 330, y: 840 },
      data: {
        type: 'character',
        title: '钟馗',
        gender: '男',
        role: '捉鬼天师 / 暴走狂战士',
        description: '《钟馗捉鬼图》里跑出来的捉鬼天师，嫉恶如仇到了偏执的程度——所有会动的东西在他眼里都是"鬼"，包括秦甲、湛卢甚至林夜。手持斩鬼剑，见谁打谁，是博物馆里最危险的不稳定因素。但血鼎破封、邪灵真正出现时，他是第一个冲上去的人："等了一千年，终于有真鬼了！"',
        tags: ['捉鬼天师', '狂战士', '敌我不分', '正义偏执', '真鬼克星']
      }
    },
    {
      id: 'node_wukong',
      type: 'custom',
      position: { x: 330, y: 1000 },
      data: {
        type: 'character',
        title: '孙悟空',
        gender: '男',
        role: '齐天大圣 / 海外来的搅局者',
        description: '不是真的孙悟空，而是清代《西游记》彩绘插图里蹦出来的石猴，只有原版大圣三成法力，但已经足够横扫博物馆了。刚来就大闹博物馆要"大闹天宫"，把秦甲、湛卢、拉美西斯全打了一遍，最后被林夜用《西游记》原著骗了——"大圣你看，如来佛祖在五楼等你呢！"后来在决战中帮了大忙。',
        tags: ['齐天大圣', '搅局者', '战力超群', '好骗', '亦正亦邪']
      }
    },
    {
      id: 'node_feitian',
      type: 'custom',
      position: { x: 330, y: 1160 },
      data: {
        type: 'character',
        title: '飞天',
        gender: '女',
        role: '敦煌飞天 / 治疗辅助',
        description: '敦煌壁画里飞出来的飞天仙女，温柔善良，会飞，能用飘带治疗受伤的文物。是博物馆里唯一能劝住钟馗和孙悟空的人（靠美貌？）。平时在书画厅跳舞，她跳舞的时候连秦甲都会停下练剑偷偷看。决战时用飘带缠住了血鼎召唤的邪物军团，给林夜争取了封印时间。',
        tags: ['飞天', '治疗', '温柔', '万人迷', '空中支援']
      }
    },
    {
      id: 'node_mummy',
      type: 'custom',
      position: { x: 330, y: 1320 },
      data: {
        type: 'character',
        title: '拉美西斯',
        gender: '男',
        role: '埃及法老王 / 傲娇反派',
        description: '埃及展区的木乃伊法老王，复活后坚信自己还是埃及统治者，要把其他文物收编为臣民。会召唤蝗虫和圣甲虫，生气时下诅咒但每次都反噬自己。和秦甲是死对头，一见面就打。被血鼎蛊惑叛变，但决战时刻反水："本王乃埃及法老，岂会屈身于华夏邪物！"用自己的诅咒封印了血鼎的法力。',
        tags: ['法老王', '傲娇', '诅咒反噬', '后期反水', '秦甲死对头']
      }
    },
    {
      id: 'node_dino',
      type: 'custom',
      position: { x: 330, y: 1480 },
      data: {
        type: 'character',
        title: '霸王龙',
        gender: '？',
        role: '恐龙化石 / 坐骑 / 拆迁办主任',
        description: '恐龙厅的霸王龙骨架，复活后变成十几米高的巨兽，一开始追着林夜跑了三层楼，后来发现林夜不怕它就赖上他了。智商相当于三岁小孩，喜欢吃爆米花（虽然没有胃），开心了甩尾巴一尾巴抽碎一面墙。林夜骑着它冲出博物馆追翼龙，成了当晚街上最靓的仔。',
        tags: ['巨兽', '萌物', '拆迁队', '坐骑', '三岁智商']
      }
    },
    {
      id: 'node_cizhen',
      type: 'custom',
      position: { x: 330, y: 1640 },
      data: {
        type: 'character',
        title: '瓷枕大夫',
        gender: '男',
        role: '宋代瓷枕 / 文物医生',
        description: '地下修复室里宋代瓷枕化成的老大夫，医术高明但脾气古怪，说话文白夹杂，治文物要收"诊金"——必须给他讲一个现代世界的故事。能修好任何破损的文物，包括碎成几十片的湛卢。但他治不了邪气侵蚀，说那是"心病，需心药医"。是知道五十年前往事的老人之一。',
        tags: ['医生', '脾气古怪', '宋代瓷枕', '故事收集者', '知情人']
      }
    },
    {
      id: 'node_siding',
      type: 'custom',
      position: { x: 330, y: 1800 },
      data: {
        type: 'character',
        title: '司母戊鼎',
        gender: '男',
        role: '商代大方鼎 / 话痨老大哥',
        description: '青铜器展厅里最大的方鼎，三千多岁的老大哥，话特别多，见谁都要拉着讲商代的故事。知道血鼎的来历——三千年前它亲眼看着血鼎被封印。虽然不能动（太重了搬不动），但它的鼎身能发出声波震退邪物，决战时发出的鼎鸣声震碎了一半邪灵。',
        tags: ['老大哥', '话痨', '商代活化石', '声波攻击', '血鼎克星']
      }
    },
    {
      id: 'node_xiaoyu',
      type: 'custom',
      position: { x: 330, y: 1960 },
      data: {
        type: 'character',
        title: '苏小玉',
        gender: '女',
        role: '白天讲解员 / 考古队队长之女',
        description: '博物馆的白天讲解员，温柔甜美，看起来是普通女生，实际上是五十年前失踪考古队队长的女儿。她从小就知道文物会复活的秘密，一直在博物馆等待能重新封印血鼎的人。林夜出现后她一开始接近他是有目的的，但后来真的爱上了他。决战时用父亲留下的洛阳铲帮了林夜。',
        tags: ['女主角', '神秘', '考古队后裔', '白切黑', '知晓秘密']
      }
    },
    {
      id: 'node_guanzhang',
      type: 'custom',
      position: { x: 330, y: 2120 },
      data: {
        type: 'character',
        title: '馆长',
        gender: '男',
        role: '博物馆馆长 / 守夜人后裔',
        description: '60多岁的老头，平时笑眯眯的像个普通老人，实际上是历代守夜人的后裔，守护博物馆已经四十年了。他一直在等待祭司后裔出现——也就是林夜。五十年前他是考古队里最年轻的队员，是唯一逃出来的人，这四十年来一直活在愧疚中。决战时把自己的怀表交给林夜。',
        tags: ['馆长', '守夜人后裔', '五十年幸存者', '愧疚', '隐藏高手']
      }
    },
    {
      id: 'node_villain',
      type: 'custom',
      position: { x: 330, y: 2280 },
      data: {
        type: 'character',
        title: '血鼎',
        gender: '男',
        role: '最终BOSS / 商代邪鼎',
        description: '地下二层封印了三千年的商代青铜鼎，吸收了三千年人祭血气凝聚成邪灵。能蛊惑人心、放大负面情绪、污染文物。三千年前被商代祭司（林夜的祖先）用血封印，七千年后的月食之夜是它力量最强的时候。它没有实体，靠吞噬邪念壮大，最终要吞噬整座城市乃至整个国家。',
        tags: ['最终BOSS', '邪灵', '蛊惑人心', '无实体', '灭世危机']
      }
    },
    {
      id: 'node_museum',
      type: 'custom',
      position: { x: 620, y: 40 },
      data: {
        type: 'scene',
        title: '汉城市博物馆',
        sceneType: '地上三层+地下三层',
        atmosphere: '白天庄严，夜晚杀机四伏',
        description: '成立于1958年的省级博物馆，馆藏文物三万余件。地上三层是公共展区，地下一层是仓库和修复室，地下二层是禁地，地下三层连馆长都不知道有什么。五十年前第一批考古队进入地下二层后无人生还，从此地下二层被水泥封死。',
        tags: ['主场景', '博物馆', '禁地', '五十年悬案']
      }
    },
    {
      id: 'node_hall1',
      type: 'custom',
      position: { x: 620, y: 200 },
      data: {
        type: 'scene',
        title: '青铜器展厅',
        sceneType: '一层展厅',
        atmosphere: '肃杀剑气',
        description: '商周青铜重器云集，鼎爵剑戈应有尽有。午夜是武将演武场，几百个兵马俑和青铜兵器每晚在这里切磋，喊杀声震三层。湛卢展柜在C位，司母戊鼎占了半面墙，方天画戟被锁在特制展柜里（防止它和湛卢打架）。',
        tags: ['演武场', '剑气', '秦甲驻地', '湛卢展柜', '司母戊鼎']
      }
    },
    {
      id: 'node_hall2',
      type: 'custom',
      position: { x: 620, y: 360 },
      data: {
        type: 'scene',
        title: '书画展厅',
        sceneType: '二层展厅',
        atmosphere: '风雅暗藏杀机',
        description: '历代名家字画悬挂四壁，画中人能走出来串门，但钟馗、张飞这类角色出来也能打人。秋香是大姐头，所有画中人都听她指挥。紧急时能把人拉进画里躲避追杀，但如果画被烧毁里面的人就永远出不来了。',
        tags: ['情报站', '传送门', '秋香地盘', '画中世界', '李太白/钟馗驻地']
      }
    },
    {
      id: 'node_hall3',
      type: 'custom',
      position: { x: 620, y: 520 },
      data: {
        type: 'scene',
        title: '恐龙化石厅',
        sceneType: '一层大厅',
        atmosphere: '史前蛮荒',
        description: '霸王龙骨架立在大厅中央，周围是三角龙、翼龙、猛犸象化石。复活后是最危险的展区——几吨重的恐龙打起来整栋楼都在晃，天花板的翼龙会俯冲抓人。霸王龙的窝就在这里，它把林夜给的爆米花藏在化石肚子下面。',
        tags: ['巨兽战场', '恐龙乐园', '拆迁现场', '霸王龙窝', '翼龙栖息地']
      }
    },
    {
      id: 'node_hall4',
      type: 'custom',
      position: { x: 620, y: 680 },
      data: {
        type: 'scene',
        title: '埃及展区',
        sceneType: '一层特展厅',
        atmosphere: '诡异诅咒弥漫',
        description: '半年新来的埃及特展，木乃伊、黄金面具、圣甲虫饰品一应俱全。拉美西斯复活后把这里变成皇宫，走廊飘沙子，墙上冒象形文字，走错路就被圣甲虫追。他的金棺在展厅最深处，被他改造成了法老宝座。',
        tags: ['埃及风', '诅咒', '拉美西斯皇宫', '圣甲虫走廊']
      }
    },
    {
      id: 'node_hall5',
      type: 'custom',
      position: { x: 620, y: 840 },
      data: {
        type: 'scene',
        title: '敦煌特展厅',
        sceneType: '二层特展厅',
        atmosphere: '仙气飘飘',
        description: '刚来一个月的敦煌壁画特展，飞天就是从这里飞出来的。展厅里飘着仙乐，墙上的莲花会发光，是博物馆里最 peaceful 的地方——直到钟馗追鬼追到这里，被飞天的飘带捆了三天才放下来。',
        tags: ['敦煌', '飞天', '仙气', '治疗圣地', '唯一安全区']
      }
    },
    {
      id: 'node_hall6',
      type: 'custom',
      position: { x: 620, y: 1000 },
      data: {
        type: 'scene',
        title: '地下二层·封印之地',
        sceneType: '地下禁地',
        atmosphere: '阴森血气弥漫',
        description: '五十年前被水泥封死的禁地，电梯不到，楼梯被封，只能从通风管道爬进去。血鼎就放在中央，四周刻满符文，地上还有五十年前考古队员的血迹和遗物。越靠近血鼎邪气越重，普通文物靠近就会失控暴走。',
        tags: ['最终战场', '禁地', '封印', '五十年悬案现场', '血鼎囚笼']
      }
    },
    {
      id: 'node_hall7',
      type: 'custom',
      position: { x: 620, y: 1160 },
      data: {
        type: 'scene',
        title: '文物修复室',
        sceneType: '地下一层',
        atmosphere: '像医院又像停尸房',
        description: '修复文物的地方，半修复的文物堆得到处都是。复活后这里是文物医院——断胳膊的兵马俑接胳膊，裂缝的瓷器补瓷，画坏的古画重新装裱。瓷枕大夫在这里坐诊，治伤要讲现代故事当诊金。林夜每次来都要把一周的新闻讲一遍。',
        tags: ['医院', '修复', '瓷枕大夫坐诊', '临时避难所']
      }
    },
    {
      id: 'node_hall8',
      type: 'custom',
      position: { x: 620, y: 1320 },
      data: {
        type: 'scene',
        title: '保安监控室',
        sceneType: '一层角落',
        atmosphere: '林夜的大本营',
        description: '林夜上班的地方，几十块监控屏幕能看到博物馆每个角落（但监控永远拍不到复活的文物，屏幕上总是雪花）。有一张破沙发、一个微波炉、一柜子泡面。林夜在这里囤了大量零食和爆米花（喂霸王龙的）。',
        tags: ['主角大本营', '监控室', '泡面仓库', '爆米花囤积点']
      }
    },
    {
      id: 'node_hall9',
      type: 'custom',
      position: { x: 620, y: 1480 },
      data: {
        type: 'scene',
        title: '博物馆天台',
        sceneType: '室外楼顶',
        atmosphere: '开阔但危险',
        description: '博物馆楼顶天台，能俯瞰整座城市。翼龙飞走那天就是从这里冲出去的。月食之夜，林夜站在这里能看到血红色的月亮一点点被吞噬。最终决战的战场之一，霸王龙和邪化巨兽在这里打成一团，把天台踩出了好几个洞。',
        tags: ['天台', '翼龙起飞点', '月食观测点', '决战战场']
      }
    },
    {
      id: 'node_hall10',
      type: 'custom',
      position: { x: 620, y: 1640 },
      data: {
        type: 'scene',
        title: '纪念品商店',
        sceneType: '一层大厅旁',
        atmosphere: '零食天堂',
        description: '博物馆出口的纪念品商店，卖文创产品、仿古纪念品，还有一个零食柜。李太白每天晚上都来偷酒心巧克力，拉美西斯来偷金色包装的巧克力（当成黄金），霸王龙来偷爆米花。林夜的工资一半都花在赔偿商店损失上。',
        tags: ['零食店', '小偷聚集地', '林夜的噩梦', '工资销毁机']
      }
    },
    {
      id: 'node_hall11',
      type: 'custom',
      position: { x: 620, y: 1800 },
      data: {
        type: 'scene',
        title: '馆长办公室',
        sceneType: '三层顶层',
        atmosphere: '神秘',
        description: '馆长在三楼的办公室，古色古香，墙上挂着各种老照片，包括五十年前那支考古队的合影。抽屉里锁着守夜人历代传下来的笔记、洛阳铲、以及那块能暂停时间3秒的怀表。馆长平时不让任何人进来，决战前才把林夜叫进来交托一切。',
        tags: ['馆长办公室', '秘密基地', '五十年照片', '怀表存放处']
      }
    },
    {
      id: 'node_hall12',
      type: 'custom',
      position: { x: 620, y: 1960 },
      data: {
        type: 'scene',
        title: '通风管道网络',
        sceneType: '全馆遍布',
        atmosphere: '迷宫',
        description: '遍布整个博物馆的通风管道，是秋香和飞天的快速通道，也是秦甲的噩梦——他每次走管道都迷路。管道里还住着一些小型文物（陶俑、铜钱、玉片），形成了一个小小的"管道社会"。第一块青铜碎片的线索就在管道深处。',
        tags: ['迷宫', '快速通道', '秦甲噩梦', '管道社会', '碎片线索']
      }
    },
    {
      id: 'node_plot1',
      type: 'custom',
      position: { x: 910, y: 80 },
      data: {
        type: 'plot',
        title: '第一夜·斩首惊魂',
        description: '林夜第一天上夜班，12点整所有展品复活。刚打卡就被秦甲用戈架脖子，被秋香吐槽丑，被霸王龙追三层楼，最后靠背出秦甲战功履历保命。秦甲放话："明日此时若你还在，吾必斩汝！"林夜以为是梦，直到看到监控屏幕上复活的兵马俑在练拳。',
        tags: ['开篇', '生死一线', '初遇', '下马威']
      }
    },
    {
      id: 'node_plot2',
      type: 'custom',
      position: { x: 910, y: 250 },
      data: {
        type: 'plot',
        title: '单元剧·文物大乱斗',
        description: '前几天每晚都有文物闹事：方天画戟越狱和湛卢单挑劈了兵器厅；钟馗跑出来捉鬼把所有文物打了一遍；李太白醉酒吟诗把展厅淹了；拉美西斯召唤蝗虫灾；秦始皇兵马俑全军列阵要攻打埃及展区；孙悟空蹦出来大闹博物馆。林夜每天晚上都在鸡飞狗跳中度过。',
        tags: ['单元剧', '搞笑', '鸡飞狗跳', '每日副本']
      }
    },
    {
      id: 'node_plot3',
      type: 'custom',
      position: { x: 910, y: 420 },
      data: {
        type: 'plot',
        title: '翼龙飞天·城市追逐',
        description: '翼龙撞破天窗飞了出去，在城市上空盘旋，天亮前必须找回来！林夜骑着霸王龙冲出博物馆，在汉城街道上展开史诗级追逐战。从商业街追到汉江大桥，最后在电视台直升机镜头前用一片乌云遮挡，把翼龙引了回来。这一幕被苏小玉拍了下来。',
        tags: ['高燃', '追逐战', '骑恐龙逛街', '城市冒险']
      }
    },
    {
      id: 'node_plot4',
      type: 'custom',
      position: { x: 910, y: 590 },
      data: {
        type: 'plot',
        title: '白日惊魂·兵马俑动了',
        description: '第三天下午，一个兵马俑在游客面前突然动了！举起戈就要砍人！林夜正好在博物馆补觉，冲上去把兵马俑扑倒，才没酿成惨案。但这意味着邪气已经开始在白天扩散了。苏小玉找到林夜，告诉他血鼎、7天倒计时、他的胎记、以及五十年前的真相——主线正式开启。',
        tags: ['转折', '白日惊魂', '真相揭露', '主线开启']
      }
    },
    {
      id: 'node_plot5',
      type: 'custom',
      position: { x: 910, y: 760 },
      data: {
        type: 'plot',
        title: '馆长的秘密·守夜人传承',
        description: '馆长终于把林夜叫到办公室，给他看了五十年前考古队的照片，讲述了那支队伍无一生还的真相——他们是上一代守夜人，试图加固封印但失败了。馆长交给林夜一块能暂停时间3秒的怀表，告诉他三千年前祭司封印血鼎的故事，以及林夜就是祭司后裔的事实。',
        tags: ['回忆杀', '传承', '身世揭秘', '五十年前真相']
      }
    },
    {
      id: 'node_plot6',
      type: 'custom',
      position: { x: 910, y: 930 },
      data: {
        type: 'plot',
        title: '碎片收集·背叛与牺牲',
        description: '要封印血鼎必须找齐三块青铜碎片。第一块在恐龙化石嘴里（被霸王龙当牙签叼着）；第二块在《清明上河图》里（秋香进画找了三天三夜）；第三块在拉美西斯的绷带里（他一直当护身符带着）。但在这个过程中，拉美西斯被血鼎蛊惑叛变，秦甲为保护林夜被邪气侵蚀，湛卢剑身碎裂，秋香被困画中。',
        tags: ['收集', '虐心', '叛变', '战友倒下']
      }
    },
    {
      id: 'node_plot7',
      type: 'custom',
      position: { x: 910, y: 1100 },
      data: {
        type: 'plot',
        title: '决战·月食子夜',
        description: '第七天月食之夜，血鼎冲破封印，整座博物馆变成人间地狱。被蛊惑的文物军团杀来，林夜身边只剩飞天、李太白、孙悟空和刚修好的湛卢。关键时刻钟馗杀到："等了一千年，终于有真鬼了！"司母戊鼎发出声波震退邪灵，拉美西斯反水用诅咒封印血鼎法力，秦甲最后一刻恢复神智刺穿鼎身，林夜用三块碎片和自己的血完成封印。',
        tags: ['决战', '热血', '全员集结', '牺牲', '封印']
      }
    },
    {
      id: 'node_chapter1',
      type: 'custom',
      position: { x: 1210, y: 40 },
      data: {
        type: 'chapter',
        title: '第一章 午夜12点的斩首令',
        description: '林夜入职博物馆夜班保安，刚打完卡就遇到所有展品复活。被秦甲用青铜戈架在脖子上差点斩首，靠背出秦甲坑杀赵军多少、攻下几座城的战功暂时保命，但秦甲说"明日此时若你还在，吾必斩汝"。林夜以为是梦，直到被霸王龙追了三层楼。',
        tags: ['开篇', '生死一线', '爆笑', '钩子']
      }
    },
    {
      id: 'node_chapter2',
      type: 'custom',
      position: { x: 1210, y: 200 },
      data: {
        type: 'chapter',
        title: '第二章 方天画戟战湛卢',
        description: '第二天吕布的方天画戟从展柜飞出来，要和"天下第一剑"湛卢单挑。整个兵器厅被劈得稀烂，几百个兵马俑被迫站队打群架。林夜骗方天画戟说"湛卢昨天被霸王龙踩断了"才平息决斗，但湛卢觉得受了奇耻大辱，三天没理林夜。',
        tags: ['单元剧', '搞笑', '兵器打架', '名场面']
      }
    },
    {
      id: 'node_chapter3',
      type: 'custom',
      position: { x: 1210, y: 360 },
      data: {
        type: 'chapter',
        title: '第三章 诗仙醉酒淹三楼',
        description: '李太白从画里蹦出来，把纪念品商店的酒心巧克力全偷吃完了。喝醉后诗兴大发，"飞流直下三千尺"真的喷出瀑布把三楼淹了一半，"举杯邀明月"召唤出好几个月亮在展厅里飘。秦甲、湛卢、秋香合力才把发酒疯的诗仙按住。林夜这才知道——这些文物复活后是真有超能力的。',
        tags: ['单元剧', '李太白', '发酒疯', '范围攻击', '灾难现场']
      }
    },
    {
      id: 'node_chapter4',
      type: 'custom',
      position: { x: 1210, y: 520 },
      data: {
        type: 'chapter',
        title: '第四章 钟馗捉鬼·全员恶人',
        description: '钟馗从画里跑出来了！这位捉鬼天师眼里所有会动的都是鬼——秦甲是"兵马俑鬼"、湛卢是"剑鬼"、秋香是"画皮鬼"、连林夜都是"人鬼"。他举着斩鬼剑追着所有人打，把博物馆搅得天翻地覆。最后飞天出面，用飘带把钟馗捆在柱子上三天，才平息了这场风波。',
        tags: ['单元剧', '钟馗', '敌我不分', '全员挨打', '飞天救场']
      }
    },
    {
      id: 'node_chapter5',
      type: 'custom',
      position: { x: 1210, y: 680 },
      data: {
        type: 'chapter',
        title: '第五章 法老王的蝗虫灾',
        description: '拉美西斯召唤圣经十灾，蝗虫遮天蔽日，血水漫走廊，黑暗降临。林夜被圣甲虫追了两层楼，秦甲和拉美西斯见面就打，从一楼打到三楼打坏十几个展柜。林夜用杀虫剂灭了蝗虫，又骗拉美西斯"您的皇宫在三楼最豪华的展厅"，才把这祖宗哄回去。',
        tags: ['单元剧', '木乃伊', '蝗灾', '秦甲vs拉美西斯']
      }
    },
    {
      id: 'node_chapter6',
      type: 'custom',
      position: { x: 1210, y: 840 },
      data: {
        type: 'chapter',
        title: '第六章 翼龙飞了！骑龙追缉',
        description: '翼龙撞破天窗飞了出去，在城市上空盘旋！天亮前找不回来就完蛋了！林夜霸王龙硬上弓（字面意思），骑着十几米高的霸王龙冲出博物馆，在汉城街道上和翼龙展开追逐战。从商业街追到汉江大桥，最后用一片乌云挡住电视台镜头，林夜把翼龙引了回来。这一幕被苏小玉拍了下来。',
        tags: ['高燃', '追逐战', '骑恐龙逛街', '苏小玉偷拍']
      }
    },
    {
      id: 'node_chapter7',
      type: 'custom',
      position: { x: 1210, y: 1000 },
      data: {
        type: 'chapter',
        title: '第七章 大圣闹馆·孙悟空登场',
        description: '清代《西游记》彩绘插图里的孙悟空蹦出来了！虽然只有原版三成法力，但已经横扫博物馆——秦甲被一棒打飞，湛卢的剑被弹开，拉美西斯的诅咒对他无效，钟馗和他打了三百回合不分胜负。最后林夜骗他："大圣你看，如来佛祖在五楼等你呢！"孙悟空一个筋斗云飞去找佛祖了（其实五楼是馆长办公室，馆长被吓得心脏病差点发了）。',
        tags: ['高燃', '孙悟空', '大闹博物馆', '群殴大圣', '被骗走']
      }
    },
    {
      id: 'node_chapter8',
      type: 'custom',
      position: { x: 1210, y: 1160 },
      data: {
        type: 'chapter',
        title: '第八章 白日惊魂·兵马俑杀人',
        description: '第三天下午，一个兵马俑在游客面前突然动了，举起戈就要砍人！林夜正好在监控室补觉，冲出去在众目睽睽之下把兵马俑扑倒。还好游客以为是行为艺术，没有引起恐慌。但这件事意味着——邪气已经能在白天影响文物了。苏小玉就是在这天找到了林夜。',
        tags: ['转折', '白日惊魂', '公共危机', '苏小玉登场']
      }
    },
    {
      id: 'node_chapter9',
      type: 'custom',
      position: { x: 1210, y: 1320 },
      data: {
        type: 'chapter',
        title: '第九章 五十年前的真相',
        description: '馆长把林夜叫到办公室，给他看五十年前考古队的合影——照片里有七个年轻人，其中一个是年轻时的馆长，另一个女考古队员长得和苏小玉一模一样。馆长讲述了当年的故事：他们是守夜人，试图加固血鼎封印但失败了，只有他一个人逃出来。他交给林夜一块能暂停时间3秒的怀表。',
        tags: ['回忆杀', '真相', '守夜人传承', '身世揭晓']
      }
    },
    {
      id: 'node_chapter10',
      type: 'custom',
      position: { x: 1210, y: 1480 },
      data: {
        type: 'chapter',
        title: '第十章 第一块碎片·恐龙牙签',
        description: '司母戊鼎告诉林夜三块碎片的位置，第一块在恐龙化石嘴里——霸王龙把青铜碎片当牙签叼了不知道多少年了。但这块碎片被邪气污染，守护碎片的邪化战国将军突然出现，林夜和秦甲联手打了一场恶战才拿到碎片。秦甲第一次喊林夜"主公"。',
        tags: ['战斗', '碎片1', '恐龙牙签', '秦甲认主']
      }
    },
    {
      id: 'node_chapter11',
      type: 'custom',
      position: { x: 1210, y: 1640 },
      data: {
        type: 'chapter',
        title: '第十一章 第二块碎片·画中世界',
        description: '第二块碎片在《清明上河图》的画里，秋香自告奋勇进画寻找。画里的世界和真实北宋一样，秋香在汴梁城里找了三天三夜才找到碎片，但画中突然燃起黑火——血鼎的邪气烧进画里了！秋香把碎片扔出画外，自己却被困在燃烧的画里出不来。林夜在画外拼命喊她名字，只听到画里传来一句"笨蛋，我才不会死呢"。',
        tags: ['虐心', '碎片2', '画中世界', '秋香被困', '催泪']
      }
    },
    {
      id: 'node_chapter12',
      type: 'custom',
      position: { x: 1210, y: 1800 },
      data: {
        type: 'chapter',
        title: '第十二章 秦甲之死·末将告辞',
        description: '第三块碎片在拉美西斯的绷带里，他一直当护身符带着。但林夜去找他时，拉美西斯已经被血鼎蛊惑了——木乃伊军团向林夜宣战。林夜带着湛卢和飞天杀到埃及展区，中了埋伏被十几个邪化武将围攻。秦甲为保护林夜，用身体挡住致命一击，被邪气侵蚀大半。最后清醒时刻秦甲把戈塞到林夜手里："末将……只能送主公到这里了。"然后转身挡在林夜面前，被邪气彻底吞噬。',
        tags: ['虐心', '催泪', '秦甲牺牲', '叛变', '战友反目']
      }
    },
    {
      id: 'node_chapter13',
      type: 'custom',
      position: { x: 1210, y: 1960 },
      data: {
        type: 'chapter',
        title: '第十三章 月食·子夜决战（上）',
        description: '第七天月食之夜，血月当空，血鼎冲破封印，整座博物馆变成人间地狱。邪化文物军团杀向林夜，林夜身边只剩飞天、李太白、刚修好的湛卢，以及偷偷跟来的苏小玉（拿着她父亲的洛阳铲）。就在绝望时，一声"捉鬼来也！"钟馗杀到，身后是李太白吟诗召唤的水龙，天上是孙悟空踩着筋斗云回来的身影："听说有架打？俺老孙来也！"',
        tags: ['高燃', '决战开篇', '全员集结', '援军到达']
      }
    },
    {
      id: 'node_chapter14',
      type: 'custom',
      position: { x: 1210, y: 2120 },
      data: {
        type: 'chapter',
        title: '第十四章 月食·子夜决战（下）',
        description: '司母戊鼎发出鼎鸣声震碎一半邪灵，霸王龙冲进来和邪化巨兽厮杀，拉美西斯在最后一刻反水："本王乃埃及法老，岂会屈身于华夏邪物！"用自己三千年的修为封印了血鼎的法力。被邪化的秦甲在最后一刻恢复神智，用戈刺穿了血鼎的鼎身。林夜把三块碎片按在血鼎上，用自己的血完成了三千年前祭司未完成的封印。\n\n黎明到来，阳光照进博物馆，一切恢复原样——除了地上碎成几片的湛卢、烧黑的半幅画、以及消失的秦甲。\n林夜拖着疲惫的身体走出博物馆，苏小玉在门口等他。\n他回头看了一眼博物馆，笑了："因为我的朋友们，都在里面啊。"\n\n——全文完——\n\n（后记：第二天晚上林夜去上班，发现秦甲的兵马俑站回了原位，但手里紧紧握着林夜送给他的一包现代糖果；秋香的画里多了一个和林夜长得很像的书生；湛卢被瓷枕大夫修好了，每天晚上还是要林夜擦剑。而地下二层的血鼎，再也没有渗出过黑血。）',
        tags: ['大结局', '决战', '热血', '反水', '牺牲', '治愈', '留白']
      }
    },
    {
      id: 'node_item1',
      type: 'custom',
      position: { x: 620, y: 2120 },
      data: {
        type: 'item',
        title: '三块青铜碎片',
        description: '封印血鼎的关键。三千年前祭司封印血鼎时鼎身碎成三块，考古队把它们藏在博物馆三个角落：一块被霸王龙当牙签叼着，一块在《清明上河图》画里，一块在拉美西斯绷带里当护身符。集齐三块加上祭司后裔的血，就能重新封印血鼎。',
        tags: ['关键道具', '任务目标', '封印钥匙']
      }
    },
    {
      id: 'node_item2',
      type: 'custom',
      position: { x: 620, y: 2280 },
      data: {
        type: 'item',
        title: '馆长的怀表',
        description: '守夜人历代相传的怀表，能暂停时间3秒，一生只能用一次。老馆长在决战前把它交给林夜。这3秒在最终决战中救了林夜一命——就在血鼎的攻击要击中林夜时，他按下了怀表。',
        tags: ['传家宝', '时间停止', '一次性道具', '救命神器']
      }
    },
    {
      id: 'node_item3',
      type: 'custom',
      position: { x: 620, y: 2440 },
      data: {
        type: 'item',
        title: '洛阳铲',
        description: '苏小玉父亲（五十年前考古队队长）留下的洛阳铲，五十年前他用这把铲子和血鼎战斗过，铲身上还沾着黑色的鼎血。苏小玉一直带在身边，决战时用它刺瞎了血鼎的一只眼睛（如果它有眼睛的话）。',
        tags: ['考古遗物', '苏小玉武器', '五十年前的见证']
      }
    },
    {
      id: 'node_item4',
      type: 'custom',
      position: { x: 620, y: 2600 },
      data: {
        type: 'item',
        title: '秦甲的青铜戈',
        description: '秦甲用了两千年的青铜戈，三十斤重，砍过无数敌人，最后被秦甲交到林夜手里。决战时秦甲就是用这把戈刺穿了血鼎。战后这把戈被放回秦甲的兵马俑身边，但秦甲的手一直紧紧握着戈——戈上还挂着林夜送他的糖果。',
        tags: ['武器', '秦甲遗物', '催泪', '糖果挂坠']
      }
    },
    {
      id: 'node_faction1',
      type: 'custom',
      position: { x: 40, y: 60 },
      data: {
        type: 'faction',
        title: '守夜人',
        description: '林夜为首的守护阵营：秦甲、秋香、湛卢、飞天、李太白、钟馗（打架时）、霸王龙、司母戊鼎、瓷枕大夫、孙悟空（看心情），以及老馆长和苏小玉。目标是守护博物馆、封印血鼎。',
        tags: ['主角阵营', '正义', '伙伴', '全员集结']
      }
    },
    {
      id: 'node_faction2',
      type: 'custom',
      position: { x: 40, y: 220 },
      data: {
        type: 'faction',
        title: '血鼎邪灵',
        description: '以血鼎为首的邪灵阵营：被蛊惑的邪化文物、木乃伊军团（后叛变）、邪化武将、上古凶灵。目标是冲破封印、吞噬城市。',
        tags: ['反派阵营', '邪恶', '邪灵', '灭世']
      }
    },
    {
      id: 'node_faction3',
      type: 'custom',
      position: { x: 40, y: 380 },
      data: {
        type: 'faction',
        title: '中立·看热闹',
        description: '不站队的吃瓜群众：各种小型文物、诗人画家、唐三彩马（只负责跑）、金缕玉衣（太重动不了）。他们不帮忙也不添乱，就是嗑瓜子看热闹。',
        tags: ['中立', '吃瓜群众', '围观']
      }
    },
    {
      id: 'node_faction4',
      type: 'custom',
      position: { x: 40, y: 540 },
      data: {
        type: 'faction',
        title: '守夜人历代',
        description: '三千年来守护封印的祭司家族（林夜一族），以及历代博物馆守夜人（老馆长为代表）。五十年前那支考古队也是守夜人，他们的血和生命延续了五十年的封印。',
        tags: ['传承', '历代守护者', '三千年前', '五十年前']
      }
    }
  ],
  edges: [
    { id: 'e01', source: 'node_concept', target: 'node_museum', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#95a5a6' }, data: { type: '世界观' } },
    { id: 'e02', source: 'node_concept', target: 'node_faction1', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#95a5a6' }, data: { type: '设定' } },
    { id: 'e03', source: 'node_concept', target: 'node_faction2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#95a5a6' }, data: { type: '设定' } },
    { id: 'e04', source: 'node_concept', target: 'node_faction3', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#95a5a6' }, data: { type: '设定' } },
    { id: 'e05', source: 'node_concept', target: 'node_faction4', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#95a5a6' }, data: { type: '设定' } },

    { id: 'e10', source: 'node_museum', target: 'node_item1', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#2ecc71' }, data: { type: '馆藏' } },
    { id: 'e11', source: 'node_museum', target: 'node_item2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#2ecc71' }, data: { type: '馆藏' } },
    { id: 'e12', source: 'node_museum', target: 'node_item3', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#2ecc71' }, data: { type: '馆藏' } },
    { id: 'e13', source: 'node_museum', target: 'node_item4', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#2ecc71' }, data: { type: '馆藏' } },

    { id: 'e20', source: 'node_faction4', target: 'node_guanzhang', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#60a5fa' }, data: { type: '成员' } },
    { id: 'e21', source: 'node_faction1', target: 'node_protag', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#4ade80' }, data: { type: '新任领袖' } },
    { id: 'e22', source: 'node_faction4', target: 'node_protag', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#60a5fa' }, data: { type: '后裔' } },
    { id: 'e23', source: 'node_faction2', target: 'node_villain', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ef4444' }, data: { type: '首领' } },
    { id: 'e24', source: 'node_item2', target: 'node_guanzhang', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#2ecc71' }, data: { type: '持有' } },
    { id: 'e25', source: 'node_item1', target: 'node_villain', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ef4444' }, data: { type: '封印' } },
    { id: 'e26', source: 'node_guanzhang', target: 'node_protag', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#60a5fa' }, data: { type: '传承' } },
    { id: 'e27', source: 'node_item3', target: 'node_xiaoyu', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#2ecc71' }, data: { type: '父亲遗物' } },
    { id: 'e28', source: 'node_item4', target: 'node_qinjiang', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#2ecc71' }, data: { type: '持有武器' } },

    { id: 'e30', source: 'node_protag', target: 'node_qinjiang', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '主仆兄弟' } },
    { id: 'e31', source: 'node_protag', target: 'node_qiuxiang', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '伙伴' } },
    { id: 'e32', source: 'node_protag', target: 'node_jianling', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '佩剑战友' } },
    { id: 'e33', source: 'node_protag', target: 'node_libai', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '酒友' } },
    { id: 'e34', source: 'node_protag', target: 'node_zhongkui', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '请捉鬼' } },
    { id: 'e35', source: 'node_protag', target: 'node_wukong', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '求助被骗' } },
    { id: 'e36', source: 'node_protag', target: 'node_feitian', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '接受治疗' } },
    { id: 'e37', source: 'node_protag', target: 'node_mummy', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '化敌为友' } },
    { id: 'e38', source: 'node_protag', target: 'node_dino', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '坐骑宠物' } },
    { id: 'e39', source: 'node_protag', target: 'node_cizhen', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '求医' } },
    { id: 'e40', source: 'node_protag', target: 'node_siding', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#d4af37' }, data: { type: '请老大哥' } },
    { id: 'e41', source: 'node_protag', target: 'node_xiaoyu', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ec4899' }, data: { type: 'CP/搭档' } },
    { id: 'e42', source: 'node_villain', target: 'node_mummy', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ef4444' }, data: { type: '蛊惑' } },
    { id: 'e43', source: 'node_qinjiang', target: 'node_mummy', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ef4444' }, data: { type: '死对头' } },

    { id: 'e50', source: 'node_qinjiang', target: 'node_hall1', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '驻守' } },
    { id: 'e51', source: 'node_siding', target: 'node_hall1', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '陈列' } },
    { id: 'e52', source: 'node_qiuxiang', target: 'node_hall2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '居住' } },
    { id: 'e53', source: 'node_libai', target: 'node_hall2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '醉酒' } },
    { id: 'e54', source: 'node_zhongkui', target: 'node_hall2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '跑出' } },
    { id: 'e55', source: 'node_dino', target: 'node_hall3', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '栖息' } },
    { id: 'e56', source: 'node_mummy', target: 'node_hall4', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '皇宫' } },
    { id: 'e57', source: 'node_feitian', target: 'node_hall5', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '飞出' } },
    { id: 'e58', source: 'node_villain', target: 'node_hall6', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ef4444' }, data: { type: '封印于' } },
    { id: 'e59', source: 'node_cizhen', target: 'node_hall7', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '坐诊' } },
    { id: 'e60', source: 'node_protag', target: 'node_hall8', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '工位' } },
    { id: 'e61', source: 'node_protag', target: 'node_hall9', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '决战地' } },
    { id: 'e62', source: 'node_guanzhang', target: 'node_hall11', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '办公' } },
    { id: 'e63', source: 'node_qinjiang', target: 'node_hall12', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ef4444' }, data: { type: '迷路' } },
    { id: 'e64', source: 'node_protag', target: 'node_hall10', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#5d9cec' }, data: { type: '补给' } },

    { id: 'e70', source: 'node_hall1', target: 'node_plot1', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '开幕' } },
    { id: 'e71', source: 'node_hall2', target: 'node_plot2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '主战场' } },
    { id: 'e72', source: 'node_hall3', target: 'node_plot3', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '追逐战场' } },
    { id: 'e73', source: 'node_hall8', target: 'node_plot4', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '发现背叛' } },
    { id: 'e74', source: 'node_hall11', target: 'node_plot5', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '秘密所在' } },
    { id: 'e75', source: 'node_hall6', target: 'node_plot6', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '碎片封印处' } },
    { id: 'e76', source: 'node_hall9', target: 'node_plot7', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '决战战场' } },
    { id: 'e86', source: 'node_hall4', target: 'node_plot2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '血虫灾' } },
    { id: 'e87', source: 'node_hall5', target: 'node_plot2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '飞天疗伤' } },
    { id: 'e88', source: 'node_hall7', target: 'node_plot6', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '抢救秦甲' } },
    { id: 'e89', source: 'node_hall10', target: 'node_plot2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '零食补给' } },
    { id: 'e90b', source: 'node_hall12', target: 'node_plot6', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '暗道潜行' } },
    { id: 'e77', source: 'node_jianling', target: 'node_plot2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '单挑剑凌' } },
    { id: 'e78', source: 'node_wukong', target: 'node_plot2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '大闹博物馆' } },
    { id: 'e79', source: 'node_xiaoyu', target: 'node_plot4', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ec4899' }, data: { type: '揭露真相' } },
    { id: 'e80', source: 'node_item1', target: 'node_plot6', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '收集目标' } },
    { id: 'e81', source: 'node_qinjiang', target: 'node_plot6', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ef4444' }, data: { type: '牺牲' } },
    { id: 'e82', source: 'node_zhongkui', target: 'node_plot7', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '援军' } },
    { id: 'e83', source: 'node_mummy', target: 'node_plot7', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#a855f7' }, data: { type: '反水' } },
    { id: 'e84', source: 'node_siding', target: 'node_plot7', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ff8c42' }, data: { type: '鼎鸣克邪' } },
    { id: 'e85', source: 'node_villain', target: 'node_plot7', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#ef4444' }, data: { type: '最终BOSS' } },

    { id: 'e90', source: 'node_plot1', target: 'node_chapter1', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '展开' } },
    { id: 'e91', source: 'node_plot2', target: 'node_chapter2', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '展开' } },
    { id: 'e92', source: 'node_plot2', target: 'node_chapter3', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '展开' } },
    { id: 'e93', source: 'node_plot2', target: 'node_chapter4', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '展开' } },
    { id: 'e94', source: 'node_plot2', target: 'node_chapter5', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '展开' } },
    { id: 'e95', source: 'node_plot3', target: 'node_chapter6', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '展开' } },
    { id: 'e96', source: 'node_plot2', target: 'node_chapter7', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '大圣登场' } },
    { id: 'e97', source: 'node_plot4', target: 'node_chapter8', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '转折' } },
    { id: 'e98', source: 'node_plot5', target: 'node_chapter9', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '回忆' } },
    { id: 'e99', source: 'node_plot6', target: 'node_chapter10', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '碎片一' } },
    { id: 'e100', source: 'node_plot6', target: 'node_chapter11', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '碎片二' } },
    { id: 'e101', source: 'node_plot6', target: 'node_chapter12', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '秦甲之死' } },
    { id: 'e102', source: 'node_plot7', target: 'node_chapter13', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '决战上' } },
    { id: 'e103', source: 'node_plot7', target: 'node_chapter14', type: 'custom', markerEnd: { type: 'arrowclosed', color: '#9b59b6' }, data: { type: '决战下' } }
  ],
  createdAt: 1750000000000,
  updatedAt: 1750000000000
}

export default museumProject
