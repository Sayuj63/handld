const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 991, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto('https://kkcl-staging.vercel.app/', { waitUntil: 'domcontentloaded' });
    await p.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
    await p.waitForTimeout(1400);
    const r = await p.evaluate(() => {
      const l = document.querySelector('.poster_label'); const cs = getComputedStyle(l);
      const lr = l.getBoundingClientRect();
      const tile = document.querySelector('.poster_slide').getBoundingClientRect();
      return { size: cs.fontSize, track: cs.letterSpacing, labelW: Math.round(lr.width),
               textW: Math.round(l.scrollWidth), tileW: Math.round(tile.width),
               over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
               css: [...document.querySelectorAll('link')].map(x=>x.href).find(h=>h.includes('app.css')) };
    });
    console.log(`@${w}`, JSON.stringify(r));
    await p.close();
  }
  const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
  await p.goto('https://kkcl-staging.vercel.app/', { waitUntil: 'domcontentloaded' });
  await p.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
  await p.waitForTimeout(1500);
  await p.locator('.posters_sec').scrollIntoViewIfNeeded();
  await p.waitForTimeout(700);
  await p.locator('.posters_sec').screenshot({ path: '/tmp/brands.png' });
  await b.close();
})();
