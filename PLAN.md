# 个人收藏馆建站规划 v2

> 编制时间：2026-11-02　工作目录：`D:\个人网站项目`（当前为空）
> 定位已明确：**为自己而做**，陈列喜欢的歌曲、文章、图画；要有出色的动画与 UI；**模块化/插件化**，方便随时增删内容类型。
> 本文是流程规划，不含代码。拍板后按第 7 节执行。

---

## 0. 一页结论

| 项 | 结论 |
|---|---|
| 站点性质 | 个人陈列馆（Gallery / Cabinet），不是博客，**内容优先、氛围优先** |
| 技术路线 | **Astro 5 + 模块注册表**：内容用 Markdown/MDX，页面由模块自动生成 |
| 动效方案 | Astro View Transitions（页面转场）+ Motion（微交互，~5KB）+ 手写 CSS 动画；GSAP 只在单页按需动态加载 |
| 模块（首批） | `music` 歌曲 / `gallery` 图画 / `articles` 文章，三类并列，加新类型 = 新建一个目录 + 注册一行 |
| 国内访问 | 备案优先 → 主站 **EdgeOne Pages（腾讯云）**，海外备用 Cloudflare Pages |
| 工期 | **v1 上线 ≈ 10 个工作日（约 11/13）**；备案 1–20 工作日并行等 |
| 首年成本 | 域名 60–90 元 + 可选对象存储 0–50 元，其余 0 元 |
| 硬性前置 | 本机**没有 npm**（只有裸 `node.exe`），必须先补 Node 环境 |

一句话：**用"模块注册表 + 内容集合"把三类收藏做成可插拔的抽屉，用一层轻量动效把它们串起来，两周内上线，之后加一类新收藏只需要写一个目录。**

---

## 1. 现场勘查（本机现状）

| 项 | 实测状态 | 影响 | 对策 |
|---|---|---|---|
| `D:\个人网站项目` | 空目录 | 从零开始 | 直接作项目根 |
| Node.js | `v22.22.2`，`%LOCALAPPDATA%\Programs\nodejs\node.exe`，**目录里只有 node.exe，无 npm/pnpm/corepack** | 无法 `npm create astro` | `winget install --id OpenJS.NodeJS.LTS -e`（winget 实测可用，源版本 26.13.0） |
| Git | `2.56.0` 在 PATH；`bash` 不在 PATH（`C:\Program Files\Git\bin\bash.exe` 存在） | 提交前须配身份 | `git config --global user.name/user.email` |
| winget | 可用 | 能装 Node / Hugo | 见上 |
| npm 镜像 | `registry.npmmirror.com` 返回 200 | 国内装包可行 | `npm config set registry https://registry.npmmirror.com` |
| Hugo | 未安装 | 备选才需要 | 不走 Hugo 路线（模板语法不适合做重交互） |
| Python | 只有 WindowsApps 占位 stub | 别指望跑脚本 | 脚本一律用 Node |

> **唯一技术阻塞项**：补 Node 环境，约 10 分钟。

---

## 2. 技术选型（针对"动画 + 可插拔"重新评估）

| 维度 | Astro 5 | Next.js 16 | Nuxt 4 | 纯手写 Vite+Vanilla |
|---|---|---|---|---|
| 动画自由度 | 高（就是 HTML/CSS/JS，无框架约束） | 高但 RSC 边界会挡手 | 高 | 最高 |
| 首屏 JS | 0 起步，按需加 | 数十~数百 KB | 中 | 0 |
| 页面转场 | 内置 View Transitions API，几行配置 | 需自己接 | 需自己接 | 手写 |
| 内容建模 | Content Collections + zod schema 强校验 | 需要 CMS 或手写 | 类似 | 无 |
| 模块化/插件化 | **天然**：文件路由 + 注册表，加类型只加目录 | 中（要写路由约定） | 中 | 要自己造 |
| 学习成本 | 低（HTML 超集） | 高 | 中 | 低但重复劳动多 |

**结论：Astro 5。** 核心理由是第 5 条——你要的"模块化、便于修改"，Astro 的文件系统路由 + Content Collections 天然就是这个形状；框架越"重"，加一个内容类型的成本越高。

配套：

