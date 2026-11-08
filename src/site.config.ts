/**
 * 全站配置：改这一个文件就能改站点的"身份"。
 * 名字、标语、联系方式都放这里，模块里不要写死。
 */
export const site = {
  /** 站点名（左上角 logo 位置） */
  name: '拾光',
  /** 一句话标语（首页大标题下面） */
  tagline: '把喜欢的东西，安静地放在这里',
  /** 首页第一段文字 */
  intro:
    '一个纯粹为自己而做的角落。存下听过的歌、画过的画、写过的字。没有算法，没有信息流，只有我挑出来的东西。',
  /** 作者 */
  author: 'SixGodPro',
  lang: 'zh-CN',
  /** 联系方式：只放邮箱，不放手机号 */
  email: 'hello@example.com',
  socials: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: '邮箱', href: 'mailto:hello@example.com' },
  ],
} as const;

export type Site = typeof site;
