import { expect, test, type Page } from '@playwright/test';

// Un test (au moins) par fonctionnalité des PR #4 (maquettes APLPO, relecture du 25/11)
// et #5 (relecture du 07/12). Les données viennent du Sanity de production :
//   navivoile  → offre groupes + e-mail (formulaire de devis)
//   fantassia-parc-de-la-feerie → offre groupes SANS e-mail (pas de formulaire)
// Aucun test n'envoie de vrai e-mail : les appels aux API restent sur des cas refusés.

// Site déployé (preview Netlify ou domaine officiel) : les redirections de netlify.toml y sont actives.
const SURNETLIFY = !!process.env.BASE_URL;

// ——————————————————————————————— PR #5 — relecture du 07/12

test.describe('accueil (relecture du 07/12)', () => {
  test('la barre de recherche fixe apparaît au défilement et disparaît en haut', async ({ page }) => {
    await page.goto('/');
    const barre = page.locator('#barre-fixe');
    await expect(barre).toHaveAttribute('aria-hidden', 'true');
    await page.locator('#territoires').scrollIntoViewIfNeeded();
    await expect(barre).toHaveAttribute('aria-hidden', 'false');
    await expect(barre.getByRole('searchbox')).toBeVisible();
    await page.evaluate(() => scrollTo(0, 0));
    await expect(barre).toHaveAttribute('aria-hidden', 'true');
  });

  test('la barre fixe lance une recherche', async ({ page }) => {
    await page.goto('/');
    await page.locator('#territoires').scrollIntoViewIfNeeded();
    const barre = page.locator('#barre-fixe');
    await expect(barre).toHaveAttribute('aria-hidden', 'false');
    await barre.getByRole('searchbox').fill('kayak');
    await barre.getByRole('button', { name: 'Rechercher' }).click();
    await expect(page).toHaveURL(/\/recherche\?q=kayak$/);
  });

  test('balayer la photo du bandeau change de photo (mobile)', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'geste tactile');
    await page.goto('/');
    const active = () => page.evaluate(() => [...document.querySelectorAll('.hero-slide')].findIndex((s) => s.classList.contains('opacity-100')));
    test.skip((await page.locator('.hero-slide').count()) < 2, 'une seule photo dans le bandeau');
    expect(await active()).toBe(0);
    const box = (await page.locator('[data-hero]').boundingBox())!;
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    const glisser = async (de: number, a: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: de, y }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a, y }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await glisser(box.x + box.width - 30, box.x + 40); // vers la gauche → photo suivante
    await expect.poll(active).toBe(1);
    await glisser(box.x + 40, box.x + box.width - 30); // vers la droite → photo précédente
    await expect.poll(active).toBe(0);
  });

  test('« Zoom sur » : lien Instagram dans un nouvel onglet, placé avant Instagram', async ({ page }) => {
    await page.goto('/');
    const zoom = page.locator('#zoom');
    // L'encart se retire seul à sa date de fin (testé en unitaire : zoomActif) : absent = rien à vérifier.
    test.skip((await zoom.count()) === 0, 'aucun « Zoom sur » actif dans le Studio');
    await expect(zoom.getByRole('heading', { level: 2 })).toContainText('Zoom sur');
    const lien = zoom.getByRole('link');
    await expect(lien).toHaveAttribute('target', '_blank');
    await expect(lien).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(lien).toHaveAttribute('href', /^https:\/\//);
    const ordre = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('section[id]')].map((s) => s.id);
      return { zoom: ids.indexOf('zoom'), territoires: ids.indexOf('territoires'), instagram: ids.indexOf('instagram') };
    });
    expect(ordre.zoom).toBeGreaterThan(ordre.territoires);
    if (ordre.instagram !== -1) expect(ordre.zoom).toBeLessThan(ordre.instagram);
  });

  test('aucun débordement horizontal de l’accueil (320 px)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test('les étiquettes corail des cartes s’affichent en entier', async ({ page }) => {
  await page.goto('/recherche');
  const coupees = await page.locator('#cards-grid .activity-card span.bg-corail').evaluateAll((els) =>
    els.filter((e) => e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis').map((e) => e.textContent),
  );
  expect(coupees).toEqual([]);
});

