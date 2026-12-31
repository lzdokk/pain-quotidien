const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file:///home/claude/tuto2/u/guide.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await p.pdf({ path: '/home/claude/tuto2/u/pain-de-vie-utiliser.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close(); })();