| 用途 | 选择 | 说明 |
|---|---|---|
| 样式 | 原生 CSS + CSS 变量 + 少量 `@layer` | 页面少，少一层构建依赖；需要时再上 Tailwind 4 |
| 内容 | Markdown/MDX + Content Collections（zod 校验） | 加字段写错会构建失败，不会静默出错 |
| 图片 | Astro `<Image>`（自动 WebP/AVIF + 多尺寸） | 图画模块的性能命脉 |
| 动画 | `motion`（原 Framer Motion 的 vanilla 版，~5KB）+ CSS + View Transitions | 复杂时间线才引 GSAP，且**动态 import 到单页** |
| 音频 | 原生 `<audio>` + Web Audio 分析（可选做波纹） | 常驻 mini player，跨页保持播放 |
| RSS/sitemap | `@astrojs/rss` / `@astrojs/sitemap` | 两行配置 |
| 统计 | Cloudflare Web Analytics / EdgeOne 自带 | 不引第三方追踪 |

---

## 3. 模块化架构（这是整套方案的核心）

### 3.1 目录形状

```
src/
  site.config.ts              # 全站开关：站名、标语、导航顺序、主题色、社交链接
  modules/
    registry.ts               # ★ 模块注册表：加一类收藏 = 这里加一行
    articles/
      index.ts                # 模块元数据（slug/标题/图标/排序/是否在导航显示）
      schema.ts               # 该类型的 frontmatter 规则
      List.astro  Card.astro  Detail.astro
    music/
      index.ts  schema.ts
      List.astro  Card.astro  Detail.astro
      Player.astro            # 常驻播放器（跨页保持）
    gallery/
      index.ts  schema.ts
      List.astro  Card.astro  Detail.astro
      Lightbox.astro          # 灯箱
  content/
    articles/*.md             # 三类内容各自独立目录
    music/*.md
    gallery/*.md
  layouts/Base.astro
  components/ui/              # 按钮、标签、分隔线等原子组件
  pages/
    index.astro               # 首页：是三个模块的拼贴
    [...module]/index.astro   # 由注册表自动生成 /music、/gallery、/articles
    [...module]/[...slug].astro
    rss.xml.ts  sitemap 由集成生成  404.astro
public/
```

**"插件化"的兑现方式**：新增一类收藏（比如"电影""书单"）只需要三步——
1. `src/modules/movies/` 建目录，写 `index.ts + schema.ts + 三个组件`；
2. `src/content/movies/*.md` 放内容；
3. 在 `registry.ts` 加一行。
路由、导航、首页区块、RSS 全部自动出现，不动任何已有页面。

### 3.2 模块元数据长什么样（示意，非代码）

```
{ slug: "music", title: "听的", icon: "♪", order: 2,
  nav: true, homepage: { show: true, limit: 5 },
  schema: musicSchema }
```

> 关键设计：**元数据驱动**。首页不写死"歌曲区/图画区/文章区"，而是遍历注册表里 `homepage.show === true` 的模块。这样以后关掉某类，或换顺序，只改配置。

### 3.3 三类内容的字段（首批 schema）

| 模块 | frontmatter 字段 | 说明 |
|---|---|---|
| `music` | title / artist / cover / audio / duration / tags / date / note | `audio` 指向本地文件或外链；`note` 是你为什么喜欢（一句话） |
| `gallery` | title / images[] / year / medium / tags / date / note | 支持多图；`medium` 如"数位/水彩/AI" |
| `articles` | title / description / date / tags / draft / cover? | 长文，MD 正文 |

统一约定：`date`（排序）、`tags`（筛选）、`draft`（草稿不上线）、`note`（你的私人注解，这是"为自己而做"的灵魂，别省）。

---

## 4. 动效与 UI 方案

目标：**优雅、有质感、但不拖慢**。个人站翻车通常不是不够炫，是炫到卡。

### 4.1 三层动效预算

| 层 | 手段 | 成本 | 用在哪 |
|---|---|---|---|
| L1 页面转场 | Astro `<ClientRouter />`（View Transitions API） | 几乎 0 | 所有页面跳转，共享元素（卡片图→详情大图）自动过渡 |
| L2 微交互 | CSS `transition` / `@keyframes` + `motion`（~5KB） | 小 | hover、入场淡入、播放器状态、灯箱开合 |
| L3 主角动效 | 每个模块最多 1 个"记忆点" | 中 | 音乐页声波可视化 / 图画页滚动视差 / 首页 Hero |

**规矩**：L3 每页只许一个；GSAP + ScrollTrigger（约 30KB gz）只有在某个页面确实需要复杂时间线时才 `import()`，不进全局包。