test('les QR codes des cartes postales (/activités-du-66) mènent à la recherche', async ({ request }) => {
  test.skip(!SURNETLIFY, 'redirection Netlify : testée sur la preview ou la production (BASE_URL)');
  for (const chemin of ['/activit%C3%A9s-du-66', '/activites-du-66']) {
    const r = await request.get(chemin, { maxRedirects: 0 });
    expect(r.status(), chemin).toBe(301);
    expect(r.headers()['location'], chemin).toMatch(/\/recherche$/);
  }
});

// ——————————————————————————————— PR #4 — fiche : onglet Groupes et devis

const ongletGroupes = (page: Page) => page.getByRole('tab', { name: 'Groupes' });

test.describe('fiche : offre groupes', () => {
  test('les onglets « L’activité » / « Groupes » basculent les panneaux', async ({ page }) => {
    await page.goto('/loisirs66/navivoile');
    await expect(page.getByRole('tab', { name: 'L’activité' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#panneau-groupes')).toBeHidden();
    await ongletGroupes(page).click();
    await expect(ongletGroupes(page)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#panneau-groupes')).toBeVisible();
    await expect(page.locator('#panneau-activite')).toBeHidden();
  });

  test('#groupes et #devis ouvrent directement l’onglet Groupes', async ({ page }) => {
    for (const ancre of ['#groupes', '#devis']) {
      await page.goto(`/loisirs66/navivoile${ancre}`);
      await expect(ongletGroupes(page), ancre).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('#form-devis'), ancre).toBeVisible();
    }
  });

  test('la carte « Vous venez à plusieurs ? » ouvre l’onglet Groupes', async ({ page }) => {
    await page.goto('/loisirs66/navivoile');
    await page.locator('[data-vers-groupes]').click();
    await expect(ongletGroupes(page)).toHaveAttribute('aria-selected', 'true');
  });

  test('questions fréquentes dépliables et formulaire de devis complet', async ({ page }) => {
    await page.goto('/loisirs66/navivoile#groupes');
    const questions = page.locator('#panneau-groupes details');
    expect(await questions.count()).toBeGreaterThan(0);
    await expect(questions.first()).toHaveAttribute('open', '');
    const form = page.locator('#form-devis');
    await expect(form.locator('input[name="email"]')).toHaveAttribute('required', '');
    expect(await form.locator('select[name="type"] option').allTextContents()).toContain('Autre');
  });

  test('un envoi vide est bloqué dans le navigateur (aucune requête)', async ({ page }) => {
    await page.goto('/loisirs66/navivoile#devis');
    let appel = false;
    page.on('request', (r) => { if (r.url().includes('/api/devis')) appel = true; });
    await page.locator('#form-devis button[type="submit"]').click();
    await page.waitForTimeout(500);
    expect(appel).toBe(false);
  });

  test('sans e-mail de contact, l’offre groupes s’affiche sans formulaire de devis', async ({ page }) => {
    await page.goto('/loisirs66/fantassia-parc-de-la-feerie#groupes');
    await expect(page.locator('#panneau-groupes')).toBeVisible();
    await expect(page.locator('#form-devis')).toHaveCount(0);
  });
});

test.describe('API de demande de devis (/api/devis)', () => {
  const envoyer = (request: any, champs: Record<string, string>) => request.post('/api/devis', { multipart: champs });

  test('refuse une demande sans fiche', async ({ request }) => {
    const r = await envoyer(request, { email: 'a@exemple.fr' });
    expect(r.status()).toBe(400);
  });

  test('ignore silencieusement les robots (pot de miel)', async ({ request }) => {
    const r = await envoyer(request, { slug: 'navivoile', 'bot-field': 'spam' });
    expect(r.status()).toBe(200);
  });

  test('refuse une demande incomplète sans rien envoyer', async ({ request }) => {
    const r = await envoyer(request, { slug: 'navivoile', email: 'pas-un-email' });
    expect([400, 503]).toContain(r.status());
    expect((await r.json()).ok).toBe(false);
  });

  test('refuse une fiche sans offre groupes ni e-mail', async ({ request }) => {
    const r = await envoyer(request, { slug: 'fiche-inexistante-e2e', email: 'a@exemple.fr' });
    expect([404, 503]).toContain(r.status());
  });
});

// ——————————————————————————————— PR #4 — pages À propos, Mercredis, pages légales

test.describe('À propos', () => {
  test('présentation, objectifs, bureau relié aux fiches, actions et adhésion', async ({ page }) => {
    await page.goto('/a-propos');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Faire rayonner');
    await expect(page.getByRole('heading', { name: 'Nos objectifs' })).toBeVisible();
    const fiches = page.locator('#bureau a[href^="/loisirs66/"]');
    expect(await fiches.count()).toBeGreaterThan(0);
    const href = await fiches.first().getAttribute('href');
    expect((await page.request.get(href!)).status()).toBe(200);
    await expect(page.locator('#nos-actions')).toBeVisible();
    await expect(page.locator('#nous-rejoindre')).toBeVisible();
  });
});

test('À propos : aucun lien vers une fiche supprimée, une structure sans fiche s’affiche sans lien', async ({ page }) => {
  await page.goto('/a-propos');
  const liens = await page.locator('#about-page a[href^="/loisirs66/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')!))]);
  for (const href of liens) {
    // Une fiche inconnue redirige vers l'accueil : on refuse la redirection pour la détecter.
    expect((await page.request.get(href, { maxRedirects: 0 })).status(), href).toBe(200);
  }
  // Ex. un représentant dont la structure n'est plus membre : nom visible, pas de lien.
  const sansLien = page.locator('.ap-rep-structure:not(:has(a))');
  for (const texte of await sansLien.allTextContents()) expect(texte.trim().length).toBeGreaterThan(0);
});

