/**
 * 首页的"站点入口"和"朋友们"数据。
 * 这两块是纯展示，没有详情页，所以不放进 content 集合，直接写在这里。
 */

export type SiteLink = {
  title: string;
  en: string;
  href: string;
  glyph: string;
  /** 外部链接会在新标签打开 */
  external?: boolean;
};

/** 站点入口：一排 5 个 × 2 行，共 10 个 */
export const siteLinks: SiteLink[] = [
  { title: '个人主页', en: 'Home', href: '/', glyph: '主' },
  { title: 'Bilibili', en: 'Video', href: 'https://space.bilibili.com/263149999', glyph: 'B', external: true },
  { title: '知乎', en: 'Zhihu', href: 'https://www.zhihu.com/people/liu-shen-pro', glyph: '知', external: true },
  { title: '网易云', en: 'Music', href: 'https://music.163.com/#/user/home?id=577573115', glyph: '网', external: true },
  { title: '酷安', en: 'Coolapk', href: 'https://www.coolapk.com/u/1847168', glyph: '酷', external: true },
  { title: 'osu!', en: 'Rhythm', href: 'https://osu.ppy.sh/users/14731922', glyph: 'O', external: true },
  { title: 'Malody', en: 'Rhythm', href: 'https://m.mugzone.net/accounts/user/536471', glyph: 'M', external: true },
  {
    title: '百度贴吧',
    en: 'Tieba',
    href: 'https://tieba.baidu.com/home/main?id=tb.1.845ea33a.PWF5kHW7KDVbJscsuRSoWw&fr=personpage',
    glyph: '贴',
    external: true,
  },
  {
    title: 'Steam',
    en: 'Games',
    href: 'https://steamcommunity.com/profiles/76561198907999582/',
    glyph: 'S',
    external: true,
  },
  { title: 'GitHub', en: 'Code', href: 'https://github.com/SixGodPro', glyph: 'G', external: true },
];

export type Friend = {
  name: string;
  desc: string;
  href: string;
};

/** 朋友们的站点。没有就留空数组，区块会自动隐藏 */
export const friends: Friend[] = [
  { name: 'Severj', desc: '我挚爱的时光', href: 'https://severj.top/' },
];
