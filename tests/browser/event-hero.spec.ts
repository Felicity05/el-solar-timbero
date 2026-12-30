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
    const widths = info.project.name === "mobile" ? [320, 350, 351, 375, 390, 391, 425, 560, 561, 640] : [641, 720, 768, 820, 1000, 1001, 1024, 1366, 1440, 1920, 3440];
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
        const script = await tagline.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getBoundingClientRect().toJSON();
        });
        if (width <= 560) {
          const lines = await tagline.evaluate((el) => Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)));
          expect(lines).toBe(width <= 390 ? 2 : 1);
        }
        expect(script.left).toBeGreaterThanOrEqual(0);
        expect(script.right).toBeLessThanOrEqual(width);
        // The desktop tagline uses a negative margin inside the SVG's bottom whitespace.
        const subtitle = await heading
          .locator("textPath")
          .last()
          .evaluate((el) => el.getBoundingClientRect().toJSON());
        expect(script.top).toBeGreaterThanOrEqual(subtitle.bottom);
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

test("long event subtitles wrap without covering the tagline", async ({ page, request }, info) => {
  const name = "Cuban Night Social with special guests from Havana";
  await request.post(`${mock}/fixture`, { data: { eventName: name } });
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1, name, exact: true });
  await expect(heading.locator("textPath")).toHaveCount(1);
  const subtitle = heading.locator('span[aria-hidden="true"]');
  await expect(subtitle).toHaveText("Social with special guests from Havana");
  await page.evaluate(() => document.fonts.ready);
  for (const width of info.project.name === "mobile" ? [320, 560, 640] : [641, 1000, 1366, 3440]) {
    await page.setViewportSize({ width, height: 1000 });
    const box = await subtitle.evaluate((el) => el.getBoundingClientRect().toJSON());
    const tagline = await page.getByText("Timba, Son y lo mejor de la música cubana").evaluate((el) => el.getBoundingClientRect().toJSON());
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(width);
    expect(box.bottom).toBeLessThanOrEqual(tagline.top + 0.25 * tagline.height);
  }
});

test("ticketed events with a gift card hide missing and null door prices", async ({ page, request }) => {
  await request.post(`${mock}/ticket-mode`);
  await page.route("https://js.stripe.com/**", (route) => route.abort());
  for (const posterDetails of [{}, { door_price_cents: null }]) {
    await request.post(`${mock}/fixture`, { data: { ticketPromotion: true, posterDetails } });
    await page.goto("/?event=browser-ticket-event");
    await expect(page.getByRole("button", { name: "Get My Ticket $10", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Guantanamera Gift Card Included" })).toContainText("$15");
    await expect(page.getByText(/at the door via/i)).toHaveCount(0);
  }
});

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
        door_price_cents: 1750,
      };
      await request.post(`${mock}/fixture`, { data: { posterDetails } });
      await page.route("https://js.stripe.com/**", (route) => route.abort());
      await page.goto("/?event=browser-ticket-event");
      const hero = page.getByRole("region", { name: posterDetails.name });
      await expect(hero.locator("time")).toHaveText("Monday, January 11");
      await expect(hero.locator(".event-date")).toContainText("8PM – Midnight");
      await expect(hero.locator(".event-location")).toHaveText("Guantanamera – 939 8th Ave, New York, NY");
      await expect(hero.getByRole("button", { name: "Get My Ticket $10.50", exact: true })).toBeVisible();
      await expect(hero.getByText("$17.50 at the door via Venmo, Zelle or Cash", { exact: true })).toBeVisible();
      await expect(page.locator("#ticket-purchase")).toContainText("$10.50");
      if (timezoneId === "Asia/Tokyo") {
        for (const width of info.project.name === "mobile" ? [320, 350, 390, 560, 561, 640] : [641, 768, 820, 1000, 1001, 1366, 3440]) {
          await page.setViewportSize({ width, height: 1000 });
          // Resizing can switch the responsive image sources before the next frame.
          await expect.poll(() => hero.locator("img").evaluateAll((images) => images.every((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0))).toBe(true);
          await captureState(page, info, `poster-details-${width}`);
          const action = hero.getByRole("button", { name: "Get My Ticket $10.50", exact: true });
          await expect(action.locator('img[alt=""]')).toBeVisible();
          await expect(action).toHaveCSS("filter", /drop-shadow/);
          const bounds = await action.evaluate((el) => el.getBoundingClientRect().toJSON());
          expect(bounds.left).toBeGreaterThanOrEqual(7);
          expect(bounds.right).toBeLessThanOrEqual(width - 7);
          expect(bounds.height).toBeGreaterThanOrEqual(44);
          const label = action.getByText("Get My Ticket", { exact: true });
          expect(await label.evaluate((el) => el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)))).toBe(true);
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
            expect(name.bottom).toBeLessThanOrEqual(Math.min(drummer.bottom, dancer.bottom));
            const scene = await figures
              .first()
              .locator("..")
              .evaluate((el) => el.getBoundingClientRect().toJSON());
            expect(venue.bottom).toBeLessThanOrEqual(scene.bottom);
            expect(bounds.top).toBeGreaterThan(venue.bottom);
          }
        }
      }
    });
  });
}
