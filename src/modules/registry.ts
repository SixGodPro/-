/**
 * 模块注册表 —— 整套"可插拔"的核心。
 *
 * 不用手写注册表：用 import.meta.glob 自动发现 src/modules/<name>/index.ts。
 * 新增一类收藏的完整流程：
 *   1. src/modules/movies/ 建目录，写 index.ts（元数据）+ schema 字段放 content.config.ts
 *   2. 写 List.astro / Detail.astro（Card.astro 可选）
 *   3. src/content/movies/*.md 放内容
 * 导航、首页区块、列表页、详情页、RSS 全部自动出现，不用改任何已有文件。
 */

export type ModuleMeta = {
  /** URL 段，如 'music' → /music */
  slug: string;
  /** 导航上显示的名字 */
  en: string;
  title: string;
  /** 列表页副标题 */
  subtitle: string;
  /** 导航/标题前的单字符图标 */
  glyph: string;
  /** 排序，小的在前 */
  order: number;
  /** 是否出现在主导航 */
  nav: boolean;
  /** 是否出现在首页 */
  homepage: boolean;
  /** 首页最多展示几条 */
  homepageLimit: number;
  /** 没有内容时显示的话 */
  empty: string;
};

type ModuleFile = { default: ModuleMeta };

const metaFiles = import.meta.glob<ModuleFile>('./*/index.ts', { eager: true });
const listFiles = import.meta.glob<{ default: any }>('./*/List.astro', { eager: true });
const detailFiles = import.meta.glob<{ default: any }>('./*/Detail.astro', { eager: true });

function assertMeta(m: ModuleMeta, path: string): ModuleMeta {
  const required: (keyof ModuleMeta)[] = [
    'slug',
    'en',
    'title',
    'subtitle',
    'glyph',
    'order',
    'nav',
    'homepage',
    'homepageLimit',
    'empty',
  ];
  for (const key of required) {
    if (m[key] === undefined || m[key] === null) {
      throw new Error(`[modules] ${path} 缺少字段 "${String(key)}"`);
    }
  }
  if (path !== `./${m.slug}/index.ts`) {
    throw new Error(`[modules] ${path} 的 slug "${m.slug}" 必须与目录名一致`);
  }
  return m;
}

/** 所有模块，按 order 排序 */
export const allModules: ModuleMeta[] = Object.entries(metaFiles)
  .map(([path, mod]) => assertMeta(mod.default, path))
  .sort((a, b) => a.order - b.order);

/** 主导航用 */
export const navModules = allModules.filter((m) => m.nav);

/** 首页区块用 */
export const homeModules = allModules.filter((m) => m.homepage);

export function getModule(slug: string): ModuleMeta | undefined {
  return allModules.find((m) => m.slug === slug);
}

/** 列表组件（每个模块必须提供 List.astro） */
export function ListComponent(slug: string) {
  const comp = listFiles[`./${slug}/List.astro`]?.default;
  if (!comp) throw new Error(`[modules] 模块 "${slug}" 缺少 List.astro`);
  return comp;
}

/** 详情组件（每个模块必须提供 Detail.astro） */
export function DetailComponent(slug: string) {
  const comp = detailFiles[`./${slug}/Detail.astro`]?.default;
  if (!comp) throw new Error(`[modules] 模块 "${slug}" 缺少 Detail.astro`);
  return comp;
}

/** 收集每个模块的内容条目，统一成 [{ meta, entries }] 的形状 */
export async function loadModuleEntries() {
  const { getCollection } = await import('astro:content');
  return Promise.all(
    allModules.map(async (meta) => {
      const entries = await getCollection(meta.slug as any, ({ data }: any) => !data.draft);
      entries.sort((a: any, b: any) => +b.data.date - +a.data.date);
      return { meta, entries };
    })
  );
}
