import { test, expect } from "@playwright/test";

const mock = "http://127.0.0.1:54329";

test.beforeEach(async ({ request }) => {
  await request.post(`${mock}/reset`);
});

for (const [name, banner, subtitle] of [
  ["El Solar Timbero — Cuban Night Social", "CUBAN NIGHT", "SOCIAL"],
  ["LOCAL DEV — $10 Ticket Test Event", "LOCAL DEV — $10", "TICKET TEST EVENT"],
]) {
  test(`poster displays the curved title and subtitle for ${name}`, async ({ page, request }, info) => {
    await request.post(`${mock}/fixture`, { data: { eventName: name } });
    await page.goto("/");
    const hero = page.getByRole("region", { name, exact: true });
    const heading = hero.getByRole("heading", { level: 1, name, exact: true });
    await expect(hero.getByRole("img", { name: "El Solar Timbero" })).toBeVisible();
    await expect(heading.locator("svg")).toHaveAttribute("aria-hidden", "true");
    await expect(heading.locator("textPath")).toHaveText([banner, subtitle]);
    await expect(heading.locator("image")).toHaveCount(2);
    const tagline = hero.getByText("Timba, Son y lo mejor de la música cubana", { exact: true });
    await expect(tagline).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const widths = info.project.name === "mobile" ? [320, 375, 390, 425, 560, 561, 640] : [641, 720, 768, 1024, 1366, 1440, 1920, 3440];
    for (const width of widths) {
      await test.step(`${width}px`, async () => {
        await page.setViewportSize({ width, height: 1000 });
        const title = await heading.evaluate((node) => node.getBoundingClientRect().toJSON());
        expect(Math.abs(title.x + title.width / 2 - width / 2)).toBeLessThan(width * 0.06);
        for (const part of await heading.locator("textPath, image").all()) {
          await expect(part).toBeVisible();
          const box = await part.evaluate((node) => node.getBoundingClientRect().toJSON());
          expect(box.left).toBeGreaterThanOrEqual(title.left);
          expect(box.right).toBeLessThanOrEqual(title.right);
        }
        if (width <= 560) {
          const scene = hero.locator('div[aria-hidden="true"]').first();
          const art = await scene.evaluate((node) => node.getBoundingClientRect().toJSON());
          expect(title.top).toBeGreaterThanOrEqual(art.top);
          expect(title.bottom).toBeLessThanOrEqual(art.bottom);
        }
      });
    }
  });
}
