import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const baseURL = 'http://127.0.0.1:' + (process.env.PORT || 3421);
// Hold only one required face. Blocking every font can occupy all HTTP/1.1
// connections before Chromium requests the scripts that hydrate the intro.
const italicFont = /\/instrument[_-]serif[_-]latin[_-]400[_-]italic[^/]*\.woff2(?:\?.*)?$/i;
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
try {
  const page = await browser.newPage({ baseURL, viewport: { width: 1100, height: 780 } });
  page.setDefaultTimeout(8500);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const intro = page.locator('.wg-intro');
  const title = page.locator('.obs-line').first();
  const progress = page.locator('.wg-intro__meta span:last-child');
  const animation = () => title.evaluate((el) => getComputedStyle(el).animationPlayState);
  const gone = () => intro.waitFor({ state: 'detached' });

  // Wait for the moon and the other three faces while the italic face is pending.
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(italicFont, async (route) => {
    await gate;
    await route.continue();
  });
  const requested = page.waitForRequest(italicFont);
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  const preloads = await page.locator('link[rel=preload][as=font]').count();
  const hints = (response.headers().link || '').match(/as="?font/g) || [];
  assert.ok(Math.max(preloads, hints.length) >= 2, 'Both display faces have a preload hint');
  try {
    await requested;
    await progress.filter({ hasText: /^80%$/ }).waitFor();
    assert.equal(await animation(), 'paused');
    assert.equal(await page.locator('.wg-intro__status').textContent(), 'Loading typefaces');
  } finally {
    release();
  }
  await progress.filter({ hasText: '100%' }).waitFor();
  await gone();
  assert.equal(await animation(), 'running');
  const faces = await page.evaluate(() => Array.from(document.fonts, (f) => [f.family, f.style, f.status]));
  console.log(
    'Loaded faces',
    faces.filter((f) => f[2] === 'loaded'),
  );
  const serif = await page.evaluate(() =>
    getComputedStyle(document.documentElement)
      .getPropertyValue('--font-display')
      .split(',')[0]
      .trim()
      .replace(/["']/g, ''),
  );
  const styles = faces
    .filter(([family, , status]) => family.replace(/["']/g, '') === serif && status === 'loaded')
    .map(([, style]) => style);
  assert.deepEqual(styles.sort(), ['italic', 'normal']);
  await page.unrouteAll({ behavior: 'wait' });

  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('html').getAttribute('data-intro'), 'seen');
  assert.equal(await intro.isVisible(), false);
  await gone();
  await page.locator('.lp-quick-trigger').click();
  assert.equal(
    await page.locator('.lp-quick-form').evaluate((el) => getComputedStyle(el).animationName),
    'inspect-open',
  );
  await page.locator('.lp-pillar').nth(1).click();
  assert.equal(
    await page.locator('.lp-wing-copy').evaluate((el) => getComputedStyle(el).animationName),
    'wing-in',
  );

  const restart = async () => {
    await page.evaluate(() => sessionStorage.removeItem('wg:intro-seen-v2'));
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  };
  await restart();
  await page.locator('.wg-intro__status').filter({ hasText: 'Aligning orbital lens' }).waitFor();
  if (process.env.WG_SNAP) {
    await page.waitForTimeout(520);
    await page.screenshot({ path: '.data/intro.png' });
  }
  await page.keyboard.press('Escape');
  await gone();
  assert.equal(await page.evaluate(() => sessionStorage.getItem('wg:intro-seen-v2')), '1');
  await page.evaluate(() => localStorage.setItem('wg:motion', 'reduce'));
  await restart();
  await gone();
  assert.equal(await title.evaluate((el) => getComputedStyle(el).animationName), 'none');
  assert.equal(await page.locator('.lp-enter--3').evaluate((el) => getComputedStyle(el).opacity), '1');
  await page.evaluate(() => localStorage.removeItem('wg:motion'));

  // A stalled font server must never trap someone on the loading screen.
  const stalled = await browser.newPage({ baseURL });
  await stalled.route(italicFont, () => {});
  await stalled.goto('/', { waitUntil: 'domcontentloaded' });
  await stalled.locator('.wg-intro__meta span:last-child').filter({ hasText: /^80%$/ }).waitFor();
  await stalled.locator('.wg-intro').waitFor({ state: 'detached', timeout: 7000 });
  await stalled.close();

  const offline = await browser.newPage({ baseURL });
  await offline.route('**/*.js*', (route) => route.abort());
  await offline.goto('/', { waitUntil: 'domcontentloaded' });
  await offline.locator('.wg-intro').waitFor({ state: 'hidden', timeout: 8500 });
  assert.equal(
    await offline
      .locator('.obs-line')
      .first()
      .evaluate((el) => getComputedStyle(el).animationPlayState),
    'running',
  );
  await offline.close();
  assert.deepEqual(errors, []);
  console.log(
    'Intro, font preload, timeout, skip, repeat visit, reduced motion and preview transitions passed',
  );
} finally {
  await browser.close();
}
