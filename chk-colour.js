const { chromium } = require('playwright');
const B = 'https://kkcl-staging.vercel.app';
(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 1440, height: 950 } });
  const bad = [];
  p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().replace(B,'')); });
  await p.goto(B + '/', { waitUntil: 'domcontentloaded' });
  await p.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
  await p.waitForTimeout(1600);
  const r = await p.evaluate(() => {
    const g = (s, prop='color') => { const e = document.querySelector(s); return e ? getComputedStyle(e)[prop] : null; };
    const li = document.querySelector('.footer_brand > img');
    const lr = li ? li.getBoundingClientRect() : null;
    return {
      heading_title: g('.title'),
      cmd_message: g('.md_message_item_content'),
      body_para: g('.since_sec_content p'),
      nav_link: g('.navbar-nav .nav-link'),
      footer_link: g('.footer_menu a'),
      footer_h4: g('.footer h4'),
      footer_bottom: g('.footer_bottom div'),
      poster_label: g('.poster_label'),
      footerLogo: li ? { src: li.currentSrc.split('/').pop(), w: Math.round(lr.width), h: Math.round(lr.height), natural: li.naturalWidth+'x'+li.naturalHeight } : null,
      css: [...document.querySelectorAll('link')].map(x=>x.href).find(h=>h.includes('app.css')),
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  console.log(JSON.stringify(r, null, 2));
  console.log('failures:', bad.length ? bad.join(' | ') : 'none');
  await p.locator('footer').scrollIntoViewIfNeeded();
  await p.waitForTimeout(800);
  await p.locator('footer').screenshot({ path: '/tmp/footer.png' });
  await br.close();
})();
