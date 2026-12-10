import { defineMiddleware } from 'astro:middleware';
import { pageEnCache, refuserAuRobot } from './lib/robots';

// 1. Refuse les robots d'aspiration (avant tout appel à Sanity).
// 2. Met en cache les pages publiques 5 minutes chez Netlify (visiteurs non connectés) :
//    une même adresse demandée mille fois ne coûte qu'un seul passage par Sanity.
export const onRequest = defineMiddleware(async (ctx, next) => {
  if (refuserAuRobot(ctx.request.headers.get('user-agent'), ctx.url)) {
    return new Response('Accès refusé aux robots d’aspiration.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const reponse = await next();
  const connecte = ctx.cookies.has('sb-access-token');
  if (ctx.request.method === 'GET' && !connecte && reponse.status === 200 && pageEnCache(ctx.url.pathname)
      && (reponse.headers.get('content-type') ?? '').includes('text/html')) {
    reponse.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    reponse.headers.set('Netlify-CDN-Cache-Control', 'public, durable, s-maxage=300, stale-while-revalidate=3600');
  }
  return reponse;
});
