import { z } from 'astro:content';
import { shared } from '../../lib/schema';

export const schema = z.object({
  ...shared,
  director: z.string().optional(),
  year: z.union([z.string(), z.number()]).optional(),
  /** src/assets 下的文件名 */
  poster: z.string().optional(),
  /** 0-10 */
  rating: z.number().min(0).max(10).optional(),
});
