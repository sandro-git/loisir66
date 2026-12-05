import type { APIRoute } from 'astro';
import { EMAIL_VALIDE } from '../../lib/promo';

export const prerender = false;

// « Me prévenir » (page Les Mercredis des loisirs) : inscription à une liste Brevo dédiée, distincte des promos.
// Variables d'environnement (Netlify) : BREVO_API_KEY, BREVO_MERCREDIS_LISTE_ID (numéro de la liste),
// BREVO_MERCREDIS_DOI_MODELE_ID (facultatif : modèle Brevo de double opt-in ; sans lui, inscription directe).

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
const INDISPONIBLE = 'L’inscription est momentanément indisponible. Merci de réessayer plus tard.';

export const POST: APIRoute = async ({ request, url }) => {
  let f: FormData;
  try { f = await request.formData(); } catch { return json(400, { ok: false, message: 'Requête invalide.' }); }
  if (String(f.get('bot-field') ?? '')) return json(200, { ok: true });

  const email = String(f.get('email') ?? '').trim().toLowerCase();
  if (!EMAIL_VALIDE.test(email) || email.length > 254) return json(400, { ok: false, message: 'Adresse e-mail invalide.' });

  const env = import.meta.env;
  const cle = env.BREVO_API_KEY;
  const liste = Number(env.BREVO_MERCREDIS_LISTE_ID);
  if (!cle || !Number.isInteger(liste) || liste <= 0) {
    console.error('[mercredis] configuration manquante (BREVO_API_KEY / BREVO_MERCREDIS_LISTE_ID)');
    return json(503, { ok: false, message: INDISPONIBLE });
  }
  const modele = Number(env.BREVO_MERCREDIS_DOI_MODELE_ID);
  const doubleOptin = Number.isInteger(modele) && modele > 0;

  const res = await fetch(`https://api.brevo.com/v3/contacts${doubleOptin ? '/doubleOptinConfirmation' : ''}`, {
    method: 'POST',
    headers: { 'api-key': cle, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(
      doubleOptin
        ? { email, includeListIds: [liste], templateId: modele, redirectionUrl: `${url.origin}/mercredis-des-loisirs?inscription=confirmee` }
        // updateEnabled : une adresse déjà connue est simplement ajoutée à la liste (pas d'erreur de doublon).
        : { email, listIds: [liste], updateEnabled: true },
    ),
  }).catch((e) => { console.error('[mercredis] Brevo injoignable', e); return null; });

  if (!res?.ok) {
    console.error('[mercredis] inscription Brevo refusée', res?.status, await res?.text().catch(() => ''));
    return json(502, { ok: false, message: INDISPONIBLE });
  }
  return json(200, {
    ok: true,
    message: doubleOptin
      ? 'Merci ! Confirmez votre inscription grâce au lien reçu par e-mail.'
      : 'Merci ! Vous serez prévenu(e) dès le lancement de la prochaine édition.',
  });
};
