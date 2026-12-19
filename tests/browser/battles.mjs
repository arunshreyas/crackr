// Run against isolated staging only. Supply Playwright storage states for two different students.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const {
  BATTLE_BASE_URL: base,
  PLAYER_A,
  PLAYER_B,
  SCREENSHOTS: dir = 'artifacts/battles',
} = process.env;
assert.ok(base && PLAYER_A && PLAYER_B && process.env.ISOLATED_E2E === 'true');
await mkdir(dir, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const errors = [];
const button = (p, name) => p.getByRole('button', { name, exact: true });
const click = (p, name) => button(p, name).click();
const pages = [];
try {
  for (const [i, storageState] of [PLAYER_A, PLAYER_B].entries()) {
    const p = await b.newPage({
      storageState,
      viewport: { width: i ? 390 : 1440, height: i ? 844 : 960 },
    });
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errors.push(e.name));
    p.on('console', (m) => {
      if (m.type() === 'error') console.log('console', m.text().slice(0, 100));
    });
    p.on('requestfailed', (r) =>
      console.log(
        'network',
        r.method(),
        new URL(r.url()).pathname,
        r.failure()?.errorText,
      ),
    );
    pages.push(p);
    await p.goto(base + '/battles');
    await button(p, 'Find match').waitFor();
  }
  const [a, d] = pages;
  const both = (fn) => Promise.all(pages.map(fn));
  const shot = async (name) => {
    console.log(name);
    await both(async (p, i) => {
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.screenshot({
        path: dir + '/' + name + '-' + (i ? 'mobile' : 'desktop') + '.png',
        fullPage: true,
      });
    });
  };
  await shot('home');
  await click(a, 'Find match');
  await button(a, 'Cancel search').waitFor();
  await a.reload();
  await button(a, 'Cancel search').waitFor();
  await shot('queue');
  await click(d, 'Find match');
  await both((p) => button(p, 'Ready to play').waitFor());
  await a.reload();
  await both((p) => button(p, 'Ready to play').waitFor());
  await shot('lobby');
  await both((p) => click(p, 'Ready to play'));
  await both((p) => p.getByText(/Starting in/).waitFor());
  await shot('countdown');
  await d.reload();
  await both((p) => button(p, 'Lock answer').waitFor());
  await shot('match');
  for (let i = 0; i < 10; i++) {
    const questions = await both((p) =>
      p.locator('.math-rendered-content').first().innerText(),
    );
    assert.equal(questions[0], questions[1]);
    await both(async (p, j) => {
      await p
        .getByRole('button', { name: j && i === 0 ? /^B\s*/ : /^A\s*/ })
        .last()
        .click();
      await click(p, 'Lock answer');
      if (i < 9)
        await p
          .getByRole('button', { name: String(i + 2), exact: true })
          .and(p.locator('[aria-current="true"]'))
          .waitFor();
    });
    if (i === 1) {
      await a.reload();
      await button(a, 'Lock answer').waitFor();
      await d.context().setOffline(true);
      await d.waitForTimeout(3100);
      await d.context().setOffline(false);
      await d.getByText('● Connected').waitFor();
    }
  }
  await both((p) => button(p, 'Rematch').waitFor());
  await shot('results');
  const outcomes = await both((p) =>
    p.getByText(/^(You won|Opponent won|Draw)$/).innerText(),
  );
  assert.deepEqual(
    outcomes.sort(),
    outcomes.includes('Draw') ? ['Draw', 'Draw'] : ['Opponent won', 'You won'],
  );
  const scores = await both((p) => p.getByText(/^\d+ pts$/).allInnerTexts());
  assert.equal(scores[0].length, 2);
  assert.deepEqual(scores[0].sort(), scores[1].sort());
  await both((p) => p.locator('summary').first().click());
  await shot('review');
  await click(a, 'Rematch');
  await click(d, 'Back to battles');
  await button(d, 'Accept').waitFor();
  await shot('invite');
  await click(d, 'Accept');
  await both((p) => click(p, 'Ready to play'));
  await both((p) => button(p, 'Lock answer').waitFor());
  d.once('dialog', (dlg) => dlg.accept());
  await click(d, 'Forfeit match');
  await both((p) => button(p, 'Rematch').waitFor());
  await both((p) => p.getByText(/Forfeit ·/).waitFor());
  await both((p) => click(p, 'Back to battles'));
  await both((p) => button(p, 'Find match').waitFor());
  await shot('history');
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
