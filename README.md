# 拾光 · 个人收藏馆

一个只给自己看的地方：喜欢的歌、画过的图、写过的字，以及以后想往里加的任意一类东西。

**技术栈**：Astro 7（静态输出）· 原生 CSS 变量 · Content Collections（zod 校验）· View Transitions

---

## 快速开始

```bash
npm run dev      # 开发服务器，默认 http://localhost:4321
npm run build    # 构建到 dist/
npm run preview  # 预览构建产物
```

> 本机注意：`node.exe` 在 `C:\Program Files\nodejs`，但用户 PATH 里那个旧目录只有裸 node.exe。
> 如果 `npm` 命令找不到，用完整路径 `C:\Program Files\nodejs\npm.cmd`，或把 `C:\Program Files\nodejs` 提到 PATH 前面。
> 另外 PowerShell 执行策略禁止 `npm.ps1`，所以要用 `npm.cmd`。

## 自测

```bash
node scripts/smoke.mjs                 # 交互冒烟测试，38 项断言（主题/播放器/队列/灯箱/筛选/搜索/目录/404/RSS）
node scripts/measure.mjs <url> <w> <h>  # 布局体检：横向溢出、控制台报错、DOM 计数
node scripts/shot-theme.mjs <url> light out.png  # 按主题截图
python scripts/generate-assets.py      # 重新生成占位图与音频
```

`smoke.mjs` 需要 `npm run preview` 已经在跑。它输出 PASS/FAIL，有失败时退出码为 1。

---

## 目录结构

```
src/
  site.config.ts          站点身份：站名、标语、简介、作者、社交链接
  content.config.ts       自动发现各模块的 schema，生成同名内容集合
  lib/
    assets.ts             按文件名索引 src/assets 下的图片
    content.ts            取内容、排序、格式化日期、收集标签
    schema.ts             所有模块共用的字段（date/tags/note/draft）
  modules/                ★ 一类收藏 = 一个目录
    registry.ts           自动发现模块、生成路由与导航
    music/    听的        index.ts + schema.ts + List + Detail
    gallery/  看的        index.ts + schema.ts + List + Detail
    articles/ 写的        index.ts + schema.ts + List + Detail
    movies/   看的片      index.ts + schema.ts + List + Detail
  content/                内容本体，每个模块一个目录，全部是 Markdown
  layouts/Base.astro      head、主题初始化、顶栏、页脚、播放器、入场动画
  components/             Header / Footer / MusicPlayer
  pages/
    index.astro           首页：遍历注册表拼出各区块
    [...module]/index.astro   列表页，按模块自动生成
    [...module]/[...slug].astro 详情页，按条目自动生成
    about.astro  404.astro  rss.xml.ts
  styles/global.css       设计系统（色板、字号、间距、全部组件样式）
public/audio/             音频文件
src/assets/               图片源文件（构建时转 WebP）
```

---

## 怎么加一类新收藏

以"书单"为例，**不需要修改任何已有文件**：

1. 建 `src/modules/books/`，放四个文件：
   - `index.ts`：导出 `ModuleMeta`（slug 必须与目录名一致）
   - `schema.ts`：导出 `schema`（zod 对象，通常展开 `shared`）
   - `List.astro`、`Detail.astro`：接收 `items` / `entry`，自己决定长什么样
2. 建 `src/content/books/`，放 Markdown。

然后就结束了 —— 集合、路由 `/books/`、详情页、导航项、首页区块、sitemap 全部自动出现。

**验证它确实生效**：`npm run build`，看构建输出里有没有多出 `/books/`。

> `movies` 模块就是照这个流程加的，加完之后 `git diff` 里没有一行改动已有文件。

### 模块元数据字段

| 字段 | 说明 |
|---|---|
| `slug` | URL 段，必须等于目录名，否则构建直接报错 |
| `title` / `subtitle` | 导航与列表页标题 |
| `glyph` | 标题前的单字符图标 |
| `order` | 排序，小的在前 |
| `nav` | 是否进主导航 |
| `homepage` / `homepageLimit` | 是否上首页、最多几条 |
| `empty` | 没有内容时显示的话 |