### 4.2 视觉基调建议（对照你"陈列自己喜欢的"这个意图）

| 项 | 建议 | 理由 |
|---|---|---|
| 默认外观 | **暗色优先**，可切换浅色 | 图画和音频可视化在暗底上更突出，也更"私人收藏室" |
| 排版 | 大字号轻盈标题（clamp 响应式）+ 大量留白 + 极细分割线 | 2026 主流是编辑式极简，靠排版差异而非特效出质感 |
| 色彩 | 1 个主色 + 灰阶；每个模块可有一个自己的辅助色 | 模块化在视觉上也要有区分 |
| 字体 | 中文 `system-ui / PingFang SC / Microsoft YaHei`；西文可选 Inter | 中文字体是性能第一杀手，见第 9 节 |
| 栅格 | 图画页瀑布流（2–4 列自适应），其余单列 65–72ch | 视听内容需要自由布局，文字内容需要窄栏 |
| 无障碍 | 尊重 `prefers-reduced-motion`（全关动效） | 你是自己唯一的用户，但这条也是审美底线 |

### 4.3 性能预算（必须写进验收）

| 指标 | 上限 |
|---|---|
| 首屏 JS（gzip） | ≤ 60KB（含动效库） |
| 单页总资源 | ≤ 1.2MB（图画列表页除外，图片懒加载） |
| LCP | < 2.5s（4G） |
| CLS | < 0.1（图片必须固定宽高比） |
| Lighthouse Performance | ≥ 90（首页/列表/详情各测一次） |

---

## 5. 内容清单（从零开始，先定表格再拍素材）

三类各先攒 **3–5 条真实条目**，就能上线一个不像空壳的站。

| 模块 | 首批数量 | 单条要准备 | 规格要求 |
|---|---|---|---|
| 歌曲 | 3–5 首 | 音频文件 / 封面图 / 一句"为什么喜欢" | 音频 128–192kbps mp3 或 opus；封面 800×800 |
| 图画 | 6–10 张 | 原图 / 标题 / 年份 / 媒介 | 长边 1600px、质量 80 的 WebP 源图 |
| 文章 | 2–3 篇 | 标题 + 正文（可先 500 字） | 纯 Markdown |

**首页还需要**：一句话自我介绍（20 字内）、一张头像或氛围图、3–5 个社交/联系入口。

### ⚠️ 音乐模块的版权前提（必须先想清楚）

备案网站对内容合规有要求，且"自己喜欢的歌"多半是商业作品。三条可行路径，建议选 A：

| 方案 | 做法 | 风险 |
|---|---|---|
| **A. 只放有权使用的音频**（推荐） | 自制/翻奏、CC0（Free Music Archive）、已购授权、独立音乐人公开授权曲目 | 无 |
| B. 外链播放器 | 网易云 / Spotify / YouTube 官方 embed | 低，但加载慢、风格不统一 |
| C. 本地放商业曲目 | 直接上传 mp3 | **高**：著作权风险，且备案/托管平台可能被投诉下架 |

若确实想放商业曲目，另一个办法是**给音乐区加访问口令**（自用性质），但公开站点仍不建议。

---

## 6. 域名与托管

### 6.1 方案对比

| 方案 | 国内访问 | 成本 | 备案 | 上线速度 |
|---|---|---|---|---|
| **EdgeOne Pages**（腾讯云，主站） | 好（国内节点） | 免费版长期有效 | **需要** | 备案后 |
| **Cloudflare Pages**（海外/备用） | 能开但绕道境外，部分时段抖动 | 免费，含 CDN/SSL | 不需要 | 10 分钟 |
| 阿里云 ESA 免费版 | 好 | 0 元 | 需要 | 备案后 |
| Vercel | 不稳（国内常打不开） | 免费 | 不需要 | 不建议 |

