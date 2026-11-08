import { getCollection, type CollectionEntry } from 'astro:content';

export type AnyEntry = CollectionEntry<'articles' | 'music' | 'gallery'>;

export function sortByDate<T extends { data: { date: Date } }>(entries: T[]) {
  return [...entries].sort((a, b) => +b.data.date - +a.data.date);
}

/** 列表页/首页统一入口：过滤草稿 + 按日期倒序 */
export async function getPublished<C extends 'articles' | 'music' | 'gallery'>(
  collection: C
): Promise<CollectionEntry<C>[]> {
  const entries = await getCollection(collection, ({ data }: any) => !data.draft);
  return sortByDate(entries as any) as CollectionEntry<C>[];
}

export function formatDate(d: Date) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(d)
    .replace(/\//g, '.');
}

export function formatDuration(seconds?: number) {
  if (!seconds && seconds !== 0) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** 收集全站标签，用于筛选条 */
export function collectTags(entries: { data: { tags?: string[] } }[]) {
  const set = new Set<string>();
  for (const e of entries) for (const t of e.data.tags ?? []) set.add(t);
  return [...set].sort((a, b) => a.localeCompare(b, 'zh-CN'));
}
