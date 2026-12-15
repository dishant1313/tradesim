import { expect, test } from '@playwright/test';

test('institution diagram stays inside its boundary and follows the selected flow', async ({ page }, info) => {
  await page.goto('/');
  const diagram = page.getByRole('group', {name:'Equity purchase flows'});
  await expect(diagram.getByRole('button')).toHaveCount(7);
  for (const width of [1536, 1120, 820]) {
    await page.setViewportSize({width, height:900});
    const bounds = await diagram.locator(':scope > rect').boundingBox();
    for (const card of await diagram.locator('[role="button"] > rect').all()) {
      const box = await card.boundingBox();
      expect(box!.x).toBeGreaterThan(bounds!.x);
      expect(box!.y).toBeGreaterThan(bounds!.y);
      expect(box!.x + box!.width).toBeLessThan(bounds!.x + bounds!.width);
      expect(box!.y + box!.height).toBeLessThan(bounds!.y + bounds!.height);
    }
    if (width === 1536) await diagram.screenshot({path:info.outputPath('network.png')});
  }
  const routes = diagram.locator('path[marker-end]');
  await expect(routes).toHaveCount(9);
  expect(await routes.evaluateAll(paths => paths.every(path =>
    path.getAttribute('d') === path.parentElement?.querySelector('animateMotion')?.getAttribute('path')
  ))).toBe(true);
  for (const [label, count] of [['Information',3], ['Funds',4], ['Securities',2], ['All Flows',9]] as const) {
    await page.getByRole('button', {name:new RegExp(label)}).click();
    await expect(routes).toHaveCount(count);
  }
  await diagram.getByRole('button', {name:'Depository'}).press('Enter');
  await expect(diagram.getByRole('button', {name:'Depository'})).toHaveAttribute('aria-pressed','true');
});
