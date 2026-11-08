import { z } from 'astro:content';
import { shared } from '../../lib/schema';

export const schema = z.object({
  ...shared,
  /** src/assets 下的文件名，可多张 */
  images: z.array(z.string()).min(1),
  medium: z.string().optional(),
  year: z.union([z.string(), z.number()]).optional(),
});
