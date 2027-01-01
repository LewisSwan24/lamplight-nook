# 2.0 的美术清单

`docs/plan-2.0.md` 各包要加的图记在这里，写法照 `docs/art-1.9.md`：每张图从哪个素材包拼出来，还是手画，由哪个脚本做。素材包和授权见 `docs/art.md`。

`tests/art-sources.test.ts` 把这份清单和 1.4 到 1.9 的五份一起读。

## 清单

| 产出 | 用在 | 出处 | 脚本 |
|---|---|---|---|
| `river-street.png` | J1 河边街的地面：天、对岸的树、桥下的河道和石栏杆、草地、人行道、第一条街的路过了桥到头，前面是河 | Modern Exteriors：`2_City_Terrains`、`1_Terrains_and_Fences`、`5_Floor_Modular_Buildings` 的屋顶。天、水、栏杆是手画 | `scripts/art/river.py` |
| `river-fronts.png` | J1 花店和书店的门面。花店是红砖楼，两扇窗上有条纹遮阳篷。书店是灰石楼，一扇拱形大窗 | Modern Exteriors：`5_Floor_Modular_Buildings` | `scripts/art/river.py` |
| `river-props.png` | J1 河边街的路灯、长椅、树、花盆，花店门口三桶花 | Modern Exteriors：`3_City_Props`、`17_Garden` | `scripts/art/river.py` |
| `river-tower.png` | J1 河边停了的老钟楼：灰石塔身，钟面没有指针还裂了一道。木头钟架上的屋顶塌了一半，门用木条钉着，一边爬着藤。素材包里没有塔身（Q-J7）。J6 起街上不再用，换成 `tower.png` 的第一帧，一模一样，原先由 `river.py` 生成 | 手画 | `scripts/art/tower.py` |
| `river.json` | J1 桥、两间店的门面和门、钟楼、每样摆设站在哪，`app/renderer/game/town.ts` 读，接在第一条街后面 | 手画（脚本算出来的位置） | `scripts/art/river.py` |
| `flowershop.png` | J2 花店内景：芳姐的店。三层木台是空的，花瓶从 J12 起由 `flowers.png` 摆上去。工作台上包着两束花。柜台上有一卷包花纸和一罐花枝，墙角三桶花，墙上挂一个花环 | Modern Interiors：`Room_Builder` 的地和墙。Modern Exteriors：`17_Garden` 的花瓶、花盆和花桶。木台、工作台、柜台、花环、墙上的搁板是手画 | `scripts/art/flowershop.py` |
| `flowershop-room.png` | J2 花店，家具后面那层 | Modern Interiors 和 Modern Exteriors，同 `flowershop.png` | `scripts/art/pieces.py` |
| `flowershop-pieces.png` | J2 花店，家具前面那层 | Modern Interiors 和 Modern Exteriors，同 `flowershop.png` | `scripts/art/pieces.py` |
| `bookshop.png` | J2 书店内景：简伯的店。一个高书架，长桌上几摞书和一本摊开的，柜台上堆着等标价的书，墙角一个地球仪和一个矮书架 | Modern Interiors：`Room_Builder` 的地和墙，`5_Classroom_and_library` 的书架和地球仪。桌子、柜台、一摞摞的书是手画 | `scripts/art/bookshop.py` |
| `bookshop-room.png` | J2 书店，家具后面那层 | Modern Interiors，同 `bookshop.png` | `scripts/art/pieces.py` |
| `bookshop-pieces.png` | J2 书店，家具前面那层 | Modern Interiors，同 `bookshop.png` | `scripts/art/pieces.py` |
| `fangjie.png` | J2 芳姐当店主时的行走图，和客人芳姐同一套搭配 | Modern Interiors：`Character_Generator` | `scripts/art/characters.py` |
| `jianbo.png` | J2 书店店主简伯的行走图：年纪大些，棕色外套，戴眼镜 | Modern Interiors：`Character_Generator` | `scripts/art/characters.py` |
| `bookseller.png` | J3 简伯出门讲故事时的行走图，跟店主简伯同一套搭配 | Modern Interiors：`Character_Generator` | `scripts/art/characters.py` |
| `tale-cutting.png` | J3 芳姐第一章：小瓶里插着桂姨给的一枝月季，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-stallsign.png` | J3 芳姐第二章：摆摊时的小木牌，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-pressed.png` | J3 芳姐第三章：相框里陈婆婆送的压花，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-seeds.png` | J3 芳姐第四章：老家带来的一包种子，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-snapshot.png` | J3 芳姐第五章：开张那天的照片，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-dictionary.png` | J3 简伯第一章：架子上包着牛皮纸的字典，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-stub.png` | J3 简伯第二章：四十年前去海边的车票，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-libcard.png` | J3 简伯第三章：镇图书馆的借书证，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-map.png` | J3 简伯第四章：河边还是码头时的镇地图，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `tale-buysign.png` | J3 简伯第五章：“收旧书”的木牌，挂在店里墙上 | 手画 | `scripts/art/tales.py` |
| `grow-flowershop-seedtray.png` | J4 花店做满 1 单：墙上小架子上的一盘小苗 | 手画 | `scripts/art/growth.py` |
| `grow-flowershop-ivy.png` | J4 花店做满 3 单：吊着的一盆绿萝 | 手画 | `scripts/art/growth.py` |
| `grow-flowershop-watercan.png` | J4 花店做满 8 单：挂在墙上的旧水壶 | 手画 | `scripts/art/growth.py` |
| `grow-flowershop-basket.png` | J4 花店做满 20 单：吊起来的一只花篮 | 手画 | `scripts/art/growth.py` |
| `grow-flowershop-cardrack.png` | J4 写过花卡以后：窗户和黑板之间的卡片架 | 手画 | `scripts/art/growth.py` |
| `grow-bookshop-pricelist.png` | J4 书店做满 1 单：裱起来的第一张价目单 | 手画 | `scripts/art/growth.py` |
| `grow-bookshop-ivy.png` | J4 书店做满 3 单：吊着的一盆绿萝 | 手画 | `scripts/art/growth.py` |
| `grow-bookshop-bust.png` | J4 书店做满 8 单：托架上的小石膏像 | 手画 | `scripts/art/growth.py` |
| `grow-bookshop-ladder.png` | J4 书店做满 20 单：挂起来的书梯 | 手画 | `scripts/art/growth.py` |
| `grow-bookshop-listboard.png` | J4 开过书单以后：窗户和黑板之间钉书单的软木板 | 手画 | `scripts/art/growth.py` |
| `river-life.png` | J5 河上的东西：两帧鸭子、小船、龙舟、莲花灯、月亮灯、阳光反光、三圈雨点涟漪、一整条薄冰。J15 加了码头和钓鱼的老人两帧。J35 加了水上漂着的面包屑，从多到少三个样子。J21 加了四季：三种花瓣、橙色和红褐色两片落叶、一片荷叶和一片开着粉花的荷叶、穿蓝棉袄围红围巾滑冰的人两帧（左脚蹬、右脚蹬） | 手画 | `scripts/art/riverlife.py` |
| `book-cart.png` | J37 简伯收旧书推的木头书车，两个把手一个轮子。车上书少和堆满两个样子，轮子各转两帧，朝右画，往左走时翻过来 | 手画 | `scripts/art/bookcart.py` |
| `club-stool.png` | J39 读书会坐的小圆凳，木头凳面，三条腿中间一根横撑，跟阅读桌一样的木色。书店阅读桌两头各摆两张 | 手画 | `scripts/art/clubstool.py` |
| `river-boards.png` | J36 河边街花店和书店门口的两块小黑板，支在人行道上，粉笔写着几行字。花店那块画一朵花，书店那块画一本书 | 手画 | `scripts/art/boards.py` |
| `river-life.json` | J5 河上每样东西在 `river-life.png` 里的位置，游戏和测试都读它 | 手画，跟 `river-life.png` 一起算出来 | `scripts/art/riverlife.py` |
| `snowman.png` | J43 河边街雪天堆的雪人，一步一张：一个大雪球、放上脑袋、安上煤块眼睛胡萝卜鼻子和树枝手、围上红围巾。四张一样大，脚都在底边正中 | 手画 | `scripts/art/snowman.py` |
| `snowman.json` | J43 雪人每一步在 `snowman.png` 里的位置，游戏和测试都读它 | 手画，跟 `snowman.png` 一起算出来 | `scripts/art/snowman.py` |
| `flowers.png` | J12 花店花架上的花：十九种花各三个样子（花苞、开着、快谢了），插在蓝花瓶里。还有只剩水的空花瓶、柜台上的小卡片和墙上的四种花卡。J38 加了节日订单：钉在墙上的一张窄白单子，和工作台上叠着的一小摞 | 手画 | `scripts/art/flowers.py` |
| `flowers.json` | J12 每样东西在 `flowers.png` 里的位置，游戏和测试都读它 | 手画，跟 `flowers.png` 一起算出来 | `scripts/art/flowers.py` |
| `tower.png` | J6 老钟楼修的六个样子：停着、搭架子、换屋顶、拆架子擦钟面、装指针挂钟修门、修好亮灯。第七帧是天黑后亮的灯串和门边灯。指针不在图里，街上照着店里的钟画 | 手画 | `scripts/art/tower.py` |
| `tower.json` | J6 钟楼每帧多大、各帧叫什么、钟面在哪儿，街上画指针时读它 | 手画，跟 `tower.png` 一起算出来 | `scripts/art/tower.py` |
| `globe.png` | J26 书店墙角的地球仪转一圈，八帧。外框、铜圈和底座不动，只有海和陆地一格格往一边挪，亮的一面留在原处 | Modern Interiors：`5_Classroom_and_library` 的地球仪，同 `bookshop.png`。转的帧由脚本从它算出来 | `scripts/art/globe.py` |
| `hedgehog.png` | J27 花店的刺猬刺球，朝左：走路四帧，低头吃两帧，缩成刺团三帧 | 手画 | `scripts/art/riverpets.py` |
| `tortoise.png` | J27 书店的老乌龟老墨，朝左：走路四帧，缩在壳里一帧，探头两帧，冬天睡在铺稻草的木箱里一帧 | 手画 | `scripts/art/riverpets.py` |
| `bouquet.png` | J28 自己插的一束花：每样花一枝，开着的和快谢的各一帧，还有玻璃瓶、陶壶、小蓝罐三个瓶子。花头跟花架上的一样。J32 加了一小束纸包的花，芳姐送花时抱着 | 手画 | `scripts/art/bouquet.py` |
| `bouquet.json` | J28 每枝花、每个瓶子在 `bouquet.png` 里的位置，游戏和测试都照这个读 | 手画，跟 `bouquet.png` 一起算出来 | `scripts/art/bouquet.py` |
| `pressed.png` | J40 镇志压花那一页的干花：每种花开着的那一枝压平，颜色褪浅往纸色靠，贴在一小张纸上，上面一条胶带 | 手画，从 `bouquet.png` 压出来 | `scripts/art/pressed.py` |
| `pressed.json` | J40 每种干花在 `pressed.png` 里的位置，镇志照这个读 | 手画，跟 `pressed.png` 一起算出来 | `scripts/art/pressed.py` |
| `library-card.png` | J41 书店的借书卡：一张牛皮纸卡片，画着横线和日期那一栏，插在小纸袋里，纸袋上盖着书店的红章 | 手画 | `scripts/art/libcard.py` |
| `oldmap.png` | J29 简伯的老地图，钟楼还在走的时候：泛黄的纸，第一条街七间房、运河、河上的渡船、对岸的渡口茶棚、钟楼和钟表铺，角上一个指北针。四乘三切成十二片拼。旁边是挂在书店墙上的小画框 | 手画 | `scripts/art/oldmap.py` |
| `oldmap.json` | J29 整张地图和墙上画框在 `oldmap.png` 里的位置，游戏和测试都照这个读 | 手画，跟 `oldmap.png` 一起算出来 | `scripts/art/oldmap.py` |
| `ride.png` | J30 坐船时看见的对岸，一长条：石头河堤上是两条街各家的后墙，从柳树、咖啡馆一直到书店、码头和芦苇。傍晚的窗灯单独一层。还有老人划船的两帧和近岸的芦苇 | 手画 | `scripts/art/ride.py` |
| `ride.json` | J30 每帧在 `ride.png` 里的位置，还有每间店后墙在对岸的哪一段，老人说话照这个算 | 手画，跟 `ride.png` 一起算出来 | `scripts/art/ride.py` |
| `belfry.png` | J17 钟楼里面，三层叠起来：顶上是钟室，屋顶底下、左边带百叶的拱窗、挂钟的木梁、右边钟面的背面；中间是机芯的铁架和圆窗；底下是门、窄窗、沿左墙上去的楼梯和墙角的木箱。跟着钟楼修的六个样子各画一帧，后一个在前一个上面接着修。还有天黑后的灯串一层，三个齿轮各转四格，黄铜和生锈两种，摆锤两种，一口钟。素材包里没有（Q-J7） | 手画 | `scripts/art/belfry.py` |
| `door-signs.png` | J18 店门口立在小杆上的营业牌，四帧：开着画太阳，午休画冒热气的碗，关门画月亮，歇业画一个 Z。只用图，中英文共用一张。素材包里没有 | 手画 | `scripts/art/doorsigns.py` |
| `market.png` | J19 桥上夜市的四个摊子：灯笼、糖画、旧书、花。每个摊子分两层，后面是柱子和条纹棚子，前面是柜台和货，看摊的街坊站在中间。还有四样能带回家的小东西：纸灯笼、糖画小鸟、小书、小瓶里一枝花。素材包里没有 | 手画 | `scripts/art/market.py` |
| `belfry.json` | J17 每帧在 `belfry.png` 里的位置，齿轮、摆锤、钟和钟面在哪儿，还有每样能点的东西在哪一层的哪一块 | 手画，跟 `belfry.png` 一起算出来 | `scripts/art/belfry.py` |
| `fish.png` | J31 码头上钓得到的八种鱼，侧着身子头朝左：鲫鱼、白条、鲤鱼、泥鳅、鲶鱼、鲈鱼、鳜鱼和金鲤。还有红白浮漂浮着、点一下、沉下去三个样子 | 手画 | `scripts/art/fish.py` |
| `fish.json` | J31 每条鱼和浮漂在 `fish.png` 里的位置，游戏和测试都照这个读 | 手画，跟 `fish.png` 一起算出来 | `scripts/art/fish.py` |
| `guestbook.png` | J47 店里柜台上摊开的留言簿，深红布面，两页米白纸上有几行字，一支笔斜放在右页上 | 手画 | `scripts/art/guestbook.py` |
| `clinic.png` | 诊所（见 `docs/clinic.md`）：桌子和登记本、翻开的大书、药柜、诊床和血压计、墙上的人体图和看病的本子 | 墙、地、窗、黑板从邮局和书店的成品图上取，再改颜色；家具手画 | `scripts/art/clinic.py` |
| `clinic-room.png` | 诊所空着的屋子，人体图和看病的本子在墙上 | 墙、地、窗从成品图上取，家具手画 | `scripts/art/clinic.py` |
| `clinic-pieces.png` | 诊所里的家具，一件一件从上到下排 | 墙、地、窗从成品图上取，家具手画 | `scripts/art/clinic.py` |
| `clinician.png` | 诊所里的人，占位：小哲那张人物图换了衣服和头发的颜色 | 从成品图改色，没有另外手画 | `scripts/art/clinic.py` |
| `school.png` | 学堂：老师的桌子、课本和地球仪、卡片柜、两张课桌、墙上的长黑板、成绩册、记分牌和签筒 | 墙、窗、小黑板从邮局和书店的成品图上取，再改颜色；家具手画 | `scripts/art/school.py` |
| `school-room.png` | 学堂空着的屋子，长黑板、成绩册和记分牌在墙上 | 墙、地、窗从成品图上取，墙上的东西手画 | `scripts/art/school.py` |
| `school-pieces.png` | 学堂里的家具，一件一件从上到下排 | 家具手画，绿植、灯和椅子用邮局的 | `scripts/art/school.py` |
| `teacher.png` | 学堂里的人，占位：芳姐那张人物图换了衣服和头发的颜色 | 从成品图改色，没有另外手画 | `scripts/art/school.py` |
| `countinghouse.png` | 账房：桌子和绿罩灯、大算盘、账本柜和保险箱、货箱和秤、墙上的告示板、预订本、钟和工时卡 | 墙、窗、小黑板从邮局和书店的成品图上取，再改颜色；家具手画 | `scripts/art/counting.py` |
| `countinghouse-room.png` | 账房空着的屋子，告示板、预订本和工时卡在墙上 | 墙、地、窗从成品图上取，墙上的东西手画 | `scripts/art/counting.py` |
| `countinghouse-pieces.png` | 账房里的家具，一件一件从上到下排 | 家具手画，绿植、灯和椅子用邮局的 | `scripts/art/counting.py` |
| `accountant.png` | 账房里的人，占位：阿千那张人物图换了头发的颜色 | 从成品图改色，没有另外手画 | `scripts/art/counting.py` |
| `rooms-decor.png` | 诊所、学堂、账房的节日装饰和四季的花瓶，一间一行 | 圣诞树、袜子和南瓜从邮局那一行的成品上取；边桌、小卡片、橘子手画，灯笼、粽子和月饼用 `decor.py` 手画的 | `scripts/art/festive.py` |
