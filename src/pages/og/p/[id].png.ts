// One preview image per published article (spec F4-O): its title, series or «Saggio», level and date.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPublishedPosts, groupOf, LEVEL_LABEL, type Post } from '../../../lib/posts';
import { ogPng } from '../../../lib/og/render.ts';
import { postOg } from '../../../lib/og/inputs.ts';

export const getStaticPaths = (async () =>
  (await getPublishedPosts()).map((post) => ({ params: { id: post.id }, props: { post } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const p = (props as { post: Post }).post;
  const png = await ogPng(postOg({ title: p.data.title, groupLabel: groupOf(p).label, level: LEVEL_LABEL[p.data.level], publishedAt: p.data.publishedAt }));
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
