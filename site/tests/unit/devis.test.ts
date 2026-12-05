import { describe, expect, it } from 'vitest';
import { aOffreGroupes, construireEmailDevis, lireDemande, typesEvenement } from '../../src/lib/devis';

const formulaire = (champs: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(champs)) f.append(k, v);
  return f;
};
const valide = { prenom: 'Léa', nom: 'Martin', email: 'lea@exemple.fr', message: 'Sortie en juin pour 30 personnes.' };

describe('offre groupes', () => {
  it('n’affiche l’onglet que si l’offre a un titre', () => {
    expect(aOffreGroupes(null)).toBe(false);
    expect(aOffreGroupes({ titre: '  ' })).toBe(false);
    expect(aOffreGroupes({ titre: 'Votre maxi-catamaran privatisé' })).toBe(true);
  });
  it('propose les groupes de la fiche puis « Autre »', () => {
    expect(typesEvenement({ groupes: ['Entreprises & équipes'], publics: ['Team building'] }))
      .toEqual(['Entreprises & équipes', 'Team building', 'Autre']);
    expect(typesEvenement({})).toEqual(['Autre']);
  });
});

describe('lireDemande', () => {
  const types = ['Anniversaires', 'Autre'];
  it('accepte une demande complète', () => {
    const { demande, erreurs } = lireDemande(formulaire({ ...valide, type: 'Anniversaires', personnes: '30', telephone: '06 23 20 69 76' }), types);
    expect(erreurs).toEqual([]);
    expect(demande).toMatchObject({ prenom: 'Léa', type: 'Anniversaires', personnes: '30' });
  });
  it('ramène un type inconnu à « Autre »', () => {
    expect(lireDemande(formulaire({ ...valide, type: 'Inventé' }), types).demande.type).toBe('Autre');
  });
  it('signale les champs manquants ou invalides', () => {
    const { erreurs } = lireDemande(formulaire({ prenom: 'Léa', email: 'pas-un-email', personnes: 'trente', telephone: 'abc' }), types);
    expect(erreurs).toHaveLength(5);
  });
});

describe('construireEmailDevis', () => {
  it('échappe le contenu saisi et reprend les informations', () => {
    const { demande } = lireDemande(formulaire({ ...valide, message: '<script>x</script>', type: 'Autre' }), ['Autre']);
    const { sujet, html, texte } = construireEmailDevis(demande, { nomAdherent: 'Navivoile', urlFiche: 'https://loisir66.netlify.app/loisirs66/navivoile' });
    expect(sujet).toBe('Demande de devis groupe – Léa Martin');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(texte).toContain('E-mail : lea@exemple.fr');
  });
});
