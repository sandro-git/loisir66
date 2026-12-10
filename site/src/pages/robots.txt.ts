import type { APIRoute } from 'astro';
import { contenuRobots } from '../lib/robots';

// Les Deploy Previews Netlify ne doivent pas être indexées ; la production l'est.
export const GET: APIRoute = ({ url }) => {
  const apercu = url.hostname.includes('--') && url.hostname.endsWith('.netlify.app');
  const corps = apercu
    ? 'User-agent: *\nDisallow: /\n'
    : contenuRobots(url.origin);
  return new Response(corps, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
