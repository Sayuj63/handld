const { chromium } = require('playwright');
const B = 'https://kkcl-staging.vercel.app';
(async () => {
  const br = await chromium.launch();
  const bad = [];
  const p = await br.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('response', r => { if (r.status() >= 400) bad.push(r.status()+' '+r.url().replace(B,'')); });
  await p.goto(B + '/', { waitUntil: 'domcontentloaded' });
  await p.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
  await p.waitForTimeout(1800);
  const r = await p.evaluate(() => ({
    quotes: [...document.querySelectorAll('.md_message_item_content')].map(e => e.textContent.trim().slice(0,70) + '…'),
    heading: document.querySelector('.since_sec_content .title')?.textContent.trim(),
    paras: [...document.querySelectorAll('.since_sec_content p')].map(e => e.textContent.trim().slice(0,60) + '…'),
    punya: document.body.textContent.toLowerCase().includes('punya'),
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    css: [...document.querySelectorAll('link')].map(x=>x.href).find(h=>h.includes('app.css')),
  }));
  console.log(JSON.stringify(r, null, 2));
  console.log('failures:', bad.length ? bad.join(' | ') : 'none');
  for (const w of [1440, 992, 390]) {
    const q = await br.newPage({ viewport: { width: w, height: 900 } });
    await q.goto(B + '/', { waitUntil: 'domcontentloaded' });
    await q.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
    await q.waitForTimeout(1100);
    console.log(`@${w} over=` + await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
    await q.close();
  }
  await p.locator('.md_message_sec').scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  await p.locator('.md_message_sec').screenshot({ path: '/tmp/cmd.png' });
  await p.locator('.since_sec_content').scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  await p.locator('.since_sec_content').screenshot({ path: '/tmp/about.png' });
  await br.close();
})();
