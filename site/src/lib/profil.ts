// Espace adhérent : champs que la structure peut modifier elle-même sur sa fiche (testé dans tests/unit/profil.test.ts).
// Branche, univers, territoires, itinérance et date d'adhésion restent gérés par l'APLPO dans le Studio.
import { CADRES, EXPERIENCES, GROUPES, PUBLICS, SAISONS } from './contenu';
import { LIMITES_GROUPES as LG } from './devis';
import { EMAIL_VALIDE } from './promo';

export const LIMITES = { accroche: 70, description: 600, activites: 4, motsCles: 10 };

type Lecteur = { get(k: string): FormDataEntryValue | null; getAll(k: string): FormDataEntryValue[] };

const texte = (f: Lecteur, k: string) => String(f.get(k) ?? '').trim();
const parmi = (f: Lecteur, k: string, valeurs: readonly string[]) =>
  f.getAll(k).map(String).filter((v) => valeurs.includes(v));

/** Construit le patch Sanity depuis le formulaire (valeurs hors référentiel ignorées, limites appliquées). */
export function patchProfil(f: Lecteur): { set: Record<string, unknown>; unset: string[]; erreurs: string[] } {
  const erreurs: string[] = [];
  const set: Record<string, unknown> = {};
  const unset: string[] = [];

  const nom = texte(f, 'nom');
  if (!nom) erreurs.push('Le nom est obligatoire.');
  else set.nom = nom;

  const accroche = texte(f, 'accroche');
  if (accroche.length > LIMITES.accroche) erreurs.push(`L’accroche dépasse ${LIMITES.accroche} caractères.`);
  const description = texte(f, 'description');
  if (description.length > LIMITES.description) erreurs.push(`La présentation dépasse ${LIMITES.description} caractères.`);
  const activites = f.getAll('activites').map((v) => String(v).trim()).filter(Boolean);
  if (activites.length > LIMITES.activites) erreurs.push(`${LIMITES.activites} activités maximum.`);

  const siteWeb = texte(f, 'siteWeb');
  if (siteWeb && !/^https?:\/\/[^\s]+\.[^\s]+/.test(siteWeb)) erreurs.push('L’adresse du site web doit commencer par https://');

  const champsTexte: Record<string, string> = { accroche, description, ville: texte(f, 'ville'), adresse: texte(f, 'adresse'), siteWeb };
  for (const [k, v] of Object.entries(champsTexte)) {
    if (v) set[k] = v;
    else unset.push(k);
  }

  set.activites = activites.slice(0, LIMITES.activites);
  set.publics = parmi(f, 'publics', Object.keys(PUBLICS));
  set.groupes = parmi(f, 'groupes', GROUPES);
  set.experiences = parmi(f, 'experiences', EXPERIENCES);
  set.cadres = parmi(f, 'cadres', CADRES);
  set.periodes = parmi(f, 'periodes', SAISONS);

  // Mots-clés de recherche invisibles : saisis séparés par des virgules.
  const motsCles = [...new Set(texte(f, 'motsCles').split(/[,;\n]/).map((m) => m.trim()).filter(Boolean))];
  if (motsCles.length > LIMITES.motsCles) erreurs.push(`${LIMITES.motsCles} mots-clés de recherche maximum.`);
  if (motsCles.some((m) => m.length > 40)) erreurs.push('Un mot-clé de recherche dépasse 40 caractères.');
  set.motsCles = motsCles;

  // Contact (onglet Groupes ; l'e-mail reçoit les demandes de devis)
  const telephone = texte(f, 'telephone');
  if (telephone && !/^[+\d][\d\s.()-]{5,}$/.test(telephone)) erreurs.push('Numéro de téléphone invalide.');
  const email = texte(f, 'email');
  if (email && !EMAIL_VALIDE.test(email)) erreurs.push('Adresse e-mail de contact invalide.');
  for (const [k, v] of Object.entries({ telephone, email })) {
    if (v) set[k] = v;
    else unset.push(k);
  }

  // Offre groupes
  const offre = offreGroupes(f, erreurs);
  if (offre) set.offreGroupes = offre;
  else unset.push('offreGroupes');

  return { set, unset, erreurs };
}

