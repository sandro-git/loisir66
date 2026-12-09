// Adresse de fiche (slug) fabriquée à partir du nom : minuscules, sans accents, mots séparés par des tirets.
// « Le Jardin Exotique de Ponteilla » → « le-jardin-exotique-de-ponteilla » ; « L’univers de Zabla » → « l-univers-de-zabla ».
// ⚠ Copie identique de studio/lib/slug.ts (vérifiée par tests/unit/slug.test.ts).

export const SLUG_VALIDE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function slugifier(texte: string, max = 96): string {
  const s = String(texte ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (s.length <= max) return s
  const coupe = s.slice(0, max)
  const tiret = coupe.lastIndexOf('-')
  return (tiret > max / 2 ? coupe.slice(0, tiret) : coupe).replace(/-+$/, '')
}

/** Première adresse libre : « nom », sinon « nom-2 », « nom-3 »… (deux structures du même nom). */
export function adresseLibre(base: string, prises: Iterable<string>): string {
  const deja = new Set(prises);
  if (!deja.has(base)) return base;
  let i = 2;
  while (deja.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}
