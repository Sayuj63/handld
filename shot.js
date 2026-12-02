const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('https://kkcl-staging.vercel.app/', { waitUntil: 'domcontentloaded' });
  await p.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
  await p.waitForTimeout(1600);
  await p.locator('.md_message_sec').scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  await p.screenshot({ path: '/tmp/s1.png' });
  const p2 = await br.newPage({ viewport: { width: 1440, height: 900 } });
  await p2.goto('https://kkcl-staging.vercel.app/aboutus', { waitUntil: 'domcontentloaded' });
  await p2.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
  await p2.waitForTimeout(1600);
  await p2.screenshot({ path: '/tmp/s2.png' });
  await br.close();
})();
