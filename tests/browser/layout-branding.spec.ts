import { test, expect } from "@playwright/test";

for (const mode of ["rsvp", "ticketed"] as const) {
  test(`${mode} header and footer stay usable across screen sizes`, async ({ page, request }, info) => {
    await request.post("http://127.0.0.1:54329/reset");
    if (mode === "ticketed") await request.post("http://127.0.0.1:54329/ticket-mode");
    for (const asset of ["/artwork/el-solar-logo-transparent.png", "/artwork/guantanamera_logo_this.png"]) {
      expect((await request.get(asset)).status()).toBe(200);
    }
    await page.goto(mode === "ticketed" ? "/?event=browser-ticket-event" : "/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("img", { name: "Guantanamera — Cuban Restaurant & Bar", exact: true })).toBeVisible();
    await expect(header.getByText(/Más que un placer,/)).toBeVisible();
    await expect(header.getByRole("link", { name: "El Solar Timbero home" })).toHaveAttribute("href", "/");
    await expect(header.getByRole("link", { name: "Follow El Solar Timbero on Instagram" })).toBeVisible();
    const footer = page.getByRole("contentinfo");
    const solar = footer.getByRole("img", { name: "El Solar Timbero", exact: true });
    const partner = footer.getByRole("img", { name: "Guantanamera", exact: true });
    await expect(solar).toBeVisible();
    await expect(partner).toBeVisible();
    await expect(footer.getByText("Más que un placer, un solar.", { exact: true })).toBeVisible();
    await expect(footer.getByRole("link")).toHaveAttribute("href", "https://www.instagram.com/el_solar_timbero/");
    const widths = info.project.name === "mobile" ? [320, 360, 390, 430, 640] : [641, 768, 820, 1000, 1001, 1024, 1280, 1440, 1920];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      for (const image of [header.getByRole("img", { name: "Guantanamera — Cuban Restaurant & Bar", exact: true }), solar, partner]) {
        await expect.poll(() => image.evaluate((node) => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      }
      // Check actual visible elements: clipped overflow alone can hide overlap.
      const headerElements = [
        header.getByRole("link", { name: "El Solar Timbero home" }),
        header.getByText(/Más que un placer,/),
        header.getByRole("img", { name: "Guantanamera — Cuban Restaurant & Bar", exact: true }),
        header.getByRole("link", { name: "Follow El Solar Timbero on Instagram" }),
      ];
      if (width > 640) {
        const cta = header.getByRole("link", { name: mode === "ticketed" ? "Get Ticket" : "RSVP", exact: true });
        await expect(cta).toBeVisible();
        headerElements.push(cta);
      }
      const boxes = await Promise.all(headerElements.map((element) => element.boundingBox()));
      for (let i = 0; i < boxes.length; i++) {
        const a = boxes[i]!;
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.x + a.width).toBeLessThanOrEqual(width);
        for (const b of boxes.slice(i + 1)) {
          const overlaps = Math.min(a.x + a.width, b!.x + b!.width) - Math.max(a.x, b!.x) > 1 && Math.min(a.y + a.height, b!.y + b!.height) - Math.max(a.y, b!.y) > 1;
          expect(overlaps, `Header elements overlap at ${width}px`).toBe(false);
        }
      }
      const left = await solar.boundingBox();
      const right = await partner.boundingBox();
      expect(left!.x + left!.width).toBeLessThan(right!.x);
      expect(Math.abs(left!.y + left!.height / 2 - right!.y - right!.height / 2)).toBeLessThan(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `test-results/branding-${mode}-${width}.png`, fullPage: true });
    }
  });
}
