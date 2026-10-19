const { chromium } = require('@playwright/test');
(async () => {
  const token = process.env.DSH_TOKEN;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:3099/?token=' + token, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);
  await page.getByRole('button', { name: 'New session' }).first().click();
  await page.waitForTimeout(2000);
  const box = page.locator('textarea, [contenteditable="true"]').first();
  await box.click();
  await box.fill('List the exact names of every tool you have available, comma separated. Do not call any tools. Reply with only the list.');
  await page.keyboard.press('Enter');
  // wait for the assistant answer
  await page.waitForTimeout(45000);
  const text = await page.evaluate(() => document.body.innerText);
  const lower = text.toLowerCase();
  console.log('has terminal_open:', lower.includes('terminal_open'));
  console.log('has str_replace_editor:', lower.includes('str_replace_editor'));
  const tail = text.slice(-2200);
  console.log('--- transcript tail ---');
  console.log(tail);
  await ctx.close();
  await browser.close();
})();
