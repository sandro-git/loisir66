import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SLUG_VALIDE, adresseLibre, slugifier } from '../../src/lib/slug';
import { slugifier as slugifierStudio } from '../../../studio/lib/slug';

// Noms réels saisis dans le Studio qui avaient produit des adresses invalides (09/12/2026).
const CAS: [string, string][] = [
  ['Le Jardin Exotique de Ponteilla', 'le-jardin-exotique-de-ponteilla'],
  ['L’univers de Zabla', 'l-univers-de-zabla'],
  ['Ferme d’en Garcie – Pyrèn’Equus', 'ferme-d-en-garcie-pyren-equus'],
  ['Les Angles — RASL', 'les-angles-rasl'],
  ['You Fun Perpignan–Pollestres', 'you-fun-perpignan-pollestres'],
  ['Musée de Cerdagne – Cal Mateu', 'musee-de-cerdagne-cal-mateu'],
  ['PLAYI', 'playi'],
  ['Canyon66 – Exploration Pyrénéenne', 'canyon66-exploration-pyreneenne'],
  ['  Cœur de Ville & Bœufs ', 'coeur-de-ville-boeufs'],
  ['watersport aventure', 'watersport-aventure'],
];

describe('slugifier (adresse de fiche à partir du nom)', () => {
  it.each(CAS)('« %s » → %s', (nom, attendu) => {
    expect(slugifier(nom)).toBe(attendu);
    expect(SLUG_VALIDE.test(slugifier(nom))).toBe(true);
  });

  it('est stable : une adresse propre reste identique', () => {
    for (const [, propre] of CAS) expect(slugifier(propre)).toBe(propre);
  });

  it('coupe les noms trop longs sur un tiret, sans tiret final', () => {
    const s = slugifier('Parc '.repeat(40));
    expect(s.length).toBeLessThanOrEqual(96);
    expect(s.endsWith('-')).toBe(false);
    expect(SLUG_VALIDE.test(s)).toBe(true);
  });

  it('refuse les adresses avec espaces, majuscules ou accents', () => {
    for (const mauvais of ['Le Jardin', 'PLAYI', 'musée', 'a--b', '-a', 'a-', '']) expect(SLUG_VALIDE.test(mauvais), mauvais).toBe(false);
  });

  it('le Studio et le site fabriquent la même adresse (fichiers identiques)', () => {
    for (const [nom] of CAS) expect(slugifierStudio(nom)).toBe(slugifier(nom));
    const corps = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').filter((l) => !l.startsWith('//')).join('\n');
    expect(corps('../../src/lib/slug.ts')).toContain(corps('../../../studio/lib/slug.ts').trim());
  });
});

describe('adresseLibre', () => {
  it('ajoute -2, -3… si l’adresse est déjà prise (y compris par une ancienne adresse)', () => {
    expect(adresseLibre('vr-cafe', ['navivoile'])).toBe('vr-cafe');
    expect(adresseLibre('vr-cafe', ['vr-cafe'])).toBe('vr-cafe-2');
    expect(adresseLibre('vr-cafe', ['vr-cafe', 'vr-cafe-2'])).toBe('vr-cafe-3');
  });
});
