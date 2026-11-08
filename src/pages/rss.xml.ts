import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPublished } from '../lib/content';
import { site } from '../site.config';

export async function GET(context: APIContext) {
  const articles = await getPublished('articles');
  return rss({
    title: site.name,
    description: site.tagline,
    site: context.site ?? 'https://example.com',
    items: articles.map((a) => ({
      title: a.data.title,
      pubDate: a.data.date,
      description: a.data.description ?? a.data.note ?? '',
      link: `/articles/${a.id}/`,
    })),
    customData: '<language>zh-CN</language>',
  });
}
