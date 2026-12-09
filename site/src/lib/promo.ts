// Codes promo / campagnes (cahier des charges §10) : logique pure, testée dans tests/unit/promo.test.ts.

export type Offre = {
  tarifPublic?: string | null;
  tarifPromo?: string | null;
  conditions?: string | null;
  rubrique?: string | null;
  debut?: string | null;
  fin?: string | null;
  adherent?: { nom?: string | null; slug?: string | null; ville?: string | null; siteWeb?: string | null } | null;
};

export type Campagne = {
  nom: string;
  etat?: string | null;
  debut?: string | null;
  fin?: string | null;
  sujet?: string | null;
  titre?: string | null;
  message?: string | null;
  lienDocument?: string | null;
  offres?: Offre[] | null;
};

/** Code saisi → forme comparable (sans espaces, minuscules). */
export function normaliserCode(code: string): string {
  return code.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}

/** Requête (jeton serveur requis : les campagnes sont des documents privés « campagnes.* »). */
export const CAMPAGNE_PAR_CODE_QUERY = `*[_type == "campagne" && etat == "active"
  && count(codes[lower(@) == $code]) > 0
  && (!defined(debut) || debut <= $aujourdhui) && (!defined(fin) || fin >= $aujourdhui)
] | order(_updatedAt desc)[0]{
  nom, etat, debut, fin, sujet, titre, message, lienDocument,
  "offres": offres[]{ tarifPublic, tarifPromo, conditions, rubrique, debut, fin,
    "adherent": adherent->{ nom, "slug": slug.current, ville, siteWeb } }
}`;

/** Campagnes où figure un adhérent (espace adhérent « Mes campagnes »), réduites à SES offres. */
export const MES_CAMPAGNES_QUERY = `*[_type == "campagne" && etat in ["active", "terminee"] && $id in offres[].adherent._ref]
  | order(coalesce(debut, _createdAt) desc){
  nom, etat, debut, fin, codes,
  "offres": offres[adherent._ref == $id]{ tarifPublic, tarifPromo, conditions, debut, fin }
}`;

/** Date du jour à Paris au format AAAA-MM-JJ. */
export function aujourdhuiParis(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d);
}

/** Une offre est encore valable aujourd'hui (dates de l'offre, facultatives). */
export function offreValable(o: Offre, aujourdhui: string): boolean {
  return (!o.debut || o.debut <= aujourdhui) && (!o.fin || o.fin >= aujourdhui);
}

export const echapper = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const dateFr = (iso?: string | null) => (iso ? iso.split('-').reverse().join('/') : '');

function periode(debut?: string | null, fin?: string | null): string {
  if (debut && fin) return `du ${dateFr(debut)} au ${dateFr(fin)}`;
  if (fin) return `jusqu’au ${dateFr(fin)}`;
  if (debut) return `à partir du ${dateFr(debut)}`;
  return '';
}

/** Rubriques proposées pour classer les offres dans l'e-mail (modèle de Jessica). */
export const RUBRIQUES_OFFRES = [
  'Parcs animaliers et découverte',
  'Loisirs indoor',
  'Activités nautiques',
  'Aventure et pleine nature',
  'Découverte et patrimoine',
  'Bien-être et équitation',
];

export const TITRE_EMAIL_DEFAUT = 'Bonne nouvelle, votre code a fonctionné ! 🎉';
export const MESSAGE_EMAIL_DEFAUT =
  'Voici tout ce qui vous attend grâce au partenariat conclu avec votre organisme : une sélection de réductions et avantages proposés par les membres de l’APLPO (Association des Professionnels de Loisirs des Pyrénées-Orientales), les pros du loisir dans le 66 !\n\n'
  + 'Petite précision avant de foncer : pensez à vous munir d’un justificatif d’éligibilité (carte d’adhérent, attestation, etc.), les modalités pouvant varier selon l’établissement.\n'
  + 'Prêt(e) à passer un bon moment ? On vous laisse découvrir tout ça 👇';

/** Offres valables regroupées par rubrique, dans l'ordre de RUBRIQUES_OFFRES puis des autres rubriques. */
export function grouperOffres(offres: Offre[]): { rubrique: string; offres: Offre[] }[] {
  const groupes = new Map<string, Offre[]>();
  for (const o of offres) {
    const r = o.rubrique?.trim() || 'Autres avantages';
    groupes.set(r, [...(groupes.get(r) ?? []), o]);
  }
  const rang = (r: string) => { const i = RUBRIQUES_OFFRES.indexOf(r); return i === -1 ? (r === 'Autres avantages' ? 999 : 100) : i; };
  return [...groupes.entries()].sort(([a], [b]) => rang(a) - rang(b)).map(([rubrique, offres]) => ({ rubrique, offres }));
}

