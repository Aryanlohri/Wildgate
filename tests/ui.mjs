import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const baseURL = 'http://127.0.0.1:' + (process.env.PORT || 3421);
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome', headless: true });
const errors = [];
try {
  for (const width of [1366, 390]) {
    const ctx = await browser.newContext({
      baseURL,
      viewport: { width, height: width > 500 ? 860 : 844 },
      reducedMotion: width === 390 ? 'reduce' : 'no-preference',
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(8500);
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
    p.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('Failed to load resource'))
        errors.push(m.text().slice(0, 200));
    });
    async function snap(name) {
      await p.waitForTimeout(380);
      if (process.env.WG_SNAP) await p.screenshot({ path: '.data/' + name + width + '.png' });
      const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      console.log(name, width, over, p.url(), errors.slice(0, 2));
      if (over > 2) errors.push(name + ' overflow ' + over);
    }
    if (!process.env.ONLY_REPORTS) {
      const home = await p.goto('/');
      assert.ok(home.headers()['content-security-policy']?.includes('nonce-'));
      await p.waitForSelector('.wg-intro', { state: 'detached' });
      assert.match(await p.title(), /^Vesper/);
      assert.equal(await p.locator('.wg-nav__brand').innerText(), 'Vesper');
      assert.equal(await p.locator('.foot-type text').textContent(), 'Vesper');
      await snap('home');
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await snap('footer');
      await p
        .getByRole('button', { name: /moon|gibbous|quarter|crescent/i })
        .filter({ hasText: '%' })
        .first()
        .click();
      await p.getByRole('dialog', { name: 'Lunar calendar' }).waitFor();
      await p.keyboard.press('Escape');
      if (width === 390) {
        await p.locator('.foot-links summary').first().click();
        assert.ok(await p.locator('.foot-links a').first().isVisible());
        await p.locator('.foot-links summary').first().click();
      }
      await p.locator('.foot-cta').evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await snap('closing');
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await p.getByRole('button', { name: 'Preferences' }).click();
      await snap('prefs');
      await p.getByRole('combobox', { name: 'Theme' }).selectOption('paper');
      await p.keyboard.press('Escape');
      await snap('paper');
      await p.getByRole('button', { name: 'Lunar symbol' }).click({ clickCount: 5 });
      await p.getByRole('dialog', { name: 'Deep space' }).waitFor();
      await p.keyboard.press('Escape');
      await p.locator('#instruments').scrollIntoViewIfNeeded();
      await p.getByRole('button', { name: 'Observatory map' }).click();
      await snap('map');
      await p.keyboard.press('Escape');
      await p.keyboard.press('Control+k');
      await p.getByLabel('Search instruments').fill('Blackbox');
      await p.keyboard.press('Enter');
      await p.waitForURL('**/blackbox');
      await snap('blackbox');
      await p.keyboard.press('f');
      await p.waitForSelector('body.obs-focus');
      await p.keyboard.press('Escape');
      await p.goto('/dashboard');
      await snap('dashboard');
      await p.getByPlaceholder(/Pin owner/).fill('sample/orbit');
      await p.getByRole('button', { name: 'Pin', exact: true }).click();
      await p.getByRole('link', { name: 'sample/orbit', exact: true }).waitFor();
    }
    if (process.env.WG_FIXTURE) {
      await p.goto('/repo/sample/orbit');
      const atlas = p.getByRole('button', { name: 'Constellation' });
      await snap('repo');
      await atlas.waitFor();
      await atlas.click();
      await snap('atlas');
      const download = p.waitForEvent('download');
      await p.getByRole('button', { name: 'Export SVG' }).click();
      assert.match((await download).suggestedFilename(), /constellation.svg/);
      await p.keyboard.press('Escape');
      await p.reload();
      await p.getByText(/Investigation timeline/).click();
      await p.getByRole('slider').waitFor();
      await p.goto('/night-watch/sample');
      await atlas.click();
      await p.keyboard.press('Escape');
      await p.goto('/war?a=sample/orbit&b=sample/orbit');
      await p.locator('.obs-duel').waitFor();
      await snap('duel');
      await p.route('**/api/probe?*', (r) =>
        r.fulfill({
          json: {
            url: 'https://example.org',
            securityHeaders: [],
            totalMs: 240,
            status: 200,
            bytes: 400,
            ttfbMs: 170,
            downloadMs: 70,
            grade: 'A',
          },
        }),
      );
      await p.goto('/speed-duel');
      await p.locator('.obs-duel').waitFor();
      await snap('race');
    }
    const missing = await p.goto('/missing-page');
    console.log('404 status', missing.status());
    assert.equal(missing.status(), 404);
    await snap('lost');
    await ctx.close();
  }
  const request = (await browser.newContext({ baseURL })).request;
  assert.equal((await request.get('/api/auth/logout')).status(), 405);
  assert.equal((await request.get('/api/auth/sessions')).status(), 401);
  assert.equal((await request.get('/api/probe')).status(), 400);
  assert.equal((await request.get('/api/status')).status(), 200);
  assert.match(await (await request.get('/api/og')).text(), /VESPER/);
  if (process.env.WG_FIXTURE) {
    assert.match(await (await request.get('/api/badge/sample/orbit')).text(), /vesper grade/);
  }
  assert.deepEqual(errors, []);
} finally {
  console.log('Browser errors', errors.slice(0, 6));
  await browser.close();
}
