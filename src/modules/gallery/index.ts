import type { ModuleMeta } from '../registry';

const meta: ModuleMeta = {
  slug: 'gallery',
  en: 'Gallery',
  title: '看的',
  subtitle: '画过的、截下的、做出来的',
  glyph: '◒',
  order: 2,
  nav: true,
  homepage: true,
  homepageLimit: 6,
  empty: '画还没挂上墙。把图片放进 src/assets/，在 src/content/gallery/ 里登记一张。',
};

export default meta;
