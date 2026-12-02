const { chromium } = require('playwright');

const BASE = 'https://kkcl-staging.vercel.app';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addStyleTag; // noop guard
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;}' });
  await page.waitForTimeout(1500);

  const home = await page.evaluate(() => {
    const order = [...document.querySelectorAll('section')].map(s => s.className.trim().split(/\s+/)[0]);
    const nav = document.querySelector('.navbar-nav .nav-link');
    const navCs = nav ? getComputedStyle(nav) : null;
    const para = document.querySelector('.since_sec_content p');
    const paraCs = para ? getComputedStyle(para) : null;
    const cmd = document.querySelector('.md_message_item_content');
    const cmdCs = cmd ? getComputedStyle(cmd) : null;
    const poster = document.querySelector('.poster_slide');
    const pr = poster ? poster.getBoundingClientRect() : null;
    const label = document.querySelector('.poster_label');
    const labelCs = label ? getComputedStyle(label) : null;
    const navTops = new Set([...document.querySelectorAll('.navbar-nav .nav-item')]
      .map(n => Math.round(n.getBoundingClientRect().top)));
    return {
      order,
      stores: document.querySelectorAll('.store_slide:not(.slick-cloned)').length,
      posters: document.querySelectorAll('.poster_slide:not(.slick-cloned)').length,
      postersVisible: [...document.querySelectorAll('.poster_slide.slick-active')].length,
      nav: navCs && { font: navCs.fontFamily.split(',')[0], size: navCs.fontSize, color: navCs.color },
      navRows: navTops.size,
      para: paraCs && { font: paraCs.fontFamily.split(',')[0], size: paraCs.fontSize, color: paraCs.color },
      cmd: cmdCs && { font: cmdCs.fontFamily.split(',')[0], size: cmdCs.fontSize, color: cmdCs.color },
      posterTile: pr && { w: Math.round(pr.width), h: Math.round(pr.height) },
      label: labelCs && { size: labelCs.fontSize, tracking: labelCs.letterSpacing },
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      cssVer: [...document.querySelectorAll('link[rel*=stylesheet]')].map(l => l.href).find(h => h.includes('app.css')),
    };
  });
  console.log('HOME @1440', JSON.stringify(home, null, 2));

  // broken asset sweep across all pages
  for (const p of ['/', '/aboutus', '/brands', '/investors', '/career', '/contact', '/gallery']) {
    const bad = [];
    const pg = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    pg.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().replace(BASE, '')); });
    await pg.goto(BASE + p, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(1800);
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    console.log(`${p.padEnd(12)} overflow=${over}  failures=${bad.length ? bad.join(' | ') : 'none'}`);
    await pg.close();
  }

  // nav integrity at the width that previously broke
  for (const w of [390, 768, 992, 1200, 1440]) {
    const pg = await browser.newPage({ viewport: { width: w, height: 900 } });
    await pg.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(900);
    const r = await pg.evaluate(() => {
      const tops = new Set([...document.querySelectorAll('.navbar-nav .nav-item')]
        .filter(n => n.offsetParent !== null)
        .map(n => Math.round(n.getBoundingClientRect().top)));
      return { rows: tops.size, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    console.log(`nav @${w}  rows=${r.rows}  overflow=${r.over}`);
    await pg.close();
  }

  await page.screenshot({ path: '/tmp/staging-home.png', fullPage: false });
  await page.close();
  await browser.close();
})();
