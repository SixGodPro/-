/**
 * 全站配置：改这一个文件就能改站点的"身份"。
 * 名字、标语、联系方式都放这里，模块里不要写死。
 */
export const site = {
  /** 站点名（左上角 logo 位置） */
  name: '六神Pro',
  /** 一句话标语（首页大标题下面） */
  tagline: '旅行记忆',
  /** 首页第一段文字 */
  intro:
    '一个纯粹为自己而做的角落。存下听过的歌、画过的画、写过的字。没有算法，没有信息流，只有我挑出来的东西。',
  /** 作者 */
  author: '六神Pro',
  lang: 'zh-CN',
  /** 联系方式：只放邮箱，不放手机号 */
  email: '359196506@qq.com',
  /**
   * ICP 备案号，备案通过后填在这里（形如「沪ICP备2026000000号-1」）。
   * 留空则页脚不显示，避免备案没下来就先挂个假的。
   */
  icp: '鄂ICP备2026071254号-1',
  /** 公安联网备案号，同样留空则不显示 */
  police: '鄂公网安备42030002420442号',
  socials: [
    { label: 'GitHub', href: 'https://github.com/SixGodPro' },
    { label: '邮箱', href: 'mailto:359196506@qq.com' },
  ],
} as const;

export type Site = typeof site;

