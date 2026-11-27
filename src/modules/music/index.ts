import type { ModuleMeta } from '../registry';

const meta: ModuleMeta = {
  slug: 'music',
  en: 'Music',
  title: '听的',
  subtitle: '反复播放的那些，每首后面都有一段日子',
  glyph: '♪',
  order: 1,
  nav: true,
  homepage: true,
  homepageLimit: 5,
  empty: '还没放歌。把 public/audio/ 里的文件登记到 src/content/music/ 就会出现。',
};

export default meta;