test.describe('Les Mercredis des loisirs', () => {
  test('la page présente l’édition, le mode d’emploi et les questions', async ({ page }) => {
    await page.goto('/mercredis-des-loisirs');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Les Mercredis');
    await expect(page.getByRole('heading', { name: 'Comment en profiter ?' })).toBeVisible();
    // Le programme n'apparaît qu'une fois l'édition « annoncée » dans le Studio.
    const annoncee = (await page.locator('#programme').count()) > 0;
    if (annoncee) await expect(page.locator('#programme')).toBeVisible();
    await expect(page.locator('details').first()).toBeVisible();
  });

  test('le formulaire « Me prévenir » refuse une adresse invalide', async ({ page }) => {
    await page.goto('/mercredis-des-loisirs');
    test.skip((await page.locator('#md-notify-form').count()) === 0, 'liste Brevo non configurée ici');
    await page.fill('#md-notify-email', 'pas-un-email');
    let appel = false;
    page.on('request', (r) => { if (r.url().includes('/api/mercredis')) appel = true; });
    await page.locator('#md-notify-form button[type="submit"]').click();
    await page.waitForTimeout(500);
    expect(appel).toBe(false);
  });

  test('l’API refuse une adresse invalide et ignore les robots', async ({ request }) => {
    expect((await request.post('/api/mercredis', { multipart: { email: 'pas-un-email' } })).status()).toBe(400);
    expect((await request.post('/api/mercredis', { multipart: { 'bot-field': 'spam', email: 'a@exemple.fr' } })).status()).toBe(200);
  });
});

test.describe('pied de page et pages légales', () => {
  test('les liens du pied de page mènent à des pages existantes', async ({ page }) => {
    await page.goto('/');
    const pied = page.locator('footer');
    for (const nom of ['Les Mercredis des loisirs', 'À propos', 'Mentions légales', 'Politique de confidentialité', 'Politique de cookies']) {
      const href = await pied.getByRole('link', { name: nom, exact: true }).getAttribute('href');
      expect((await page.request.get(href!)).status(), nom).toBe(200);
    }
  });

  test('pages légales : nom du site corrigé et texte mis en forme', async ({ page }) => {
    for (const chemin of ['/mentions-legales', '/confidentialite', '/cookies']) {
      await page.goto(chemin);
      await expect(page.locator('.contenu'), chemin).toContainText('Activités et loisirs 66');
      const h2 = page.locator('.contenu h2').first();
      expect(Number(await h2.evaluate((e) => getComputedStyle(e).fontWeight)), chemin).toBeGreaterThanOrEqual(600);
    }
  });
});

