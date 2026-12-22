const { chromium } = require('/opt/homebrew/lib/node_modules/@playwright/cli/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2] || '.';
const BASE = process.argv[3] || 'http://localhost:8931';
const pages = ['index.html', 'en.html', 'curtain.html', 'events.html'];
const sizes = [
  { name: 'mobile390', width: 390, height: 844, dsf: 3 },
  { name: 'desktop1440', width: 1440, height: 1000, dsf: 2 },
];

(async () => {
  const exe = require('os').homedir() + '/.cache/puppeteer/chrome/mac_arm-156.0.8078.47/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
  const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--force-dark-mode', '--allow-file-access-from-files'] });
  const report = [];
  for (const p of pages) {
    for (const s of sizes) {
      const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.dsf, isMobile: s.width < 600, hasTouch: s.width < 600 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(`${BASE}/${p}`, { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(700);
      const file = path.join(OUT, `${p.replace('.html','')}-${s.name}.png`);
      await page.screenshot({ path: file, fullPage: true });
      const m = await page.evaluate(() => {
        const de = document.documentElement;
        const over = [...document.querySelectorAll('*')].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1);
        }).slice(0, 12).map(el => ({ tag: el.tagName, cls: el.className && String(el.className).slice(0,40), right: Math.round(el.getBoundingClientRect().right), left: Math.round(el.getBoundingClientRect().left) }));
        return {
          scrollWidth: de.scrollWidth, innerWidth: window.innerWidth,
          overflowX: de.scrollWidth > window.innerWidth + 1,
          bodyScrollH: de.scrollHeight,
          smallestTouch: Math.min(...[...document.querySelectorAll('button,a,input')].filter(el => el.offsetParent).map(el => Math.round(Math.min(el.getBoundingClientRect().width, el.getBoundingClientRect().height)))),
          offscreen: over,
          bg: getComputedStyle(document.body).backgroundColor,
          color: getComputedStyle(document.body).color,
          font: getComputedStyle(document.body).fontFamily.slice(0,60),
        };
      });
      report.push({ page: p, size: s.name, ...m, errors });
      await ctx.close();
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'proof.json'), JSON.stringify(report, null, 2));
  for (const r of report) console.log(`${r.page} @ ${r.size} → overflowX=${r.overflowX} scrollW=${r.scrollWidth}/${r.innerWidth} minTouch=${r.smallestTouch}px bg=${r.bg} errors=${r.errors.length}`);
  console.log('offscreen samples:', JSON.stringify(report.filter(r=>r.offscreen.length).map(r=>({p:r.page,s:r.size,offs:r.offscreen})), null, 1).slice(0, 2000));
})();
