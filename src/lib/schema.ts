import { z } from 'astro:content';

/**
 * 所有模块共用的字段。各模块的 schema 从这里展开，保证字段名一致
 * （date 排序、tags 筛选、draft 过滤、note 注解）。
 */
export const shared = {
  title: z.string(),
  date: z.coerce.date(),
  tags: z.array(z.string()).default([]),
  /** 为什么喜欢它。这是"为自己而做"的部分，别省 */
  note: z.string().optional(),
  draft: z.boolean().default(false),
};
