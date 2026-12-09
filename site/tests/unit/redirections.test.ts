import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Règles [[redirects]] de netlify.toml, dans l'ordre (Netlify applique la première qui correspond).
const regles = readFileSync(new URL('../../netlify.toml', import.meta.url), 'utf8')
  .split('[[redirects]]')
  .slice(1)
  .map((bloc) => ({
    from: /from = "([^"]+)"/.exec(bloc)![1],
    to: /to = "([^"]+)"/.exec(bloc)![1],
    status: Number(/status = (\d+)/.exec(bloc)![1]),
    force: /force = true/.test(bloc),
  }));

/** Simule le routage Netlify pour une URL complète (hôte + chemin). */
function destination(url: string): string | null {
  const u = new URL(url);
  for (const r of regles) {
    const absolue = r.from.startsWith('https://');
    const motif = absolue ? r.from : `https://${u.host}${r.from}`;
    const prefixe = motif.endsWith('/*') ? motif.slice(0, -1) : null;
    const cible = `${u.origin}${u.pathname}`;
    if (prefixe ? cible.startsWith(prefixe) : cible === motif || decodeURI(cible) === motif) {
      return prefixe ? r.to.replace(':splat', cible.slice(prefixe.length)) : r.to;
    }
  }
  return null;
}

describe('redirections de domaine (netlify.toml)', () => {
  it('toutes les règles sont des 301 forcées', () => {
    expect(regles.length).toBeGreaterThan(0);
    for (const r of regles) expect([r.status, r.force], r.from).toEqual([301, true]);
  });

  it.each([
    'https://www.assoprosdesloisirs66.fr/activit%C3%A9s-du-66',
    'https://assoprosdesloisirs66.fr/activit%C3%A9s-du-66',
    'https://www.assoprosdesloisirs66.fr/activites-du-66',
  ])('QR code des cartes postales %s → recherche sur le nouveau domaine', (url) => {
    expect(destination(url)).toBe('https://activitesetloisirs66.fr/recherche');
  });

  it('les autres pages de l’ancien site Wix mènent à l’accueil du nouveau', () => {
    expect(destination('https://www.assoprosdesloisirs66.fr/contact')).toBe('https://activitesetloisirs66.fr/');
    expect(destination('https://assoprosdesloisirs66.fr/')).toBe('https://activitesetloisirs66.fr/');
  });

  it('l’adresse technique Netlify mène à la même page sur le domaine officiel', () => {
    expect(destination('https://loisir66.netlify.app/loisirs66/navivoile')).toBe('https://activitesetloisirs66.fr/loisirs66/navivoile');
  });

  it('le nouveau domaine et les previews ne sont pas redirigés (sauf l’ancien chemin des QR codes)', () => {
    expect(destination('https://activitesetloisirs66.fr/loisirs66/navivoile')).toBeNull();
    expect(destination('https://deploy-preview-7--loisir66.netlify.app/')).toBeNull();
    expect(destination('https://activitesetloisirs66.fr/activit%C3%A9s-du-66')).toBe('/recherche');
  });
});
