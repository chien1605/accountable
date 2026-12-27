import type { Page } from "@playwright/test";

type Point = { x: number; y: number };

/**
 * Drags from one point to another in several steps. The drag and drop library often
 * does not pick up a drag made in one jump.
 */
export async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 8, from.y + 8, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 20 });
  // Let the other cards make room before dropping.
  await page.waitForTimeout(150);
  await page.mouse.up();
}

export async function middle(page: Page, selector: string): Promise<Point> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} is not on screen`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
