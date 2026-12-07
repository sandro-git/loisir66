import type { APIRoute } from 'astro';
import { sanityClient } from '../../lib/sanity.js';
import { aOffreGroupes, construireEmailDevis, lireDemande, typesEvenement } from '../../lib/devis';
import { EMAIL_VALIDE } from '../../lib/promo';
import { nomLisible } from '../../lib/contenu';

export const prerender = false;

// Formulaire « Demander un devis » (onglet Groupes d'une fiche) → e-mail à l'adhérent via Brevo,
// avec le demandeur en Reply-To et l'APLPO en copie cachée.
// Variables d'environnement (Netlify) : BREVO_API_KEY, PROMO_EXPEDITEUR_EMAIL (expéditeur validé dans Brevo),
// PROMO_EXPEDITEUR_NOM (facultatif), DEVIS_COPIE_EMAIL (facultatif, sinon PROMO_EXPEDITEUR_EMAIL).

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
const INDISPONIBLE = 'Le service est momentanément indisponible. Merci de contacter directement le professionnel.';

export const POST: APIRoute = async ({ request, url }) => {
  let f: FormData;
  try { f = await request.formData(); } catch { return json(400, { ok: false, message: 'Requête invalide.' }); }

  // Pot de miel anti-robots : on répond « ok » sans rien faire.
  if (String(f.get('bot-field') ?? '')) return json(200, { ok: true });

  const slug = String(f.get('slug') ?? '').trim();
  if (!slug || slug.length > 96 || !sanityClient) return json(400, { ok: false, message: 'Requête invalide.' });

  let a: any;
  try {
    a = await sanityClient.fetch(
      `*[_type == "adherent" && slug.current == $slug && !(_id in path("drafts.**"))][0]{ nom, email, groupes, publics, offreGroupes }`,
      { slug },
    );
  } catch (e) {
    console.error('[devis] lecture Sanity impossible', e);
    return json(503, { ok: false, message: INDISPONIBLE });
  }
  if (!a || !aOffreGroupes(a.offreGroupes) || !EMAIL_VALIDE.test(a.email ?? '')) {
    return json(404, { ok: false, message: 'Ce professionnel ne reçoit pas de demandes de devis en ligne.' });
  }

  const { demande, erreurs } = lireDemande(f, typesEvenement(a));
  if (erreurs.length) return json(400, { ok: false, message: erreurs.join(' ') });

  const env = import.meta.env;
  const cleBrevo = env.BREVO_API_KEY;
  const expediteur = env.PROMO_EXPEDITEUR_EMAIL;
  if (!cleBrevo || !expediteur) {
    console.error('[devis] configuration manquante (BREVO_API_KEY / PROMO_EXPEDITEUR_EMAIL)');
    return json(503, { ok: false, message: INDISPONIBLE });
  }
  const copie = env.DEVIS_COPIE_EMAIL || expediteur;
  const nom = nomLisible(a.nom ?? '');

  const { sujet, html, texte } = construireEmailDevis(demande, { nomAdherent: nom, urlFiche: `${url.origin}/loisirs66/${slug}` });
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': cleBrevo, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: expediteur, name: env.PROMO_EXPEDITEUR_NOM || 'APLPO – Loisirs 66' },
      to: [{ email: a.email, name: nom }],
      ...(copie.toLowerCase() !== a.email.toLowerCase() ? { bcc: [{ email: copie }] } : {}),
      replyTo: { email: demande.email, name: `${demande.prenom} ${demande.nom}` },
      subject: sujet,
      htmlContent: html,
      textContent: texte,
      tags: ['devis-groupe'],
    }),
  }).catch((e) => { console.error('[devis] Brevo injoignable', e); return null; });

  if (!res?.ok) {
    console.error('[devis] envoi Brevo refusé', res?.status, await res?.text().catch(() => ''));
    return json(502, { ok: false, message: 'L’envoi a échoué, merci de réessayer.' });
  }
  return json(200, { ok: true, message: `Merci ! Votre demande a été transmise à ${nom}, qui vous répondra directement.` });
};
