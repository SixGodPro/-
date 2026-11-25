// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// site 必须是最终对外域名：sitemap、RSS、canonical 都靠它生成绝对地址。
// 换域名时只改这一行，然后重新 build。
const SITE = 'https://sixgodpro.top';

export default defineConfig({
  site: SITE,
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  build: {
    // 图片密集的站，内联阈值调低，避免首屏 HTML 里塞 base64
    inlineStylesheets: 'auto',
  },
});
