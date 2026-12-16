# 帷幕之间　／　从纸页到小剧场

思扬读书会 · 2026 年 12 月 19 日 · 图书馆二楼

## 一道弧线，两个人

入场做过三个手机比例的构图实验。第一幅将题字错开一字，幕布的下沿垂到两个人中间。第二幅让一束斜光切穿蓝色背景，书名直排。第三幅把四个字拆到眼睛的两侧。第一幅里，手指顺着幕布拉开，先看见舞台的空处，才等到身份出现。这一小段等待最接近第一本书，于是保留它作为入口。另两幅的光束与眼睛留给身份和抽卡。

观察 [康定斯基的《点、线、面》](https://www.bauhaus.de/en/research/publications/bauhausbuecher-9-wassily-kandinsky-point-and-line-to-plane/) 和马列维奇的 [《白上之白》](https://www.moma.org/collection/works/80385) 时，最有用的比较是边缘。画中方形上端几乎抵住边界，下端却空出一截。这里用幕布厚重的右缘压住题字，人物脚下只留一线蓝。到落幕，人物离场，同一片天色里留下一个空圆。

## 翻页的速度

[李西茨基 1923 年的排印短文](https://www.readingdesign.org/topography-of-typography) 把读者看到的连续页面看成一个整体。[《为了声音》馆藏](https://www.loc.gov/item/2021666585/) 的侧边索引有实际的朗诵用途。在手机上，目录选项的右沿对齐，左边依标题长短留出不同的空隙。书页可以横向翻，竖排分享者是每页的定位点。点封面，书影放大，读者进入文字。

[莫霍利－纳吉《绘画、摄影、电影》的内页](https://exhibitions.letterformarchive.org/bauhaus/walkthroughs/typophoto-in-moholy-nagy-s-painting-photography-film) 中，第 38–39 页的空页、圆点、竖线和第 116–119 页密集的分镜构成两种速度。这里将抽卡压在一把扇形的密集折页里，揭晓时只留下单幅。书目也用两种速度。《等待戈多》的两把空椅子对着一条倾斜的地平线，《红与黑》的阶梯向上，人物望向阶梯之外。

[《新字体排印》展](https://www.moma.org/calendar/exhibitions/1013)、[未来主义的自由文字](https://www.moma.org/collection/works/31450/)、[罗德琴科的诗集](https://www.moma.org/collection/works/16455)、[立体主义剪贴](https://www.metmuseum.org/art/collection/search/488476) 与[风格派图录](https://assets.moma.org/documents/moma_catalogue_1798_300159061.pdf) 提供了几种处理方向和重叠的方法。方向变化集中在图像和短标题。议程、口令、投稿一律正排，人的声音要比版式更清楚。

## 手指与实际操作

- 初次进入可点按或向右拉幕。点选任一卡背、向上抽出或按文字入口，都向同一抽取接口请求身份。揭晓按原牌的屏幕坐标移动，身份由服务端给出。
- 目录按顺序逐项移入。打开书影和身份时使用 [View Transitions](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using) 共享图像。旧浏览器使用常规 DOM 更新和可选的 Web Animations，系统开启减少动态效果后直接切换。手势保留[可点击的等效入口](https://www.w3.org/TR/WCAG22/#dragging-movements)。
- 信纸送出后收为信封，收到的文字从引号下展开。主持人通过弧线上移动的红点读剩余时间。调度、名单、清空操作按需[逐层展开](https://www.nngroup.com/articles/progressive-disclosure/)。
- 复看手机截图后，移开跨越幕缘的目录字样，下调身份斜面的上边界，让竖排文字停在单色区。另为短屏收窄字距，检查露出的每张牌能否点到。

排印与使用层面的延伸阅读包括 [Munari《Design as Art》](https://www.penguin.co.uk/books/19371/design-as-art-by-bruno-munari/9780141035819)、[Lupton《Thinking with Type》](https://thinkingwithtype.com/)、[Lupton 与 Phillips《Graphic Design: The New Basics》](https://catdir.loc.gov/catdir/toc/ecip0725/2007033805.html)、[Müller-Brockmann 的网格系统](https://niggli.ch/en/products/rastersysteme-fur-die-visuelle-gestaltung)、[《Vision in Motion》视觉书研究](https://real-j.mtak.hu/22411/1/Disegno_2021_1-2_FULL.pdf#page=102) 和[包豪斯丛书索引](https://www.bauhaus-bookshelf.org/bauhaus-books_1925-1933-for-download)中的《非客观的世界》。

## 图像、字体与文本

| 资源 | 来源和处理 |
| --- | --- |
| godot.webp、red-black.webp | 思扬读书会「帷幕之间」手机端原版艺术素材包中的两张活动书影。原 WebP 文件与原比例，分别为 615 × 888、620 × 887 |
| role-1.webp 至 role-5.webp | 同一素材包，五幅 350 × 484 身份卡。顺序与活动章程发布版一致 |
| 题字、图文与议程 | 活动章程发布版及本仓库原有分享者介绍、问题和交流提示 |
| 舞台、人物、幕布、视线、卡背、信封、计时标尺 | 本项目绘制的内联 SVG，见 [prints.js](../static/prints.js)。ink.png 为局部重复的单色颗粒 |
| 标题字 | [Noto Serif CJK SC Bold](https://github.com/notofonts/noto-cjk) 的本地 WOFF2 字形子集，见 [SIL OFL 1.1](../static/type/OFL.txt)。正文采用本机字体，计时数字采用衬线字体 |

馆藏图像只用于构图研究。网页资源随站点一起交付。
