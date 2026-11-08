import { z } from 'astro:content';
import { shared } from '../../lib/schema';

export const schema = z.object({
  ...shared,
  artist: z.string().default('未知'),
  /** public/audio/ 下的文件名 */
  audio: z.string(),
  /** src/assets 下的文件名 */
  cover: z.string().optional(),
  /** 秒，用于列表显示 */
  duration: z.number().optional(),
});
