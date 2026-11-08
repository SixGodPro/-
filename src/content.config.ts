import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * 内容集合也是自动发现的 —— 每个模块目录下的 schema.ts 导出自己的 zod schema，
 * 这里按目录名生成同名集合。所以新增一类收藏时，content.config.ts 不用改。
 *
 * 约定：src/modules/<slug>/schema.ts 导出 const schema = z.object({...})
 */

const schemaFiles = import.meta.glob<{ schema: any }>('./modules/*/schema.ts', { eager: true });

const collections: Record<string, any> = {};

for (const [path, mod] of Object.entries(schemaFiles)) {
  const slug = path.split('/')[2];
  if (!slug) throw new Error(`[content] 无法从路径解析模块名：${path}`);
  if (!mod.schema) throw new Error(`[content] ${path} 没有导出 schema`);

  collections[slug] = defineCollection({
    loader: glob({ pattern: '**/*.md', base: `./src/content/${slug}` }),
    schema: mod.schema,
  });
}

export { collections };
