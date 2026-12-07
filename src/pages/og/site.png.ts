// Site-wide preview image (spec F4-O), used by every page that is not an article.
import type { APIRoute } from 'astro';
import { ogPng } from '../../lib/og/render.ts';
import { SITE_OG } from '../../lib/og/inputs.ts';

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await ogPng(SITE_OG)), { headers: { 'Content-Type': 'image/png' } });
