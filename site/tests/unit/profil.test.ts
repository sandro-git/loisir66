import { describe, expect, it } from 'vitest';
import { patchProfil } from '../../src/lib/profil';

const formulaire = (champs: [string, string][]) => {
  const f = new FormData();
  for (const [k, v] of champs) f.append(k, v);
  return f;
};

describe('patchProfil', () => {
  it('garde les valeurs du référentiel et ignore le reste', () => {
    const { set, unset, erreurs } = patchProfil(formulaire([
      ['nom', ' VR Café '], ['accroche', 'Expérience immersive en réalité virtuelle'],
      ['publics', 'Famille'], ['publics', 'Inventé'], ['groupes', 'Anniversaires'], ['periodes', 'Hiver'],
      ['activites', 'Escape game VR'], ['activites', ''], ['ville', ''],
    ]));
    expect(erreurs).toEqual([]);
    expect(set).toMatchObject({ nom: 'VR Café', publics: ['Famille'], groupes: ['Anniversaires'], periodes: ['Hiver'], activites: ['Escape game VR'] });
    expect(unset).toContain('ville');
  });
  it('signale les dépassements de limites et un site web invalide', () => {
    const { erreurs } = patchProfil(formulaire([
      ['nom', 'X'], ['accroche', 'a'.repeat(71)], ['description', 'b'.repeat(601)],
      ...[1, 2, 3, 4, 5].map((i) => ['activites', `A${i}`] as [string, string]), ['siteWeb', 'mon-site'],
    ]));
    expect(erreurs).toHaveLength(4);
  });
  it('exige un nom', () => {
    expect(patchProfil(formulaire([['nom', '  ']])).erreurs).toContain('Le nom est obligatoire.');
  });
});

describe('patchProfil — contact et offre groupes', () => {
  it('enregistre l’offre groupes avec des clés de tableau', () => {
    const { set, erreurs } = patchProfil(formulaire([
      ['nom', 'Navivoile'], ['telephone', '06 23 20 69 76'], ['email', 'contact@navivoile.com'],
      ['og_titre', 'Votre maxi-catamaran privatisé'], ['og_valeur', 'Jusqu’à 96'], ['og_legende', 'personnes'],
      ['og_valeur', ''], ['og_legende', ''], ['og_info', 'Départs de Canet'], ['og_info', ''],
      ['og_question', 'Minimum ?'], ['og_reponse', 'Non.'], ['og_question', ''], ['og_reponse', ''],
    ]));
    expect(erreurs).toEqual([]);
    expect(set).toMatchObject({ telephone: '06 23 20 69 76', email: 'contact@navivoile.com' });
    expect(set.offreGroupes).toEqual({
      titre: 'Votre maxi-catamaran privatisé',
      chiffres: [{ _key: 'chiffre0', _type: 'chiffre', valeur: 'Jusqu’à 96', legende: 'personnes' }],
      infos: ['Départs de Canet'],
      questions: [{ _key: 'question0', _type: 'question', question: 'Minimum ?', reponse: 'Non.' }],
    });
  });
  it('retire l’offre si tout est vide', () => {
    const { set, unset } = patchProfil(formulaire([['nom', 'X'], ['og_valeur', ''], ['og_question', '']]));
    expect(set.offreGroupes).toBeUndefined();
    expect(unset).toEqual(expect.arrayContaining(['offreGroupes', 'telephone', 'email']));
  });
  it('exige un titre, des réponses et un e-mail valide', () => {
    const { erreurs } = patchProfil(formulaire([['nom', 'X'], ['email', 'faux'], ['og_question', 'Minimum ?']]));
    expect(erreurs).toEqual(expect.arrayContaining([
      'Adresse e-mail de contact invalide.', 'Offre groupes : le titre est obligatoire.', 'Offre groupes : chaque question doit avoir sa réponse.',
    ]));
  });
});

describe('patchProfil — mots-clés de recherche', () => {
  it('découpe, nettoie et dédoublonne', () => {
    const { set } = patchProfil(formulaire([['nom', 'X'], ['motsCles', ' zoo, ferme ;zoo,, faune ']]));
    expect(set.motsCles).toEqual(['zoo', 'ferme', 'faune']);
  });
  it('limite à 10', () => {
    const { erreurs } = patchProfil(formulaire([['nom', 'X'], ['motsCles', Array.from({ length: 11 }, (_, i) => `m${i}`).join(',')]]));
    expect(erreurs).toContain('10 mots-clés de recherche maximum.');
  });
});
