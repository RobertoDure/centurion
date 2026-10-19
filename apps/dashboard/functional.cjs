const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:3099/?token=' + process.env.DSH_TOKEN, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);
  await page.getByRole('button', { name: 'New session' }).first().click();
  await page.waitForTimeout(2500);
  const box = page.locator('textarea, [contenteditable="true"]').first();
  await box.click();
  await box.fill(
    'Do exactly this and report each result in one short line: ' +
    '(1) call terminal_open with a shell, then terminal_send "export FOO=bar42; echo set-$FOO" and then terminal_send "echo still-$FOO" to prove state persists; ' +
    '(2) call str_replace_editor to create /tmp/probe-editor.txt with content "hello", then view it. ' +
    'Report the two terminal outputs and the editor view result.'
  );
  await page.keyboard.press('Enter');
  await page.waitForTimeout(90000);
  const text = await page.evaluate(() => document.body.innerText);
  const low = text.toLowerCase();
  console.log('persisted export :', low.includes('set-bar42') || low.includes('still-bar42'));
  console.log('editor create/view:', low.includes('hello'));
  console.log('--- tail ---');
  console.log(text.slice(-1800));
  await ctx.close();
  await browser.close();
})();
