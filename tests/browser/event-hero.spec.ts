import { test, expect } from "@playwright/test";
import { captureState } from "./screenshots";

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

for (const timezoneId of ["America/Los_Angeles", "Asia/Tokyo"]) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId });

    test("hero shows venue-local midnight, address and fractional ticket price", async ({ page, request }, info) => {
      await request.post(`${mock}/ticket-mode`);
      const posterDetails = {
        name: "Cuban Night Social",
        event_date: "2027-01-11",
        starts_at: "2027-01-12T01:00:00Z",
        ends_at: "2027-01-12T05:00:00Z",
        timezone: "America/New_York",
        venue_name: "Guantanamera",
        venue_address: "939 8th Ave, New York, NY",
        price_cents: 1050,
      };
      await request.post(`${mock}/fixture`, { data: { posterDetails } });
      await page.route("https://js.stripe.com/**", (route) => route.abort());
      await page.goto("/?event=browser-ticket-event");
      const hero = page.getByRole("region", { name: posterDetails.name });
      await expect(hero.locator("time")).toHaveText("Monday, January 11");
      await expect(hero.locator(".event-date")).toContainText("8PM – Midnight");
      await expect(hero.locator(".event-location")).toHaveText("Guantanamera – 939 8th Ave, New York, NY");
      await expect(hero.getByRole("button", { name: "Get Ticket $10.50", exact: true })).toBeVisible();
      await expect(page.locator("#ticket-purchase")).toContainText("$10.50");
      if (timezoneId === "Asia/Tokyo") {
        for (const width of info.project.name === "mobile" ? [320, 390, 560, 561] : [641, 768, 1366, 3440]) {
          await page.setViewportSize({ width, height: 1000 });
          await captureState(page, info, `poster-details-${width}`);
          const details = hero.locator(".event-date, .event-location");
          expect(await details.evaluateAll((rows) => rows.every((row) => row.scrollWidth <= row.clientWidth))).toBe(true);
          const clock = hero.locator(".event-date span > svg");
          if (width <= 640) {
            await expect(clock).toBeVisible();
            await expect(clock.locator("..")).toHaveCSS("justify-content", "center");
            await expect(hero.locator(".event-location")).toHaveCSS("text-align", "center");
          } else {
            await expect(clock).toBeHidden();
          }
          if (width <= 560) {
            const figures = hero.locator('img[src*="drummer"], img[src*="dancer"]');
            const [drummer, dancer] = await figures.evaluateAll((images) => images.map((img) => img.getBoundingClientRect().toJSON()));
            // The address can extend over the faded artwork. Keep the venue name between
            // the figures and verify that the address stays in front at both ends.
            const location = hero.locator(".event-location");
            const venue = await location.evaluate((row) => row.getBoundingClientRect().toJSON());
            const name = await location.locator("p").evaluate((p) => {
              const range = document.createRange();
              range.selectNodeContents(p.firstChild!);
              return range.getBoundingClientRect().toJSON();
            });
            expect(name.left).toBeGreaterThanOrEqual(drummer.right);
            expect(name.right).toBeLessThanOrEqual(dancer.left);
            const address = location.getByText("939 8th Ave, New York, NY", { exact: true });
            await expect(address).toBeInViewport({ ratio: 1 });
            expect(
              await address.evaluate((el) => {
                const { left, right, top, height } = el.getBoundingClientRect();
                return [left + 1, right - 1].every((x) => el.contains(document.elementFromPoint(x, top + height / 2)));
              }),
            ).toBe(true);
            expect(venue.top).toBeGreaterThanOrEqual(Math.max(drummer.top, dancer.top));
            expect(venue.bottom).toBeLessThanOrEqual(Math.min(drummer.bottom, dancer.bottom));
          }
        }
      }
    });
  });
}
