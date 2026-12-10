// Protection contre les robots d'aspiration (09-10/12/2026 : GPTBot et les robots de Meta ont parcouru
// /recherche avec toutes les combinaisons de filtres, ~260 000 appels Sanity en deux jours → quota épuisé).
// Logique pure, testée dans tests/unit/robots.test.ts.

/** Robots d'entraînement d'IA ou d'aspiration : aucun intérêt pour le référencement, refusés partout. */
export const ROBOTS_BLOQUES = [
  'GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'meta-externalagent', 'meta-webindexer', 'ClaudeBot', 'anthropic-ai',
  'CCBot', 'Bytespider', 'Amazonbot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'Diffbot',
  'ImagesiftBot', 'Omgilibot', 'cohere-ai', 'Timpibot', 'PetalBot',
];

const MOTIF_BLOQUES = new RegExp(ROBOTS_BLOQUES.map((r) => r.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('|'), 'i');
const MOTIF_ROBOT = /bot|crawler|spider|slurp|crawling|facebookexternalhit|externalagent/i;

export function estRobotBloque(userAgent: string | null | undefined): boolean {
  return !!userAgent && MOTIF_BLOQUES.test(userAgent);
}

export function estRobot(userAgent: string | null | undefined): boolean {
  return !!userAgent && MOTIF_ROBOT.test(userAgent);
}

/** Un robot (même autorisé) n'explore pas les combinaisons de filtres de la recherche : seule la liste complète compte. */
export function refuserAuRobot(userAgent: string | null | undefined, url: URL): boolean {
  if (estRobotBloque(userAgent)) return true;
  return estRobot(userAgent) && url.pathname.replace(/\/$/, '') === '/recherche' && url.search !== '';
}

/** Contenu de robots.txt pour le site public. */
export function contenuRobots(origin: string): string {
  return [
    ...ROBOTS_BLOQUES.flatMap((r) => [`User-agent: ${r}`, 'Disallow: /', '']),
    'User-agent: *',
    'Disallow: /admin',
    'Disallow: /mon-profil',
    'Disallow: /api/',
    'Disallow: /connexion',
    'Disallow: /recherche?',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

/** Pages publiques mises en cache quelques minutes chez Netlify (même adresse = pas de nouvel appel à Sanity). */
export function pageEnCache(pathname: string): boolean {
  if (/^\/(api|admin|mon-profil|connexion|mot-de-passe-oublie|nouveau-mot-de-passe)(\/|$)/.test(pathname)) return false;
  return true;
}
