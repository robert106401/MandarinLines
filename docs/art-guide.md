# 单词配图指南（给 Codex 和其他出图工具）

App 里每个生词都配一张图。现在有两套：代码画的卡通 SVG（`src/components/scenes/*.tsx`，界面上叫 Cartoon，覆盖 HSK 1–4 和三条专线，HSK 5–6 只有 8 张，**永久保留**）和插画图片（`assets/art/words/`，界面上叫 Illustrations，HSK 1–4、专线和 HSK 5–6 的具体词共 2,777 张）。标准和夜间主题的学生在 Me › Appearance › Word pictures 里选用哪一套，默认是插画；Kids 主题固定用卡通（[design-system.md §3.4](design-system.md)）。选的那一套没有这个词时用另一套，两套都没有就不放图。这份指南说的是怎么添加插画图片。网页、iPhone、Android 是同一套代码，同一张图三端通用。

出图的人（或 Codex）**只需要碰三样东西**：`assets/art/words/` 里的图片、自动生成的 `src/art/wordImages.web.ts` 和 `src/art/wordImages.ts`、`docs/art-list.csv`。不要改界面、内容或别的代码。

## 1. 先看清单：`docs/art-list.csv`

清单列出全部需要配图的词，一行一个，按课程顺序（HSK 1 第 1 单元在最前）。用表格软件或 `grep` 都能看。

| 列 | 意思 |
| --- | --- |
| `file` | 图片文件名，**必须一字不差**，例如 `zou-lu-walk.webp` |
| `word` / `pinyin` / `english` | 这个词和它的意思。画的是**这个意思**（多义词只画这一个义项） |
| `level` | HSK 级别（专线场景词是所在单元的级别） |
| `unit` | 第一次教这个词的单元，如 `hsk1-u3`、`life-eat-noodles`；空的是只在考试里出现的图 |
| `priority` | `core`：HSK 1–4 和生活/职场/留学专线，App 一定要有图；`optional`：HSK 5–6，大多是抽象词，有图更好，没有就显示汉字卡 |
| `status` | 现在学生看到的：`image`（已换成图片）、`svg`（代码画的图）、`hanzi-card`（没有图，只显示汉字） |
| `svg_source` | 现在那张 SVG 在哪个文件第几行，打开就能看到原来画了什么 |
| `svg_parts` | 那张 SVG 用到的部件（`Walker` 行人、`Bus` 公交车、`RinaArt` 主角 Rina……），帮助快速理解原图构图 |

还没换的词：`npm run art:missing`，按单元列出。

文件名是固定的：`data/art-ids.json` 记录每个词的文件名，只增不改。词以后改了释义，文件名也不变。**不要手改这个文件。**

## 2. 图片规格

**12-16 Hui 定**：单词插画仍全部打包。改用 400×300 WebP q70 后，App 包中 2,777 张单词插画的总占用从约 45 MB 降至约 25 MB（按 1,024² 字节折算）。显示宽度约 200 点时，2 倍屏上仍清楚。

| 项目 | 要求 | 原因 |
| --- | --- | --- |
| 格式 | WebP（`.webp`） | 三端都支持，体积最小 |
| 尺寸 | **400 × 300 像素**，横版 4:3 | App 里图最大显示约 200 点宽，2 倍屏清晰；再大只是多占空间和流量 |
| 体积 | **每张不超过 23 KB**（23,552 字节），质量 70，编码 effort 5 | 本批中位数 9,252 字节，最大 22,848 字节，上限向上取整到整 KB。超限时 `art:sync` 和 `check:content` 都会报错 |
| 背景 | 画满整张，不透明，不要白边 | App 会把四角裁成圆角（约 4%），重要内容离边缘至少 18 px |
| 文字 | 图里**不要放文字**（汉字、拼音、英文都不要） | 题目常常是“看图选词”，图里有字等于给答案；而且要同时服务英文和印尼文用户 |

转换示例（使用已安装 Sharp 的环境，输入为横版 4:3 原图，按 Lanczos3 缩放）：

```js
const sharp = require('sharp');
sharp('原图.png')
  .resize(400, 300, { kernel: sharp.kernel.lanczos3 })
  .webp({ quality: 70, effort: 5 })
  .toFile('assets/art/words/zou-lu-walk.webp');
```

## 3. 风格要求

产品面向东南亚（印尼优先）的成年中文学习者：大学生、求职者、上班族。产品负责人 Hui 的明确要求：