/** Contenu de l'e-mail envoyé au visiteur (HTML simple compatible messageries + version texte), sur le modèle transmis par Jessica. */
export function construireEmail(
  c: Campagne,
  opts: { siteUrl: string; aujourdhui: string; nom?: (n: string) => string; instagram?: string | null; linkedin?: string | null },
): { sujet: string; html: string; texte: string } {
  const nom = (o: Offre) => (opts.nom ?? ((n: string) => n))(o.adherent!.nom!);
  const offres = (c.offres ?? []).filter((o) => o.adherent?.nom && offreValable(o, opts.aujourdhui));
  const groupes = grouperOffres(offres);
  const sujet = c.sujet || 'Vos offres loisirs dans le 66';
  const titre = c.titre?.trim() || TITRE_EMAIL_DEFAUT;
  const intro = c.message?.trim() || MESSAGE_EMAIL_DEFAUT;
  const lienFiche = (o: Offre) => (o.adherent?.slug ? `${opts.siteUrl}/loisirs66/${o.adherent.slug}` : o.adherent?.siteWeb ?? '');
  const avantage = (o: Offre) => [o.tarifPromo, o.tarifPublic && `au lieu de ${o.tarifPublic}`].filter(Boolean).join(' ');
  const paragraphes = (t: string) =>
    t.split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px;line-height:1.6">${echapper(p).replace(/\n/g, '<br>')}</p>`).join('');

  const ligneHtml = (o: Offre) => {
    const lien = lienFiche(o);
    const n = lien ? `<a href="${echapper(lien)}" style="color:#26272b">${echapper(nom(o))}</a>` : echapper(nom(o));
    const details = [o.conditions && echapper(o.conditions).replace(/\n/g, '<br>'), periode(o.debut, o.fin) && `Valable ${periode(o.debut, o.fin)}`]
      .filter(Boolean).join(' · ');
    return `<li style="margin:0 0 6px;line-height:1.5">${n}${avantage(o) ? ` : ${echapper(avantage(o))}` : ''}${details ? `<br><span style="color:#6b6e75;font-size:13px">${details}</span>` : ''}</li>`;
  };
  const listeHtml = groupes
    .map((g) => `<h2 style="margin:22px 0 6px;font-size:17px;font-weight:normal;color:#e07360">${echapper(g.rubrique)}</h2>
<ul style="margin:0;padding-left:20px">${g.offres.map(ligneHtml).join('')}</ul>`)
    .join('\n');
  const reseaux = [opts.instagram && `<a href="${echapper(opts.instagram)}" style="color:#2a7598">Instagram</a>`, opts.linkedin && `<a href="${echapper(opts.linkedin)}" style="color:#2a7598">LinkedIn</a>`]
    .filter(Boolean).join(' · ');

  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f8f6f2;font-family:Arial,Helvetica,sans-serif;color:#26272b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="padding:32px 28px 8px;text-align:center">
  <h1 style="margin:0 0 20px;font-size:28px;line-height:1.25;font-weight:normal;color:#e07360">${echapper(titre)}</h1>
  ${paragraphes(intro)}
  ${periode(c.debut, c.fin) ? `<p style="margin:0 0 14px;color:#6b6e75;font-size:14px">Offres valables ${periode(c.debut, c.fin)}.</p>` : ''}
  ${c.lienDocument ? `<p style="margin:6px 0 10px"><a href="${echapper(c.lienDocument)}" style="display:inline-block;background:#e07360;color:#26272b;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">Voir le document des offres</a></p>` : ''}
</td></tr>
${groupes.length ? `<tr><td style="padding:0 28px 12px">${listeHtml}</td></tr>` : ''}
<tr><td style="padding:24px 28px 30px;text-align:center;font-size:14px;line-height:1.6">
  <p style="margin:0 0 6px">Soyez les premiers informés de nos actualités et concours sympas ! 🤩</p>
  ${reseaux ? `<p style="margin:0 0 16px">Suivez-nous sur ${reseaux}</p>` : ''}
  <p style="margin:0"><a href="${opts.siteUrl}/recherche" style="display:inline-block;border:1px solid #26272b;color:#26272b;text-decoration:none;padding:10px 18px;border-radius:999px">Découvrez nos membres →</a></p>
</td></tr>
<tr><td style="background:#f8f6f2;padding:14px 28px;font-size:12px;line-height:1.5;color:#6b6e75;text-align:center">
  Vous recevez cet e-mail car vous avez saisi un code promo sur <a href="${opts.siteUrl}" style="color:#2a7598">${opts.siteUrl.replace(/^https?:\/\//, '')}</a>. Présentez ce message ou votre code auprès du professionnel.
</td></tr></table></td></tr></table></body></html>`;

  const texte = [
    titre,
    ``,
    intro,
    periode(c.debut, c.fin) ? `\nOffres valables ${periode(c.debut, c.fin)}.` : '',
    c.lienDocument ? `\nDocument des offres : ${c.lienDocument}` : '',
    ...groupes.flatMap((g) => [
      ``,
      g.rubrique.toUpperCase(),
      ...g.offres.map((o) =>
        [
          `• ${nom(o)}${avantage(o) ? ` : ${avantage(o)}` : ''}`,
          o.conditions ?? '',
          periode(o.debut, o.fin) && `Valable ${periode(o.debut, o.fin)}`,
          lienFiche(o),
        ].filter(Boolean).join('\n  '),
      ),
    ]),
    ``,
    `Soyez les premiers informés de nos actualités et concours sympas !`,
    [opts.instagram, opts.linkedin].filter(Boolean).join('\n'),
    `Découvrez nos membres : ${opts.siteUrl}/recherche`,
  ].filter((l) => l !== '').join('\n');

  return { sujet, html, texte };
}

/** Message affiché sous le formulaire quand le code n'est pas reconnu (modèle « Oups » de Jessica). */
export const MESSAGE_CODE_INCONNU =
  'Oups, ce code ne nous dit rien ! Il ne correspond à aucun partenariat actif pour le moment : vérifiez-le auprès de votre organisme ou de la personne qui vous l’a transmis.';

export const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
