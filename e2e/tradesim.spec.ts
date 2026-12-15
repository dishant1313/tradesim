import { expect, test } from '@playwright/test';
import { GUIDED_STAGES } from '../src/data/education';

const modules = [
  'Equity Purchase & T+1 Settlement Architecture',
  'Investor Verification & Onboarding',
  'Digital Payments (Simulated UPI)',
  'Cumulative Market Depth',
  'Order Matching Engine & Execution Visualizer',
  'Clearing and T+1 Settlement',
  'Portfolio Management, Market Scenarios & Risk Lab',
  'Audit History & Event Ledger',
  'Coursera Specializations',
];

test('opens all nine modules and restores market and execution on reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  for (const [index, text] of modules.entries()) {
    await page.getByRole('button', { name: new RegExp('^0' + (index + 1) + ' ') }).click();
    const main = page.getByRole('main');
    await expect(main).toContainText(text);
    if (index === 3 || index === 4) {
      await page.reload();
      await expect(main).toContainText(text);
    }
  }
  expect(errors).toEqual([]);
});

test('manually funds, trades and settles without an equity jump', async ({ page }) => {
  await page.goto('/');
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  const main = page.getByRole('main');
  await click('02 Investor Verification');
  await click('Complete All Verifications');
  await click('03 Digital Payments');
  await click('Deposit ₹15,000 via UPI');
  await click('04 Market Dashboard');
  await click('Validate & Route to Matching Visualizer');
  await click('05 Order Execution');
  await click('Execute Next Match');
  await click('Execute Next Match');
  await expect(main).toContainText('₹10,038');
  await click('07 Portfolio and Risk');
  await expect(main).toContainText('₹15,012');
  await click('06 Clearing and Settlement');
  await click('Advance to T+1');
  await expect(main).toContainText('100 ABC settled');
  await click('07 Portfolio and Risk');
  await expect(main).toContainText('₹15,012');
  await click('3. Insufficient Holdings (100 vs 150 sell)');
  await expect(main).toContainText('ORDER REJECTED');
});

test('plays every guided stage through settlement and audit', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: 'Guided Demo', exact: true }).first().click();
  const main = page.getByRole('main');
  for (const [index, stage] of GUIDED_STAGES.entries()) {
    await expect(page.getByText('Stage ' + (index + 1) + ' / 9', { exact: true })).toBeVisible();
    await expect(main).toContainText(modules[[0,1,2,3,4,4,5,6,7][index]]);
    await page.clock.fastForward(2000);
    if (stage.id === 'settlement') await expect(main).toContainText('100 ABC settled');
    await page.clock.fastForward(stage.durationMs - 2000);
  }
  await expect(main).toContainText('100 settled ABC shares');
  await expect(main).toContainText('TRD002');
});
