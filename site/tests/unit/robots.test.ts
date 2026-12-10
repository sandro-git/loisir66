import { describe, expect, it } from 'vitest';
import { contenuRobots, estRobotBloque, pageEnCache, refuserAuRobot } from '../../src/lib/robots';

const GPTBOT = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.4; +https://openai.com/gptbot)';
const META = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36 (compatible; meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))';
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const FACEBOOK_PARTAGE = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const url = (u: string) => new URL(u, 'https://activitesetloisirs66.fr');

describe('robots d’aspiration (incident quota Sanity du 09-10/12/2026)', () => {
  it('refuse GPTBot et le robot IA de Meta sur toutes les pages', () => {
    for (const ua of [GPTBOT, META]) {
      expect(estRobotBloque(ua)).toBe(true);
      expect(refuserAuRobot(ua, url('/'))).toBe(true);
      expect(refuserAuRobot(ua, url('/recherche'))).toBe(true);
    }
  });

  it('laisse passer Google et l’aperçu de partage Facebook, sauf sur les combinaisons de filtres', () => {
    for (const ua of [GOOGLEBOT, FACEBOOK_PARTAGE]) {
      expect(estRobotBloque(ua)).toBe(false);
      expect(refuserAuRobot(ua, url('/'))).toBe(false);
      expect(refuserAuRobot(ua, url('/recherche'))).toBe(false);
      expect(refuserAuRobot(ua, url('/loisirs66/navivoile'))).toBe(false);
      expect(refuserAuRobot(ua, url('/recherche?univers=sport-aventure&public=famille'))).toBe(true);
    }
  });

  it('ne gêne jamais un visiteur', () => {
    expect(refuserAuRobot(CHROME, url('/recherche?univers=sport-aventure&public=famille'))).toBe(false);
    expect(refuserAuRobot(null, url('/recherche?q=kayak'))).toBe(false);
  });
});

describe('robots.txt', () => {
  const txt = contenuRobots('https://activitesetloisirs66.fr');
  it('interdit tout aux robots d’IA et les combinaisons de filtres à tous', () => {
    expect(txt).toMatch(/User-agent: GPTBot\nDisallow: \/\n/);
    expect(txt).toMatch(/User-agent: meta-externalagent\nDisallow: \/\n/);
    expect(txt).toContain('Disallow: /recherche?');
    expect(txt).toContain('Sitemap: https://activitesetloisirs66.fr/sitemap.xml');
  });
});

describe('cache des pages', () => {
  it('met en cache les pages publiques, jamais l’espace adhérent ni les API', () => {
    for (const p of ['/', '/recherche', '/loisirs66/navivoile', '/a-propos', '/mentions-legales']) expect(pageEnCache(p), p).toBe(true);
    for (const p of ['/api/promo', '/admin', '/mon-profil', '/connexion', '/mot-de-passe-oublie', '/nouveau-mot-de-passe']) expect(pageEnCache(p), p).toBe(false);
  });
});
