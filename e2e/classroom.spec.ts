import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chapters } from '../src/data/caseStudy';

test('standalone file opens without network and includes the simulator', async ({ page, context }) => {
  const file = 'TradeSim-Classroom.html';
  test.skip(!existsSync(file), 'Run npm run build:offline to generate the standalone file');
  await context.setOffline(true);
  await page.goto(pathToFileURL(file).href);
  await expect(page.getByRole('heading')).toHaveText(chapters[0].title);
  await page.getByRole('button', { name: 'Go to Conclusion' }).click();
  await expect(page.getByRole('main')).toContainText('₹10,038 invested + ₹4,962 cash = ₹15,000');
  await page.getByRole('button', { name: 'Exit', exact: true }).click();
  await page.getByRole('button', { name: '04 Market Dashboard' }).click();
  await expect(page.getByRole('main')).toContainText('Cumulative Market Depth');
});

test('presents every chapter and keeps the manual ledger intact', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({width: 1366, height: 768});
  await page.goto('/');
  const click = (name: string) => page.getByRole('button', {name, exact:true}).click();
  await click('02 Investor Verification');
  await click('Complete All Verifications');
  await click('03 Digital Payments');
  await click('Deposit ₹15,000 via UPI');
  const saved = await page.evaluate(() => localStorage.getItem('tradesim-state-v1'));
  await click('Present case study');
  const main = page.getByRole('main');
  await click('Speaker notes');
  for (const [i, chapter] of chapters.entries()) {
    await expect(main.getByRole('heading')).toHaveText(chapter.title);
    await expect(main).toContainText(chapter.question);
    expect(await page.evaluate(() => document.documentElement.scrollHeight), chapter.name).toBeLessThanOrEqual(768);
    if ([0, 6, 9].includes(i)) await page.screenshot({path: info.outputPath('step-' + i + '.png')});
    if (i === 6) {
      await expect(main).toContainText('₹12 saved');
      await expect(main).toContainText('₹18 slippage');
    }
    if (i === 9) {
      await expect(main).toContainText('+₹962');
      await click('Bearish ₹95');
      await expect(main).toContainText('−₹538');
      await click('Break-even ₹100.38');
      await expect(main).toContainText('0.00%');
    }
    if (i < chapters.length - 1) await click('Next');
  }
  await expect(main).toContainText('₹10,038 invested + ₹4,962 cash = ₹15,000');
  await click('Restart');
  await page.keyboard.press('ArrowRight');
  await expect(main.getByRole('heading')).toHaveText(chapters[1].title);
  await page.keyboard.press('ArrowLeft');
  await expect(main.getByRole('heading')).toHaveText(chapters[0].title);
  await page.keyboard.press('Escape');
  await expect(main).toContainText('Digital Payments');
  expect(await page.evaluate(() => localStorage.getItem('tradesim-state-v1'))).toBe(saved);
  expect(errors).toEqual([]);
});

test('small screen supports chapter selection and readable figures', async ({ page }) => {
  await page.setViewportSize({width: 375, height:812});
  await page.goto('/');
  await page.getByRole('button', {name:'Present case study'}).click();
  const jump = page.getByRole('combobox', {name:'Jump to chapter'});
  for (let i = 0; i < chapters.length; i++) {
    await jump.selectOption(String(i));
    await expect(page.getByRole('heading')).toHaveText(chapters[i].title);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), chapters[i].name).toBeLessThanOrEqual(375);
  }
});
