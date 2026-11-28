/**
 * 首页的"站点入口"和"朋友们"数据。
 * 这两块是纯展示，没有详情页，所以不放进 content 集合，直接写在这里。
 */

export type SiteLink = {
  title: string;
  en: string;
  href: string;
  /** public/icons/ 下的文件名（不含 .svg），用 CSS mask 染色 */
  icon?: string;
  /** 没有图标资源时用这个字符兜底 */
  glyph?: string;
  /** 外部链接会在新标签打开 */
  external?: boolean;
};

/** 站点入口：一排 5 个 × 2 行，共 10 个 */
export const siteLinks: SiteLink[] = [
  { title: '个人主页', en: 'Home', href: '/', glyph: '主' },
  {
    title: 'Bilibili',
    en: 'Video',
    href: 'https://space.bilibili.com/263149999',
    icon: 'bilibili',
    external: true,
  },
  {
    title: '知乎',
    en: 'Zhihu',
    href: 'https://www.zhihu.com/people/liu-shen-pro',
    icon: 'zhihu',
    external: true,
  },
  {
    title: '网易云',
    en: 'Music',
    href: 'https://music.163.com/#/user/home?id=577573115',
    icon: 'neteasecloudmusic',
    external: true,
  },
  {
    title: '酷安',
    en: 'Coolapk',
    href: 'https://www.coolapk.com/u/1847168',
    glyph: '酷',
    external: true,
  },
  {
    title: 'osu!',
    en: 'Rhythm',
    href: 'https://osu.ppy.sh/users/14731922',
    icon: 'osu',
    external: true,
  },
  {
    title: 'Malody',
    en: 'Rhythm',
    href: 'https://m.mugzone.net/accounts/user/536471',
    glyph: 'M',
    external: true,
  },
  {
    title: '百度贴吧',
    en: 'Tieba',
    href: 'https://tieba.baidu.com/home/main?id=tb.1.845ea33a.PWF5kHW7KDVbJscsuRSoWw&fr=personpage',
    icon: 'baidu',
    external: true,
  },
  {
    title: 'Steam',
    en: 'Games',
    href: 'https://steamcommunity.com/profiles/76561198907999582/',
    icon: 'steam',
    external: true,
  },
  {
    title: 'GitHub',
    en: 'Code',
    href: 'https://github.com/SixGodPro',
    icon: 'github',
    external: true,
  },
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