- **成熟、不幼稚、不卡哇伊。** 不要大头小身子、豆豆眼、腮红、星星闪光、Q 版动物。人物用成人比例。
- **他已经否定过两种**：代码画的扁平图标风（“乖乖的”），代码画的编辑插画风。也就是说，要的是真正的插画质感，不是图标。
- 全套图**风格统一**：同一种画法、同一套配色和光线，同一个人物每次长得一样。
- 人物和场景贴近目标用户：东南亚和中国的城市生活、校园、办公室、工厂、门店；可以有戴头巾的女性（主角 Rina 来自印尼，戴头巾）。不要只画中国大陆街景，也不要刻板印象。
- 一张图只表达一个意思，主体清楚、背景简洁，小尺寸（约 100 点宽）也能一眼看懂。
- 抽象词（“的”“已经”“因为”）不硬画物件：画一个能体现这个意思的小场景；实在画不出来的 `optional` 词可以跳过。

**定稿风格：现代编辑插画**（12-15 Hui 选定）：干净大色块、简洁形体、轻微纸张颗粒、少量柔和阴影，不要油画笔触；配色克制，全套同一色板。样张见 PR #198。

**先出样张再全量。** 第一批只画 HSK 1 第 1 单元（`unit` 列为 `hsk1-u1` 的 28 张），开 PR 给 Hui 看，他认可风格后再按单元批量画。换新风格时同样先出一个单元的样张。人物设定（Rina、王老师等）见 `docs/story-bible.md`。

## 4. 放图和提交

1. 图片放进 `assets/art/words/`，文件名用清单里的 `file`。
2. 运行 `npm run art:sync`：它检查每张图的格式、尺寸、体积，重新生成 `src/art/wordImages.web.ts`（网页）、`src/art/wordImages.ts`（手机 App）和清单。
3. 运行 `npm run check:content`：必须全部通过。最后几行会写每个级别已经有多少张图。
4. 提交图片和这两个自动生成的文件，开 PR。一个 PR 放一批（比如一个单元或一个级别），别把几千张图塞进一个 PR。

`check:content` 会因为这些情况失败：

- 图片不是 WebP、不是 400×300、超过 23 KB；
- 文件名对不上任何词（拼错了，或者不在清单里）；
- 加了或删了图片但没跑 `npm run art:sync`。

还没画的图**不会**让检查失败，只会计数。

## 5. 工作原理（给维护代码的人）

- `WordPicture`（`src/components/pictures.tsx`）看学生的选择（`src/appearance/pictureStyle.ts`，存在本机）：选插画且 `WORD_IMAGES` 里有图就显示图片，否则画原来的 SVG；两套都没有时由调用处决定不放图（`hasPicture`），不再显示重复的汉字卡（只有图片没有 SVG 的词，两套都显示图片）。图片加载失败（比如离线单文件版没有图片文件）也会自动退回 SVG。Appearance 里的切换要等仓库里至少有一张插画才出现。
- `WORD_IMAGES` 由 `scripts/art.ts` 生成，不要手改。网页版 `src/art/wordImages.web.ts` 用静态 `require`，图片打进网页构建。手机 App 版 `src/art/wordImages.ts` 写的是图片在 mandarinlines.com 上的地址（网页构建按文件内容 md5 命名，所以重画的图地址也会变），App 联网按需加载，不打进更新包：Expo 一次 OTA 更新每个平台最多 1,000 个文件（12-16 插图涨到 2,827 张后发不出去，Hui 选联网加载）。所以新图要先随网页上线，手机才看得到；加载失败时显示 SVG 或汉字卡。
- 新课加了新词时，`check:content` 只会提示 `data/art-ids.json`、`docs/art-list.csv` 过时，不报错；谁先跑 `npm run art:sync` 都行。
- 以后若要给徽章、庆祝画面、人物头像也换图片，可以照同样的方式加一个文件夹和注册表。

## 6. 徽章图片

Me 页的成就徽章也可以用图片（12-15 Hui 认可了 PR #200 的样张方向）。徽章图片没有两套可选：有图就用图，没图照旧画代码版印章。

- 放在 `assets/art/badges/`，每个徽章两张：`<id>.webp`（已获得）和 `<id>-locked.webp`（未获得，灰暗加锁）。`id` 见 `src/state/achievements.ts` 的 `BADGES`。
- 规格：**256 × 256**，WebP，背景透明，每张 **≤ 12 KB**。
- 两张都在才会生效；跑 `npm run art:sync` 生成 `src/art/badgeImages.ts`，再跑 `npm run check:content`。
