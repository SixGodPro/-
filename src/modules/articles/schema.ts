import { z } from 'astro:content';
import { shared } from '../../lib/schema';

export const schema = z.object({
  ...shared,
  description: z.string().optional(),
  /** src/assets 下的文件名 */
  cover: z.string().optional(),
});
