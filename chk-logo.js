const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 3 });
  await p.goto('https://kkcl-staging.vercel.app/', { waitUntil: 'domcontentloaded' });
  await p.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
  await p.waitForTimeout(1500);
  await p.locator('.footer_brand > img').scrollIntoViewIfNeeded();
  await p.waitForTimeout(500);
  await p.locator('.footer_brand > img').screenshot({ path: '/tmp/footerlogo.png' });
  await br.close();
})();
