// Onglet « Groupes » de la fiche : offre groupes + demande de devis envoyée à l'adhérent (testé dans tests/unit/devis.test.ts).
import { groupesEffectifs } from './contenu';
import { EMAIL_VALIDE, echapper } from './promo';

export type OffreGroupes = {
  surtitre?: string | null;
  titre?: string | null;
  texte?: string | null;
  chiffres?: { _key?: string; valeur?: string | null; legende?: string | null }[] | null;
  infos?: string[] | null;
  petitPlus?: string | null;
  questions?: { _key?: string; question?: string | null; reponse?: string | null }[] | null;
};

/** Limites communes au Studio et à l'espace adhérent. */
export const LIMITES_GROUPES = { surtitre: 40, titre: 70, texte: 400, chiffres: 3, valeur: 20, legende: 40, infos: 3, info: 90, petitPlus: 200, questions: 6 };

/** L'onglet n'apparaît que si l'offre a un titre. */
export const aOffreGroupes = (o?: OffreGroupes | null): o is OffreGroupes => !!o?.titre?.trim();

/** Types d'événement proposés dans le formulaire : groupes cochés sur la fiche, puis « Autre ». */
export function typesEvenement(a: { groupes?: string[] | null; publics?: string[] | null }): string[] {
  return [...groupesEffectifs(a), 'Autre'];
}

export type DemandeDevis = {
  prenom: string; nom: string; email: string; telephone: string;
  type: string; personnes: string; message: string;
};

type Lecteur = { get(k: string): FormDataEntryValue | null };
const champ = (f: Lecteur, k: string, max: number) => String(f.get(k) ?? '').trim().slice(0, max);

/** Lit et valide le formulaire de devis. */
export function lireDemande(f: Lecteur, types: string[]): { demande: DemandeDevis; erreurs: string[] } {
  const demande: DemandeDevis = {
    prenom: champ(f, 'prenom', 80),
    nom: champ(f, 'nom', 80),
    email: champ(f, 'email', 254),
    telephone: champ(f, 'telephone', 30),
    type: champ(f, 'type', 80),
    personnes: champ(f, 'personnes', 6),
    message: champ(f, 'message', 3000),
  };
  const erreurs: string[] = [];
  if (!demande.prenom || !demande.nom) erreurs.push('Merci d’indiquer vos prénom et nom.');
  if (!EMAIL_VALIDE.test(demande.email)) erreurs.push('Adresse e-mail invalide.');
  if (demande.telephone && !/^[+\d][\d\s.()-]{5,}$/.test(demande.telephone)) erreurs.push('Numéro de téléphone invalide.');
  if (demande.type && !types.includes(demande.type)) demande.type = 'Autre';
  if (demande.personnes && !/^\d{1,5}$/.test(demande.personnes)) erreurs.push('Le nombre de personnes doit être un nombre.');
  if (!demande.message) erreurs.push('Merci de décrire votre projet.');
  return { demande, erreurs };
}

/** E-mail reçu par l'adhérent (réponse directe au demandeur via Reply-To). */
export function construireEmailDevis(d: DemandeDevis, opts: { nomAdherent: string; urlFiche: string }): { sujet: string; html: string; texte: string } {
  const qui = `${d.prenom} ${d.nom}`;
  const sujet = `Demande de devis groupe${d.type && d.type !== 'Autre' ? ` – ${d.type}` : ''} – ${qui}`;
  const lignes: [string, string][] = [
    ['Nom', qui],
    ['E-mail', d.email],
    ...(d.telephone ? [['Téléphone', d.telephone] as [string, string]] : []),
    ...(d.type ? [['Type d’événement', d.type] as [string, string]] : []),
    ...(d.personnes ? [['Nombre de personnes estimé', d.personnes] as [string, string]] : []),
  ];

  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f8f6f2;font-family:Arial,Helvetica,sans-serif;color:#26272b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#368db3;color:#ffffff;padding:20px 24px;font-size:18px;font-weight:bold">APLPO – Activités et Loisirs 66</td></tr>
<tr><td style="padding:24px">
  <h1 style="margin:0 0 12px;font-size:22px">Nouvelle demande de devis groupe</h1>
  <p style="margin:0 0 16px;line-height:1.6">Bonjour, une demande a été envoyée depuis votre fiche ${echapper(opts.nomAdherent)} sur Loisirs 66. Répondez directement à cet e-mail pour contacter ${echapper(qui)}.</p>
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px">
    ${lignes.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#6b6e75;vertical-align:top">${echapper(k)}</td><td style="padding:4px 0;font-weight:600">${echapper(v)}</td></tr>`).join('\n    ')}
  </table>
  <div style="padding:16px;background:#f8f6f2;border-radius:12px;line-height:1.6">${echapper(d.message).replace(/\n/g, '<br>')}</div>
  <p style="margin:24px 0 0;font-size:13px;color:#6b6e75">Demande envoyée depuis <a href="${echapper(opts.urlFiche)}" style="color:#2a7598">${echapper(opts.urlFiche.replace(/^https?:\/\//, ''))}</a>.</p>
</td></tr></table></td></tr></table></body></html>`;

  const texte = [
    `Nouvelle demande de devis groupe – fiche ${opts.nomAdherent} (Loisirs 66)`,
    `Répondez directement à cet e-mail pour contacter ${qui}.`,
    ``,
    ...lignes.map(([k, v]) => `${k} : ${v}`),
    ``,
    d.message,
    ``,
    opts.urlFiche,
  ].join('\n');

  return { sujet, html, texte };
}
