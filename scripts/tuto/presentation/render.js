const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  await p.goto('file:///home/claude/tuto2/scenes.html'); const ids = await p.evaluate(() => window.SCENES);
  for (const id of ids) { await p.goto('file:///home/claude/tuto2/scenes.html?s=' + encodeURIComponent(id)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: `/home/claude/tuto2/s-${id}.jpg`, type: 'jpeg', quality: 92 }); }
  console.log(ids.join(' ')); await b.close();
})();