// ——————————————————————————————— Adresses des fiches (slugs)

test.describe('adresses des fiches', () => {
  test('toutes les fiches ont une adresse propre (minuscules, sans accents ni espaces)', async ({ page }) => {
    await page.goto('/recherche');
    const adresses = await page.locator('#cards-grid a[href^="/loisirs66/"]').evaluateAll((as) => as.map((a) => decodeURIComponent(a.getAttribute('href')!.slice('/loisirs66/'.length))));
    expect(adresses.length).toBeGreaterThan(0);
    expect(adresses.filter((s) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s))).toEqual([]);
  });

  test('une ancienne adresse redirige (301) vers la nouvelle', async ({ request }) => {
    // « Le Jardin Exotique de Ponteilla » : adresse corrigée le 09/12/2026, l'ancienne est conservée dans anciensSlugs.
    const r = await request.get('/loisirs66/Le%20Jardin%20Exotique%20de%20Ponteilla', { maxRedirects: 0 });
    expect(r.status()).toBe(301);
    expect(r.headers()['location']).toMatch(/\/loisirs66\/le-jardin-exotique-de-ponteilla$/);
  });

  test('une adresse inconnue renvoie toujours vers l’accueil', async ({ request }) => {
    const r = await request.get('/loisirs66/adresse-inconnue-e2e', { maxRedirects: 0 });
    expect(r.status()).toBe(302);
  });
});

// ——————————————————————————————— Domaines (en ligne) : actifs dès que les DNS pointent vers Netlify

test.describe('domaines', () => {
  const surNetlify = async (request: any, url: string) => {
    const r = await request.get(url, { maxRedirects: 0, failOnStatusCode: false }).catch(() => null);
    return r && /netlify/i.test(r.headers()['server'] ?? '') ? r : null;
  };

  test('ancien domaine : le QR code des cartes postales mène à la recherche du nouveau domaine', async ({ request }) => {
    for (const url of ['https://www.assoprosdesloisirs66.fr/activit%C3%A9s-du-66', 'https://assoprosdesloisirs66.fr/activit%C3%A9s-du-66']) {
      const r = await surNetlify(request, url);
      test.skip(!r, 'ancien domaine pas encore branché sur Netlify (DNS chez Wix)');
      expect(r!.status(), url).toBe(301);
      expect(r!.headers()['location'], url).toBe('https://activitesetloisirs66.fr/recherche');
    }
  });

  test('le nouveau domaine sert le site en HTTPS', async ({ request }) => {
    const r = await surNetlify(request, 'https://activitesetloisirs66.fr/');
    test.skip(!r, 'activitesetloisirs66.fr pas encore branché sur Netlify (DNS chez OVH)');
    expect(r!.status()).toBe(200);
  });
});

// ——————————————————————————————— Robots d'aspiration (incident quota Sanity du 09-10/12/2026)

test.describe('robots', () => {
  const GPTBOT = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.4; +https://openai.com/gptbot)';
  const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

  test('GPTBot est refusé (403) sans interroger le site', async ({ request }) => {
    const r = await request.get('/recherche?univers=sport-aventure', { headers: { 'User-Agent': GPTBOT }, maxRedirects: 0 });
    expect(r.status()).toBe(403);
  });

  test('Google voit la liste complète mais pas les combinaisons de filtres', async ({ request }) => {
    expect((await request.get('/recherche', { headers: { 'User-Agent': GOOGLEBOT } })).status()).toBe(200);
    expect((await request.get('/recherche?univers=sport-aventure', { headers: { 'User-Agent': GOOGLEBOT }, maxRedirects: 0 })).status()).toBe(403);
  });

  test('robots.txt interdit les robots d’IA et les filtres', async ({ request, baseURL }) => {
    test.skip(/--.*\.netlify\.app/.test(baseURL ?? ''), 'preview : tout est interdit');
    const txt = await (await request.get('/robots.txt')).text();
    expect(txt).toContain('User-agent: GPTBot');
    expect(txt).toContain('Disallow: /recherche?');
  });
});