const tous = (f: Lecteur, k: string) => f.getAll(k).map((v) => String(v).trim());
const cle = (prefixe: string, i: number) => `${prefixe}${i}`;

/** Offre groupes depuis le formulaire ; null si tout est vide. Le titre est requis dès qu'un autre champ est rempli. */
function offreGroupes(f: Lecteur, erreurs: string[]): Record<string, unknown> | null {
  const surtitre = texte(f, 'og_surtitre');
  const titre = texte(f, 'og_titre');
  const texteOffre = texte(f, 'og_texte');
  const petitPlus = texte(f, 'og_petitPlus');
  const legendes = tous(f, 'og_legende');
  const chiffres = tous(f, 'og_valeur')
    .map((valeur, i) => ({ valeur, legende: legendes[i] ?? '' }))
    .filter((c) => c.valeur || c.legende);
  const infos = tous(f, 'og_info').filter(Boolean);
  const reponses = tous(f, 'og_reponse');
  const questions = tous(f, 'og_question')
    .map((question, i) => ({ question, reponse: reponses[i] ?? '' }))
    .filter((q) => q.question || q.reponse);

  const vide = !surtitre && !titre && !texteOffre && !petitPlus && !chiffres.length && !infos.length && !questions.length;
  if (vide) return null;

  const n = erreurs.length;
  if (!titre) erreurs.push('Offre groupes : le titre est obligatoire.');
  if (surtitre.length > LG.surtitre) erreurs.push(`Offre groupes : le surtitre dépasse ${LG.surtitre} caractères.`);
  if (titre.length > LG.titre) erreurs.push(`Offre groupes : le titre dépasse ${LG.titre} caractères.`);
  if (texteOffre.length > LG.texte) erreurs.push(`Offre groupes : la présentation dépasse ${LG.texte} caractères.`);
  if (petitPlus.length > LG.petitPlus) erreurs.push(`Offre groupes : « Le petit plus » dépasse ${LG.petitPlus} caractères.`);
  if (chiffres.length > LG.chiffres) erreurs.push(`Offre groupes : ${LG.chiffres} chiffres clés maximum.`);
  if (chiffres.some((c) => !c.valeur)) erreurs.push('Offre groupes : chaque chiffre clé doit avoir une valeur.');
  if (chiffres.some((c) => c.valeur.length > LG.valeur || c.legende.length > LG.legende)) erreurs.push(`Offre groupes : chiffre clé trop long (${LG.valeur} caractères pour la valeur, ${LG.legende} pour la légende).`);
  if (infos.length > LG.infos) erreurs.push(`Offre groupes : ${LG.infos} infos pratiques maximum.`);
  if (infos.some((x) => x.length > LG.info)) erreurs.push(`Offre groupes : une info pratique dépasse ${LG.info} caractères.`);
  if (questions.length > LG.questions) erreurs.push(`Offre groupes : ${LG.questions} questions maximum.`);
  if (questions.some((q) => !q.question || !q.reponse)) erreurs.push('Offre groupes : chaque question doit avoir sa réponse.');
  if (erreurs.length > n) return null;

  const offre: Record<string, unknown> = { titre };
  if (surtitre) offre.surtitre = surtitre;
  if (texteOffre) offre.texte = texteOffre;
  if (petitPlus) offre.petitPlus = petitPlus;
  if (chiffres.length) offre.chiffres = chiffres.map((c, i) => ({ _key: cle('chiffre', i), _type: 'chiffre', valeur: c.valeur, ...(c.legende ? { legende: c.legende } : {}) }));
  if (infos.length) offre.infos = infos;
  if (questions.length) offre.questions = questions.map((q, i) => ({ _key: cle('question', i), _type: 'question', ...q }));
  return offre;
}
