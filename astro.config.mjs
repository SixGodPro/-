// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 上线前把 site 换成真实域名即可（sitemap / RSS 会用到）
export default defineConfig({
  site: 'https://example.com',
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  build: {
    // 图片密集的站，内联阈值调低，避免首屏 HTML 里塞 base64
    inlineStylesheets: 'auto',
  },
});