### 临时关掉一类收藏

把 `index.ts` 里的 `nav` 和 `homepage` 设成 `false`，或直接删掉整个模块目录。
内容仍保留在 `src/content/` 里，随时可以恢复。

---

## 内容字段（frontmatter）

所有模块都支持：

| 字段 | 类型 | 说明 |
|---|---|---|
| `title` | string | 必填 |
| `date` | date | 必填，`YYYY-MM-DD`，用于排序 |
| `tags` | string[] | 筛选与显示 |
| `note` | string | 为什么喜欢它，详情页会单独强调 |
| `draft` | boolean | `true` 则不出现在任何页面 |

各模块额外字段：

- **articles**：`description`（列表摘要）、`cover`（正文顶部封面图）
- **music**：`artist`、`audio`（`public/audio/` 下的文件名）、`cover`、`duration`（秒）
- **gallery**：`images`（数组，可多张）、`medium`、`year`
- **movies**：`director`、`year`、`poster`、`rating`（0–10）

图片只写**文件名**（如 `cover-night.jpg`），`src/lib/assets.ts` 会自动在 `src/assets/` 下找。
找不到会在构建日志里给出警告并跳过，不会中断构建。

---

## 换成自己的内容

| 想改什么 | 改哪里 |
|---|---|
| 站名、标语、简介、联系方式 | `src/site.config.ts` |
| 配色、字号、圆角 | `src/styles/global.css` 顶部的 CSS 变量 |
| 默认暗色还是浅色 | `Base.astro` 里的主题初始化脚本 |
| 导航顺序 | 各模块 `index.ts` 的 `order` |
| 首页标题文案 | `src/pages/index.astro` 的 hero 区域 |
| 占位图与音频 | 直接替换 `src/assets/`、`public/audio/` 下的文件，文件名保持一致 |

---

## 设计约定

- **每页只留一个主角动效**。首页是背景光晕，音乐是频谱，图画是 hover 放大，全局是页面转场。
- **动效必须可关**。`prefers-reduced-motion` 下全部禁用；无 JS 时 `.reveal` 不隐藏内容。
- **图片定死宽高比**，避免 CLS；一律走 Astro `<Image>`，构建期转 WebP 并生成多尺寸。
- **动画只在可见时运行**：频谱在暂停时立刻取消 `requestAnimationFrame`。

## 交互

| 功能 | 位置 | 实现方式 |
|---|---|---|
| 标签筛选 | 各列表页 | 纯前端过滤 `[data-tags]`，不重新请求；详情页的标签可点，跳到列表页并自动选中 |
| 站内搜索 | `/search/` | 构建时把索引内联进页面，前端实时过滤；多词按“都要命中” |
| 播放队列 | 底部播放器 | 点歌时抓取所在列表做快照，支持上一首/下一首、播完自动接下一首 |
| 跨页播放 | 全局 | `transition:persist` + 播放列表快照，切页面不中断 |
| 目录高亮 | 文章详情 | 滚动时比对标题位置，反查目录项 |

所有交互的都是**客户端导航友好**的：监听器挂在 `document` 上并用 `astro:page-load` 重建，
所以 ClientRouter 换页后不需要重新绑定，也不会重复绑定。

## 性能现状（构建产物实测）

| 指标 | 数值 |
|---|---|
| 客户端 JS 总量 | 约 21KB（路由 16.3KB + 内联脚本 ~5KB） |
| 首页 HTML | 23.5KB |
| 搜索页 HTML（含全站索引） | 12.2KB |
| 图片 | 构建期转 WebP，占位图 240KB → 55–98KB |
| 页面数 | 20 |

## 还没做

- 搜索结果里高亮命中的关键词（现在只列结果，不标亮）
- 搜索索引超过几百条时要改成独立 JSON 懒加载（现在是内联）
- 播放器的进度条拖拽有，但没有显示时间
- 标签筛选不写进 URL（刷新后选择会丢，只有从详情页跳过来时带 `?tag=`）
- 部署配置（按你的要求，先不管上线）
