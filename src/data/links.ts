/**
 * 首页的"站点入口"和"朋友们"数据。
 * 这两块是纯展示，没有详情页，所以不放进 content 集合，直接写在这里。
 */

export type SiteLink = {
  title: string;
  en: string;
  href: string;
  glyph: string;
};

/** 站点入口：3 列网格，每项一个入口 */
export const siteLinks: SiteLink[] = [
  { title: '音乐墙', en: 'Music', href: '/music/', glyph: '♪' },
  { title: '画廊', en: 'Gallery', href: '/gallery/', glyph: '◒' },
  { title: '随笔', en: 'Journal', href: '/articles/', glyph: '✎' },
  { title: '片单', en: 'Films', href: '/movies/', glyph: '▷' },
  { title: '查找', en: 'Search', href: '/search/', glyph: '⌕' },
  { title: '关于', en: 'About', href: '/about/', glyph: '◐' },
  { title: 'GitHub', en: 'Code', href: 'https://github.com/SixGodPro', glyph: '⌥' },
  { title: '信箱', en: 'Mail', href: 'mailto:359196506@qq.com', glyph: '✉' },
  { title: 'RSS', en: 'Feed', href: '/rss.xml', glyph: '◉' },
];

export type Friend = {
  name: string;
  desc: string;
  href: string;
};

/** 朋友们的站点。没有就留空数组，区块会自动隐藏 */
export const friends: Friend[] = [
  { name: 'Severj', desc: '我挚爱的时光', href: 'https://severj.top/' },
  { name: '待添加', desc: '这里可以放朋友的站', href: '#' },
  { name: '待添加', desc: '三到五个比较合适', href: '#' },
  { name: '待添加', desc: '留空就不显示这一块', href: '#' },
];