> 依据：[EdgeOne Pages 免费版说明](https://edgeone.cloud.tencent.com/pages/document/162936949996421120)、[阿里云 ESA 免费版](https://www.alibabacloud.com/help/en/edge-security-acceleration/esa/product-overview/about-entrance-plan)、[Cloudflare 国内 TLS 抖动讨论](https://community.cloudflare.com/t/intermittent-tls-handshakes-and-timeouts-on-worker-and-pages-custom-domains/975989/2)。

### 6.2 执行策略：双线并行

1. **Day 1**：域名买下 + 实名认证（`.com` 首年 60–90 元；优先挑短、好念、不含歧义的）。
2. **Day 2**：先部署到 Cloudflare Pages（免备案，立刻有公网地址，方便自己手机上看着改）。
3. **Day 2 同步**：在腾讯云提交 ICP 备案（需域名实名完成）。
4. **备案通过后**：DNS 主解析切 EdgeOne Pages，Cloudflare 保留作海外线路。

### 6.3 备案时间线（不阻塞开发）

| 步骤 | 耗时 |
|---|---|
| 域名实名认证 | 1–3 天 |
| 平台提交备案 | 当天 |
| 厂商初审 | 1–2 个工作日 |
| 短信核验 + 管局审核 | **1–20 个工作日**（各省不同） |
| 公安联网备案 | 通过后 30 日内 |

> 依据：[阿里云备案流程](https://help.aliyun.com/zh/document_detail/3043304.html)、[腾讯云备案审核时长](https://cloud.tencent.com.cn/document/product/243/19650)。备案免费；网站名称别用"博客/论坛"等需前置审批的词，"个人收藏/个人主页"这类更稳。

### 6.4 图片与音频放哪

| 内容量 | 方案 |
|---|---|
| 图片 < 300 张、音频 < 500MB | **直接放仓库**（`src/assets` 走 Astro 优化），简单、免费 |
| 超过这个量 | 对象存储（Cloudflare R2 或 EdgeOne 存储）+ 自定义域，仓库只留引用 |

先把阈值记住：**仓库膨胀到 1GB 后，构建和推送都会变慢**，那时再迁对象存储。

---

## 7. 执行流程

### Phase 0　环境与地基（0.5 天，11/02–11/03）

- [ ] `winget install --id OpenJS.NodeJS.LTS -e`，重开终端确认 `npm -v`
- [ ] `npm config set registry https://registry.npmmirror.com`
- [ ] 配 `git config --global user.name / user.email`
- [ ] `git init` + `.gitignore` + `README.md`
- [ ] 脚手架：`npm create astro@latest . -- --template minimal --typescript strict`
- [ ] 确定：域名候选 3 个、站点中文名与一句话标语
- **验收**：`npm run dev` 能起服务，`localhost:4321` 出默认页。

### Phase 1　设计系统与动效原型（2.5 天，11/03–11/05）

先做"好看"的底子，后填内容，避免返工。

- [ ] `global.css`：色板（暗/亮两套 CSS 变量）、字号阶梯（1.25 模数）、间距（8px 栅格）
- [ ] 三个原子组件上手感：按钮、标签、卡片（含 hover 动效）
- [ ] `Base.astro`：header（导航由注册表生成）/ footer / 主题切换
- [ ] 接入 `<ClientRouter />`，验证两个 dummy 页面之间转场不闪白
- [ ] **动效原型页**（临时页）：做 3 个候选 hero 动效，自己挑一个留下
- **验收**：暗/亮模式无对比度问题；转场流畅；手机上无横向滚动。

### Phase 2　模块底座 + 三个模块（4 天，11/05–11/09）

- [ ] `modules/registry.ts` + `[...module]/index.astro` + `[...module]/[...slug].astro` 跑通（先用一个假模块验证）
- [ ] 三类 schema 写好，内容集合能校验
- [ ] `articles` 模块：列表 + 详情（正文排版、代码块、目录）
- [ ] `gallery` 模块：瀑布流 + 灯箱（键盘可关闭、支持左右切换）
- [ ] `music` 模块：列表 + 常驻 mini player（`transition:persist` 跨页不中断）
- **验收**：`registry.ts` 里注释掉一个模块，导航和首页区块自动消失、构建不报错——这就是"可插拔"的证明。

### Phase 3　首页与整体打磨（2 天，11/09–11/11）

- [ ] 首页：Hero（一句话 + 一个主角动效）+ 三个模块各露 3–5 条 + 页脚
- [ ] 全局动效收敛：核对是否每页只有一个主角动效
- [ ] 移动端逐页过一遍（真机，不用模拟器）
- [ ] 空态/加载态/404 设计
- **验收**：真机 4G 下首屏 < 3s；滚动不掉帧（Chrome DevTools Performance 无长任务 > 50ms）。

### Phase 4　性能、SEO、合规（1 天，11/11–11/12）

- [ ] 图片全部走 `<Image>`，固定宽高比；首图 `priority`，其余 `loading="lazy"`
- [ ] 音频懒加载（点击才请求，`preload="none"`）
- [ ] 每页独立 title/description/OG 图；sitemap + RSS + `robots.txt`
- [ ] Lighthouse 四页各测一次，达标（第 4.3 节预算）
- [ ] 版权自查：音乐区只留在授权范围内
- **验收**：Lighthouse 四项 ≥ 90，控制台无报错。

### Phase 5　域名 + 上线（1 天，11/12–11/13）

- [ ] 域名实名完成 → 解析到 Cloudflare Pages → 强制 HTTPS
- [ ] 推 GitHub 私有仓库，Pages 连仓库自动构建
- [ ] 验证：手机 4G / 微信内 / `curl -I`（200、301 正确）
- [ ] 提交 Google Search Console + Bing（百度要等备案）
- [ ] 提交 ICP 备案
- **验收**：自有域名 HTTPS 可访问；改一行 push 后 1 分钟内生效。

### Phase 6　备案通过 → 切国内（等备案，半天操作）

- [ ] EdgeOne Pages 接入同一仓库
- [ ] 域名解析切国内节点，回源到 EdgeOne
- [ ] 复测国内速度，对比切换前（记录 Fast3G/4G 下的 LCP）
- [ ] 提交百度站长

### Phase 7　长期维护（每月 1 小时）

- [ ] 每月补几条收藏（内容比代码重要）
- [ ] 每月 `npm outdated` + Lighthouse 复测 + 死链检查
- [ ] 每季度回看：哪个模块半年没更新，考虑合并或下线

---

## 8. 成本

| 项 | 首年 | 续费 |
|---|---|---|
| 域名 `.com` | 60–90 元 | 70–90 元/年 |
| EdgeOne Pages 免费版 | 0 | 0 |
| Cloudflare Pages（备用） | 0 | 0 |
| ICP 备案 | 0 | 0 |
| SSL | 0（平台自动） | 0 |
| 对象存储（可选，前 300 张图不需要） | 0–50 元 | 同 |
| **合计** | **约 60–140 元** | 约 70–140 元/年 |

不买：服务器（静态站不需要）、付费主题（自己做才贴合"私人收藏"）、CMS 后台（Markdown + Git 够用）。

---

## 9. 常见坑（按踩中概率排序）

1. **本机没 npm** —— 已实测确认，别直接敲 `npm create`。
2. **中文字体拖垮首屏** —— 一个 Noto Sans SC 全量包 10MB+。用系统字体，或子集化 3500 常用字（300–500KB）+ `font-display: swap`。
3. **图不压就上传** —— 手机原图 4MB 一张，瀑布流三张就白屏。源图统一长边 1600、质量 80。
4. **音乐直接放商业曲目** —— 著作权 + 备案合规双重风险，见 5 节。
5. **动画叠太多** —— 清单页同时跑视差 + 淡入 + hover 放大，中端手机会掉帧。每页一个主角动效。
6. **过早抽象组件** —— 三类内容长得并不一样，先各写一遍，重复三次后再抽公共组件，否则会造出一个什么都装不下的"万能卡片"。
7. **对象存储上太早** —— 几十张图用 Git 仓库最省事，等真到 GB 级再说。
8. **备案没下来就解析到国内节点** —— 会被拦，且影响后续备案。
9. **公开手机号** —— 爬虫会抓；联系方式只用邮箱。
10. **画廊用 `<img>` 直出** —— 一定走 Astro `<Image>`，否则没有 WebP、没有多尺寸、没有占位防抖。

---

## 10. 已定 vs 待定

**已定**（来自你的选择）：

| 决策 | 结论 |
|---|---|
| 定位 | 个人陈列馆，放喜欢的歌 / 画 / 文章，重动画与 UI，模块化可插拔 |
| 读者 | 国内为主，接受备案 |
| 域名 | 现在买 |
| 内容 | 从零开始，需要我给模板和冷启动清单 |

**待定（Phase 0 内定掉，不阻塞开工）**：

1. **站点中文名 + 一句话标语**（决定视觉气质）
2. **域名候选**（需要 3 个，我帮你查可用性和含义）
3. **暗色优先还是要浅色优先**（影响整站色板，越早定越省事）
4. **音乐区走哪条版权路线**（A 只放有授权的 / B 外链 embed / C 加口令）

---

## 11. 下一步

拍板第 10 节待定项后，我直接开始 Phase 0：补 Node 环境 → 建仓库 → 起 Astro 脚手架 → 把设计系统（色板 + 字号 + 卡片组件）做出来给你看第一版视觉效果。
