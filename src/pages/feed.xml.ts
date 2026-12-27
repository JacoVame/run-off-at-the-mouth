import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPublishedPosts } from '../lib/posts';
import { AUTHOR, LICENSE } from '../lib/license';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  return rss({
    title: 'Run off at the mouth',
    description: 'Voli pindarici, con metodo. Scrivo di numeri, suoni e programmi, e di quello che hanno in comune quando li si guarda abbastanza da vicino.',
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.publishedAt,
      link: `/p/${p.id}/`,
    })),
    customData: `<language>it-it</language><copyright>Testi di ${AUTHOR} con licenza ${LICENSE.short}: ${LICENSE.url}</copyright>`,
  });
}
