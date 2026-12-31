const { chromium, devices } = require('playwright');
const OUT = '/home/claude/tuto2/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
  const r = t => ({ reponse: t, versets: [], suites: [] });
  const hist = [
    { k: 'a', id: null, at: new Date(Date.now() - 3600e3).toISOString(), fil: [{ q: 'Qui était Élie ?', r: r('…') }] },
    { k: 'b', id: null, at: new Date(Date.now() - 86400e3).toISOString(), fil: [{ q: 'Comment prier quand je ne sais pas quoi dire ?', r: r('…') }] },
    { k: 'c', id: null, at: new Date(Date.now() - 3 * 86400e3).toISOString(), fil: [{ q: 'Que signifie le Shema Israël ?', r: r('…') }] } ];
  await ctx.addInitScript(h => {
    localStorage.setItem('pq-onboarded-2', '1'); localStorage.setItem('pq-install-dismissed', '1'); localStorage.removeItem('pq-atelier');
    if (!sessionStorage.getItem('pq-cap')) { localStorage.setItem('pq-asst-hist', h); }
    class SR { start() {} stop() { setTimeout(() => this.onend?.(), 50); } abort() { this.onend?.(); } }
    window.webkitSpeechRecognition = SR; window.SpeechRecognition = SR;
  }, JSON.stringify(hist));
  await ctx.route('**/api/explain**', r => r.fulfill({ json: { word_term: 'makarios', word_lang: 'grec', word_sense: 'heureux, comblé par Dieu', says: 'Jésus déclare heureux ceux qui savent qu’ils ont besoin de Dieu : le Royaume leur est ouvert.', parable: 'Comme une main vide qui peut enfin recevoir le pain qu’on lui tend.', development: 'La pauvreté en esprit, c’est l’humilité de celui qui attend tout de Dieu.', cross_refs: ['Ésaïe 57.15', 'Luc 18.13'] } }));
  await ctx.route('**/api/trouver**', r => r.fulfill({ json: { mots: ['Élie'], items: [
    { type: 'fiche', id: 'elie', titre: 'Élie', sous: 'Fiche de la Bible d’étude' },
    { type: 'mot', id: 'eliyahou', titre: 'Eliyahou', sous: 'אֵלִיָּהוּ · Mon Dieu est l’Éternel' },
    { type: 'histoire', id: 'x', titre: 'La voix du murmure doux', sous: 'Théologie racontée' } ] } }));
  await ctx.route('**/api/assistant', r => r.fulfill({ json: {
    reponse: 'La Bible ne nie pas la peur : elle te montre **Celui qui reste avec toi** dedans. Dieu ne promet pas une vie sans tempête, il promet sa présence.\n\nQuand la peur monte, dis-lui simplement ce que tu ressens, puis appuie-toi sur une promesse précise de sa Parole.',
    versets: [
      { ref: 'Ésaïe 41.10', texte: 'Ne crains rien, car je suis avec toi ; ne promène pas des regards inquiets, car je suis ton Dieu.', pourquoi: 'La présence de Dieu chasse la peur.', lien: '' },
      { ref: '2 Timothée 1.7', texte: 'Car ce n’est pas un esprit de timidité que Dieu nous a donné, mais un esprit de force, d’amour et de sagesse.', pourquoi: 'L’Esprit donne force et paix.', lien: '' } ],
    suites: ['Comment prier quand j’ai peur ?', 'Un psaume pour la nuit'] } }));
  await ctx.route('**/api/assistant/transformer', r => r.fulfill({ json: { titre: 'Tu n’es pas seule dans la tempête', verset: { ref: 'Ésaïe 41.10', texte: 'Ne crains rien, car je suis avec toi ; ne promène pas des regards inquiets, car je suis ton Dieu.' },
    message: 'Sarah, il y a des jours où la peur prend toute la place.\n\nCe matin, Dieu te dit simplement : je suis avec toi. Pas seulement quand tout va bien, mais au cœur de ce que tu traverses.',
    priere: 'Seigneur, tu vois ce qui m’inquiète. Je te le donne. Tiens-moi par la main aujourd’hui. Au nom de Yéshoua (Jésus), amen.', pas: 'Écris Ésaïe 41.10 et garde-le sur toi.' } }));
  const p = await ctx.newPage(); const boxes = {};
  const shot = async (id, sel) => {
    await p.waitForTimeout(800);
    if (sel) boxes[id] = await p.locator(sel).first().boundingBox().catch(() => null);
    await p.screenshot({ path: OUT + id + '.png' }); console.log(id, JSON.stringify(boxes[id] ?? null));
  };
  await p.goto('http://localhost:3123/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await shot('accueil', '.hh-verse');
  await shot('barre', '.tab-ai');
  await p.goto('http://localhost:3123/pain', { waitUntil: 'load' }); await p.waitForTimeout(2500); await shot('pain', 'h1');
  await p.goto('http://localhost:3123/priere', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.evaluate(() => window.scrollBy(0, 330)); await shot('priere', ':text-is("Adorer")');
  await p.goto('http://localhost:3123/sagesse', { waitUntil: 'load' }); await p.waitForTimeout(2500); await shot('sagesse', 'h1');
  await p.goto('http://localhost:3123/lire?ref=Matthieu%205', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.locator('#v-3').click(); await shot('bulle', '.vbulle');
  // Assistant
  await p.goto('http://localhost:3123/', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  await p.click('.tab-ai'); await p.waitForTimeout(900); await shot('asst', '.asst-recents');
  await p.locator('.asst-saisie textarea').fill('Élie'); await p.waitForTimeout(1300); await shot('asst-app', '.asst-trouve');
  await p.locator('.asst-saisie textarea').fill('');
  await p.evaluate(() => sessionStorage.setItem('pq-cap', '1'));
  await p.locator('.asst-saisie textarea').fill('Que dit la Bible sur la peur ?'); await p.locator('.asst-saisie textarea').press('Enter');
  await p.waitForTimeout(2200); await shot('asst-rep', '.asst-fil .ex-rep');
  await p.locator('.mic-partout').first().click(); await p.waitForTimeout(500); await shot('asst-micro', '.mic-partout');
  await p.locator('.mic-partout').first().click(); await p.waitForTimeout(400);
  await p.evaluate(() => { const z = document.querySelector('.asst-fil'); z.scrollTop = z.scrollHeight; }); await shot('asst-transfo', '.asst-transfo');
  await p.click('text=Un pain du jour pour quelqu’un ›'); await p.fill('.asst-transfo-f input', 'Sarah'); await p.click('text=Écrire le pain du jour'); await p.waitForTimeout(1200);
  await p.evaluate(() => { const c = document.querySelector('.asst-pain'); const z = document.querySelector('.asst-fil'); z.scrollTop = c.offsetTop - 40; }); await shot('asst-pain', '.asst-pain');
  await p.click('.asst-hist-b >> nth=-1'); await p.waitForTimeout(800); await shot('asst-hist', '.asst-hist-themes');
  require('fs').writeFileSync(OUT + 'boxes.json', JSON.stringify(boxes));
  await b.close();
})();
