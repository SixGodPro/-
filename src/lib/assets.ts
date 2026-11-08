import type { ImageMetadata } from 'astro';

/**
 * 图片资源解析：内容文件里只写文件名（如 cover: 'neon-01.webp'），
 * 这里把 src/assets 下的所有图片按文件名索引，省得一路写相对路径。
 */
const files = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/**/*.{png,jpg,jpeg,webp,avif}',
  { eager: true }
);

const byName = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(files)) {
  const name = path.split('/').pop();
  if (name) byName.set(name, mod.default);
}

export function asset(name?: string): ImageMetadata | undefined {
  if (!name) return undefined;
  const hit = byName.get(name);
  if (!hit) {
    console.warn(`[assets] 找不到图片 "${name}"，已跳过。检查 src/assets/ 下是否有这个文件。`);
  }
  return hit;
}

/** 没有图片时的兜底，避免布局塌陷 */
export function assetOrNull(name?: string) {
  return asset(name) ?? null;
}
