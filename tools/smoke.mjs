import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { isAllowedPreviewFile } from './preview.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

async function checkRemoteUrl(baseUrl) {
  const expected = readFileSync(new URL('../version.js', import.meta.url), 'utf8').match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || '';
  const target = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const [home, ver, offline] = await Promise.all([
    fetch(target),
    fetch(target + 'version.js'),
    fetch(target + 'offline.html')
  ]);
  const issues = [];
  if (!home.ok) issues.push(`index HTTP ${home.status}`);
  if (!ver.ok) issues.push(`version.js HTTP ${ver.status}`);
  if (!offline.ok) issues.push(`offline.html HTTP ${offline.status}`);
  const verText = ver.ok ? await ver.text() : '';
  if (expected && !verText.includes(expected)) issues.push(`version mismatch: expected ${expected}`);
  if (issues.length) {
    console.error('FAIL pages-smoke:', issues.join('; '));
    process.exit(1);
  }
  console.log(`PASS pages-smoke: ${target} (${expected || 'ok'}, index/version/offline 200)`);
}

async function runBrowserSmoke() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('FAIL smoke: playwright not installed. Run inside GitHub Actions or install playwright.');
    process.exit(1);
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (isAllowedPreviewFile(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8' });
        res.end(data);
        return;
      } catch { /* fallthrough 404 */ }
    }
    res.writeHead(404).end();
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch();
  const failures = [];
  const viewports = [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile', width: 390, height: 844 }
  ];

  try {
    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, permissions: ['clipboard-read', 'clipboard-write'] });
      const page = await context.newPage();
      page.on('console', msg => { if (msg.type() === 'error') failures.push(`[${vp.name}] console.error: ${msg.text()}`); });
      page.on('pageerror', err => failures.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('response', res => { if (res.status() >= 400) failures.push(`[${vp.name}] HTTP ${res.status()}: ${res.url()}`); });
      await page.goto(url, { waitUntil: 'networkidle' });
      const check = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const buttons = [...document.querySelectorAll('header button')].filter(b => !b.hidden);
        const badSize = buttons.filter(b => {
          const r = b.getBoundingClientRect();
          return r.width < 43.5 || r.height < 43.5;
        }).map(b => b.id);
        const errVisible = !document.getElementById('errorBanner')?.hidden;
        return { overflow, badSize, errVisible, btnCount: buttons.length };
      });
      if (check.overflow) failures.push(`[${vp.name}] horizontal overflow detected`);
      if (check.badSize.length) failures.push(`[${vp.name}] small header tap targets: ${check.badSize.join(',')}`);
      if (check.errVisible) failures.push(`[${vp.name}] errorBanner visible on clean load`);
      if (check.btnCount < 4) failures.push(`[${vp.name}] expected >=4 visible header buttons, got ${check.btnCount}`);

      // Core interaction: ?drink= deep link -> picker -> wild tab -> roach -> reload persistence -> '?' shortcut -> share toast -> Esc.
      if (vp.name === 'desktop') {
        await page.goto(url + '?drink=eyeball', { waitUntil: 'networkidle' });
        const deepDrink = await page.evaluate(() => ({
          drink: document.querySelector('main')?.dataset.drink,
          pickText: document.getElementById('pick').getAttribute('aria-label'),
          clutter: document.getElementById('pick').innerText.trim() || !!document.querySelector('#emptyActions')
        }));
        if (deepDrink.drink !== 'eyeball') failures.push(`[desktop] ?drink=eyeball expected eyeball, got ${deepDrink.drink}`);
        if (!deepDrink.pickText || deepDrink.clutter) failures.push('[desktop] expected an accessible arrow and an unobstructed cup');

        await page.click('#pick');
        await page.click('#tabWild');
        const tabHeight = await page.evaluate(() => document.getElementById('tabWild').getBoundingClientRect().height);
        if (tabHeight < 43.5) failures.push(`[desktop] picker tab height ${tabHeight} < 44`);
        await page.click('[data-kind="roach"]');
        await page.goto(url, { waitUntil: 'networkidle' });
        const restored = await page.evaluate(() => ({
          drink: document.querySelector('main')?.dataset.drink,
          meta: JSON.parse(localStorage.getItem('drinks.meta') || '{}')
        }));
        if (restored.drink !== 'roach') failures.push(`[desktop] expected roach after reload, got ${restored.drink}`);
        if (restored.meta.schemaVersion !== 1) failures.push('[desktop] schemaVersion missing in drinks.meta');

        await page.keyboard.press('?');
        const guideOpen = await page.evaluate(() => document.getElementById('guideBox').open);
        if (!guideOpen) failures.push('[desktop] ? shortcut did not open Help');
        let copiedUrl = '';
        await page.evaluate(() => {
          Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
          window.__copied = '';
          if (navigator.clipboard) navigator.clipboard.writeText = async (txt) => { window.__copied = txt; };
        });
        await page.click('#shareBtn');
        await page.waitForSelector('#toast.show', { timeout: 2000 }).catch(() => {});
        const shareCheck = await page.evaluate(() => ({
          toastOk: document.getElementById('toast').classList.contains('show'),
          copied: window.__copied || ''
        }));
        if (!shareCheck.toastOk) failures.push('[desktop] share fallback toast did not show');
        if (shareCheck.copied && !shareCheck.copied.endsWith('?drink=roach')) failures.push(`[desktop] share url missing ?drink=roach: ${shareCheck.copied}`);
        await page.keyboard.press('Escape');
        const guideClosed = await page.evaluate(() => !document.getElementById('guideBox').open);
        if (!guideClosed) failures.push('[desktop] Escape did not close Help');

        // Corrupt JSON fallback check.
        await page.evaluate(() => localStorage.setItem('drinks.meta', '{bad-json'));
        await page.reload({ waitUntil: 'networkidle' });
        const recovered = await page.evaluate(() => ({
          errHidden: document.getElementById('errorBanner').hidden,
          schema: JSON.parse(localStorage.getItem('drinks.meta') || '{}').schemaVersion
        }));
        if (!recovered.errHidden || recovered.schema !== 1) failures.push('[desktop] corrupt JSON did not gracefully recover');
      }
      await context.close();
    }

    // Offline single-file check.
    const offlinePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const extRequests = [];
    offlinePage.on('console', msg => { if (msg.type() === 'error') failures.push(`[offline] console.error: ${msg.text()}`); });
    offlinePage.on('pageerror', err => failures.push(`[offline] pageerror: ${err.message}`));
    offlinePage.on('request', req => { if (/^https?:/.test(req.url())) extRequests.push(req.url()); });
    await offlinePage.goto(new URL('../offline.html', import.meta.url).href, { waitUntil: 'load' });
    await offlinePage.click('#pick');
    const offlineOk = await offlinePage.evaluate(() => document.getElementById('picker').open);
    if (!offlineOk) failures.push('[offline] picker failed to open in offline.html');
    if (extRequests.length) failures.push(`[offline] unexpected external requests: ${extRequests.join(',')}`);
    await offlinePage.close();
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL smoke (${failures.length} issues):\n` + failures.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: desktop(1280x800) + mobile(390x844) + offline file://, 0 errors/overflow, core+share+recovery OK');
}

const urlFlag = process.argv.indexOf('--url');
if (urlFlag !== -1 && process.argv[urlFlag + 1]) {
  await checkRemoteUrl(process.argv[urlFlag + 1]);
} else {
  await runBrowserSmoke();
}
