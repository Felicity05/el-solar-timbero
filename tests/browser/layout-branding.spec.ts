import { test, expect, type Locator } from "@playwright/test";

async function bounds(element: Locator) {
  await expect(element).toBeVisible();
  const box = await element.boundingBox();
  if (!box) throw new Error("Missing layout box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

for (const mode of ["rsvp", "ticketed"] as const) {
  test(`${mode} header and footer stay usable across screen sizes`, async ({ page, request }, info) => {
    await request.post("http://127.0.0.1:54329/reset");
    if (mode === "ticketed") await request.post("http://127.0.0.1:54329/ticket-mode");
    for (const asset of ["/artwork/el-solar-logo-transparent.png", "/artwork/guantanamera_logo_this.png", "/artwork/timbero/guanta_logo1.png", "/artwork/footer-palm-pair.png"]) {
      expect((await request.get(asset)).status()).toBe(200);
    }
    await page.goto(mode === "ticketed" ? "/?event=browser-ticket-event" : "/");
    const header = page.getByRole("banner");
    const footer = page.getByRole("contentinfo");
    const home = (region: Locator) => region.getByRole("link", { name: "El Solar Timbero home" });
    const partner = (region: Locator) => region.getByRole("link", { name: "Guantanamera Cuban Bar & Restaurant" });
    const footerInstagram = footer.locator('a[href="https://www.instagram.com/el_solar_timbero/"]');
    await expect(page.getByRole("main")).toHaveAttribute("id", "main");
    await expect(page.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
    await expect(header.locator('a[href*="instagram.com"]')).toHaveCount(0);
    await expect(footerInstagram).toHaveText("");
    await expect(footerInstagram.locator("svg")).toBeVisible();
    for (const region of [header, footer]) {
      await expect(home(region)).toHaveAttribute("href", "/");
      await expect(partner(region)).toHaveAttribute("href", "https://guantanamerany.com/");
      await expect(home(region).getByRole("img")).toHaveCSS("filter", /drop-shadow/);
    }
    await expect(footer.getByText("¡Más que un placer, un solar!", { exact: true })).toBeVisible();
    const mobile = info.project.name === "mobile";
    const widths = mobile ? [320, 360, 375, 389, 390, 419, 420, 430, 640] : [641, 720, 767, 768, 820, 959, 960, 1000, 1001, 1024, 1280, 1440, 1920, 2560, 3440];
    const cta = header.locator(mode === "ticketed" ? 'a[href="#ticket-purchase"]' : 'a[href="#rsvp-title"]');
    await expect(page.locator(mode === "ticketed" ? "#ticket-purchase" : "#rsvp-title")).toBeVisible();
    const registration = page.locator(mode === "ticketed" ? "#ticket-purchase" : 'section[aria-labelledby="rsvp-title"]');
    const controls = registration.locator("fieldset input:not([type=hidden]), fieldset select");
    expect(await controls.evaluateAll((nodes) => nodes.map((el) => el.getAttribute("name")))).toEqual(["name", "phone", "email", "referralSource"]);
    for (const [index, autocomplete] of ["name", "tel", "email"].entries()) {
      await expect(controls.nth(index)).toHaveAttribute("autocomplete", autocomplete);
    }
    await expect(registration.locator("#phone-hint")).toBeVisible();
    await expect(controls.nth(1)).toHaveAccessibleDescription("Outside the US? Include + and your country code.");
    await expect(registration.locator('input[name="website"]')).toHaveAttribute("tabindex", "-1");
    await expect(registration.locator("..").locator("aside")).toHaveCount(0);
    expect(await registration.evaluate((el) => el.clientWidth === el.parentElement?.clientWidth)).toBe(true);
    await expect(cta).toHaveText(mode === "ticketed" ? "Get Tickets!" : "RSVP");
    await page.evaluate(() => document.fonts.ready);
    for (const width of widths) {
      await test.step(`${width}px`, async () => {
        await page.setViewportSize({ width, height: 1000 });
        await footer.scrollIntoViewIfNeeded();
        for (const region of [header, footer]) {
          await region.locator("img").evaluateAll(async (images) => {
            await Promise.all(images.map((image) => (image as HTMLImageElement).decode()));
          });
        }
        const elements = [home(header), header.getByText(/Más que un placer,/), partner(header)];
        if (mobile) await expect(cta).toBeHidden();
        else elements.push(cta);
        const boxes = await Promise.all(elements.map(bounds));
        for (const [i, a] of boxes.entries()) {
          expect(a.x).toBeGreaterThanOrEqual(0);
          expect.soft(a.right, `Header ${["logo", "tagline", "sponsor", "event link"][i]} exceeds ${width}px`).toBeLessThanOrEqual(width);
          for (const b of boxes.slice(i + 1)) {
            const overlaps = Math.min(a.right, b.right) - Math.max(a.x, b.x) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 1;
            expect.soft(overlaps, `Header elements ${i} and ${boxes.indexOf(b)} overlap at ${width}px`).toBe(false);
          }
        }
        const left = await bounds(home(footer));
        const center = await bounds(footerInstagram);
        const right = await bounds(partner(footer));
        expect(center.right).toBeLessThanOrEqual(right.x);
        expect(Math.max(center.y, right.y)).toBeLessThan(Math.min(center.bottom, right.bottom));
        if (mobile) {
          expect(left.bottom).toBeLessThanOrEqual(Math.min(center.y, right.y));
          for (const logo of [home, partner]) {
            const imageWidth = (region: Locator) =>
              logo(region)
                .getByRole("img")
                .evaluate((image) => image.clientWidth);
            expect(await imageWidth(footer)).toBeLessThan(await imageWidth(header));
          }
        } else {
          expect(left.right).toBeLessThan(center.x);
          expect(Math.max(left.y, center.y, right.y)).toBeLessThan(Math.min(left.bottom, center.bottom, right.bottom));
          if (width > 1600) {
            // V2 centers the logo and description together inside the left column.
            const branding = await bounds(home(footer).locator(".."));
            expect(branding.x).toBeLessThan(width * 0.05);
            expect(branding.right).toBeLessThan(center.x);
            expect(right.right).toBeGreaterThan(width * 0.89);
          }
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({ path: `test-results/branding-${mode}-${width}.png`, fullPage: true });
      });
    }
  });
}
