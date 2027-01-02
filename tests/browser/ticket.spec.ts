import sharp from "sharp";
import jsQR from "jsqr";
import { test, expect, type Page, type APIRequestContext } from "@playwright/test";
import Stripe from "stripe";
import { captureState } from "./screenshots";

async function readQr(image: Buffer) {
  const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
}

async function verifyTicketActions(page: Page, request: APIRequestContext, confirmedTicketUrl: string) {
  const save = page.getByRole("link", { name: "Save Ticket", exact: true });
  await expect(save).toBeVisible();
  await expect(page.getByText(/Your .* Guantanamera Gift Card/i)).toHaveCount(0);
  const qr = page.getByRole("img", { name: "Ticket QR code", exact: true });
  expect(await readQr(await qr.screenshot())).toBe(`${confirmedTicketUrl}?view=card`);
  const png = await request.get(`${confirmedTicketUrl}/receipt`);
  expect(await readQr(await png.body())).toBe(`${confirmedTicketUrl}?view=card`);
  expect(png.headers()["content-type"]).toBe("image/png");
  expect(png.headers()["cache-control"]).toContain("no-store");
  expect(png.headers()["content-disposition"]).toContain("el-solar-ticket.png");
  if (await page.evaluate(() => matchMedia("(pointer: coarse)").matches)) {
    await page.evaluate(() => {
      Object.defineProperties(navigator, {
        canShare: { value: () => true },
        share: {
          value: async ({ files }: ShareData) => {
            const file = files?.[0];
            if (file?.type === "image/png" && file.size > 0) document.body.dataset.sharedTicket = file.name;
          },
        },
      });
    });
    await save.click();
    await expect(page.locator("body")).toHaveAttribute("data-shared-ticket", "el-solar-ticket.png");
  } else {
    const download = page.waitForEvent("download");
    await save.click();
    expect((await download).suggestedFilename()).toBe("el-solar-ticket.png");
  }
  await page.getByText("Add to Calendar", { exact: true }).click();
  await expect(page.getByRole("link", { name: /Google Calendar/ })).toHaveAttribute("href", /^https:\/\/calendar.google.com/);
  await page.getByRole("heading", { name: "Ticket confirmed" }).click();
  await expect(page.getByRole("link", { name: /Google Calendar/ })).toBeHidden();
  await page.getByText("Add to Calendar", { exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("summary")).toBeFocused();
  await expect(page.getByRole("link", { name: "Back to Home", exact: true })).toHaveAttribute("href", "/");
  const ics = await (await request.get(`${confirmedTicketUrl}/calendar`)).text();
  expect(ics).toContain("DTSTART:20261231T010000Z");
  expect(ics).not.toContain(confirmedTicketUrl.split("/").pop());
  expect((await request.get("/tickets/invalid/receipt")).status()).toBe(404);
}

async function fulfillTestOrder(request: APIRequestContext, intent: Record<string, unknown>, deliveries = 1) {
  const payload = JSON.stringify({
    id: "evt_browser_success",
    type: "payment_intent.succeeded",
    livemode: false,
    data: { object: { ...intent, status: "succeeded", amount_received: 1000 } },
  });
  const signature = new Stripe("sk_test_fixture").webhooks.generateTestHeaderString({
    payload,
    secret: "whsec_fixture",
  });
  for (let i = 0; i < deliveries; i++) {
    const response = await request.post("/api/stripe/webhook", {
      data: payload,
      headers: { "Content-Type": "application/json", "stripe-signature": signature },
    });
    expect(response.status()).toBe(200);
  }
}

// Deliberate browser-side Stripe.js test double. It never simulates a real card
// payment. Real SDK/server/webhook/DB behavior is covered separately.
const mockStripeJs = `window.Stripe=function() { 
  return {
   _registerWrapper(){},registerAppInfo(){},createToken(){},createPaymentMethod(){},confirmCardPayment(){},
   elements(){return {create(type,options){window.__paymentOptions=options;const listeners={};let frame;return {
     on(event,cb){listeners[event]=cb;},off(){},update(){},destroy(){frame?.remove();},
     mount(node){frame=document.createElement('iframe');frame.title='Stripe payment fields (test double)';frame.srcdoc='<p>Secure payment fields — test double</p>';node.appendChild(frame);setTimeout(()=>listeners.ready?.(),50);}
 };},update(){},submit:async()=>({})};},
 confirmPayment:async({confirmParams})=>{window.__billingName=confirmParams.payment_method_data.billing_details.name;window.__confirmCalls=(window.__confirmCalls||0)+1;if(window.__holdPayment)await new Promise(resolve=>window.__finishPayment=resolve);return window.__decline?{error:{message:'Your card was declined.'}}:{paymentIntent:{status:'succeeded'}};}
};};`;
test.beforeEach(async ({ request, page }) => {
  await request.post("http://127.0.0.1:54329/reset");
  await request.post("http://127.0.0.1:54329/ticket-mode");
  await page.route("https://js.stripe.com/**", (route) => route.fulfill({ contentType: "application/javascript", body: mockStripeJs }));
});
test("ticket CTA stays on page; styled $10 form initializes once and embeds Payment Element", async ({ page, request }, info) => {
  await page.goto("/?event=browser-ticket-event");
  const before = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(before.orders).toHaveLength(0);
  await expect(page.getByRole("link", { name: "How to use it" })).toHaveCount(0);
  await expect(page.locator("#gift-card-offer, #gift-card-instructions")).toHaveCount(0);
  await expect(page.locator('[name="giftCardDisclaimerAccepted"], [name="displayed_disclaimer_version"]')).toHaveCount(0);
  await captureState(page, info, "ticket-form");
  await expect(page.getByRole("button", { name: /^Get My Ticket \$10$/ })).toBeVisible();
  await page.getByRole("button", { name: /^Get My Ticket \$10$/ }).click();
  await expect(page.locator("#ticket-name")).toBeFocused();
  await expect(page.locator("#event-title")).toHaveCount(1);
  expect(page.url()).toContain("/?event=browser-ticket-event");
  await expect(page.locator("#ticket-purchase")).toContainText("General Admission");
  await expect(page.locator("#ticket-purchase")).toContainText("$10");
  await expect(page.locator("input[name=quantity],select[name=quantity]")).toHaveCount(0);
  await page.getByLabel("Full name", { exact: true }).fill("Test Buyer");
  await page.getByLabel("Phone number", { exact: true }).fill("2015550123");
  await page.getByLabel("Email address", { exact: true }).fill("buyer@example.com");
  expect((await (await request.get("http://127.0.0.1:54329/ticket-state")).json()).orders).toHaveLength(0);
  await page
    .locator("#ticket-purchase form")
    .first()
    .evaluate((form) => {
      for (const [name, value] of [
        ["price", "1"],
        ["event_id", "forged"],
        ["amount_cents", "1"],
      ]) {
        const i = document.createElement("input");
        i.type = "hidden";
        i.name = name;
        i.value = value;
        form.appendChild(i);
      }
    });
  await page.getByLabel("How did you hear about us?").selectOption("Instagram");
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  await expect(page.locator("#ticket-purchase iframe")).toHaveCount(1);
  await expect(page.locator("#ticket-name")).toBeHidden();
  await captureState(page, info, "ticket-payment-ready");
  await page.waitForTimeout(1200);
  const state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(state.orders).toHaveLength(1);
  expect(state.intents).toHaveLength(1);
  expect(state.intents[0].amount).toBe(1000);
  expect(state.intents[0].currency).toBe("usd");
  expect(state.intents[0].payment_method_types).toEqual(["card"]);
  expect(await page.evaluate(() => (window as unknown as { __paymentOptions: unknown }).__paymentOptions)).toEqual({
    fields: { billingDetails: { name: "never" } },
    wallets: { applePay: "never", googlePay: "never", link: "never" },
    layout: { type: "accordion", defaultCollapsed: false },
  });
  await page.evaluate(() => {
    (window as unknown as { __holdPayment: boolean }).__holdPayment = true;
  });
  await page.getByRole("button", { name: "Buy Now", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Processing payment", exact: true })).toBeVisible();
  await expect(page.locator("[data-payment-page]")).toHaveAttribute("inert", "");
  await expect(page.locator('[role="dialog"] [aria-current="step"]')).toContainText("Processing payment…");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __billingName: string }).__billingName)).toBe("Test Buyer");
  await captureState(page, info, "ticket-processing-overlay");
  await page.evaluate(() => {
    (window as unknown as { __finishPayment: () => void }).__finishPayment();
  });
  await expect(page.locator('[role="dialog"] [aria-current="step"]')).toContainText("Preparing your ticket…");
  await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(0);
  await captureState(page, info, "ticket-payment-received");
  let releaseNavigation: () => void = () => {};
  const navigation = new Promise<void>((resolve) => {
    releaseNavigation = resolve;
  });
  await page.route("**/tickets/**", async (route) => {
    await navigation;
    await route.continue();
  });
  await fulfillTestOrder(request, state.intents[0], 2);
  await expect
    .poll(async () => {
      const emailState = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
      return emailState.orders[0]?.email_sent;
    })
    .toBe(true);
  const emailState = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(emailState.orders[0].email_claim_count).toBe(1);
  await expect(page.locator('[role="dialog"] [aria-current="step"]')).toContainText("Ticket ready");
  await captureState(page, info, "ticket-ready-overlay");
  releaseNavigation();
  await expect(page.getByRole("heading", { name: "Ticket confirmed", exact: true })).toBeVisible();
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
  await expect(page.getByRole("main")).toHaveAttribute("id", "main");
  await expect(page.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
  await expect(page.locator('a[href="#ticket-purchase"]')).toBeHidden();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(/^EST-[A-F0-9]{12}$/)).toBeVisible();
  await expect(page.getByText(/Save it now for easy check-in at the door/)).toBeVisible();
  await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(1);
  await expect(page.locator(".event-date")).toHaveCount(1);
  await expect(page.locator(".event-date time")).toHaveAttribute("datetime", "2026-12-30");
  await expect(page.locator(".event-location").first()).toHaveText("$10");
  const confirmedTicketUrl = page.url();
  await verifyTicketActions(page, request, confirmedTicketUrl);
  await page.goto(`${confirmedTicketUrl}?status=duplicate`);
  await expect(page.getByRole("heading", { name: "Existing ticket", exact: true })).toBeVisible();
  await expect(page.locator('a[href="#ticket-purchase"]')).toBeHidden();
  await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(1);
  await page.goto(confirmedTicketUrl);
  await captureState(page, info, "ticket-success");
  const ticketLink = page.getByRole("link", { name: "Open your ticket", exact: true });
  await expect(ticketLink).toHaveAttribute("href", /\/tickets\/[a-f0-9]{64}\?view=card$/);
  await ticketLink.click();
  await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(1);
  const standalone = page.getByRole("img", { name: "Ticket QR code", exact: true });
  await expect(standalone).toBeVisible();
  const src = await standalone.getAttribute("src");
  const downloaded = await request.get(`${confirmedTicketUrl}/receipt`);
  expect(Buffer.from(src!.split(",")[1], "base64").equals(await downloaded.body())).toBe(true);
  await expect(page.getByText("Show at the door")).toBeAttached();
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.locator(".event-date")).toHaveCount(1);
  await captureState(page, info, "ticket-individual-page");
  await page.goto("/?event=browser-ticket-event");
  await fillTicket(page);
  await expect(page.getByRole("heading", { name: "Existing ticket", exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(1);
  await expect(page.locator(".event-date")).toHaveCount(1);
  await expect(page.locator(".event-date time")).toHaveAttribute("datetime", "2026-12-30");
  await captureState(page, info, "ticket-already-purchased");
  const afterDuplicate = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(afterDuplicate.orders).toHaveLength(1);
  expect(afterDuplicate.intents).toHaveLength(1);
  await expect(page.locator("form")).toHaveCount(0);
  await page.goto(`/tickets/${"0".repeat(64)}`);
  await expect(page.getByRole("heading", { name: "Ticket not found", exact: true })).toBeVisible();
  await captureState(page, info, "ticket-invalid-link");
});
test("Stripe decline leaves payment retryable without creating a ticket", async ({ page, request }, info) => {
  await page.goto("/?event=browser-ticket-event");
  await fillTicket(page);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  await page.evaluate(() => {
    (window as unknown as { __decline: boolean }).__decline = true;
  });
  await page.getByRole("button", { name: "Buy Now", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(state.orders.filter((order: { ticket_code?: string }) => order.ticket_code)).toHaveLength(0);
  await expect(page.getByRole("alert").filter({ hasText: "Your card was declined." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  await expect(page.locator("#ticket-purchase iframe")).toHaveCount(1);
  await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(0);
  await captureState(page, info, "ticket-payment-declined");
});

test("RSVP event keeps RSVP form and never shows payment controls", async ({ page }) => {
  await page.goto("/?event=browser-test-event");
  await expect(page.getByRole("button", { name: "RSVP", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Get My Ticket/ })).toHaveCount(0);
  await expect(page.locator("#ticket-purchase")).toHaveCount(0);
});

async function fillTicket(page: Page) {
  await page.getByLabel("Full name", { exact: true }).fill("Test Buyer");
  await page.getByLabel("Phone number", { exact: true }).fill("2015550123");
  await page.getByLabel("Email address", { exact: true }).fill("buyer@example.com");
  await page.getByLabel("How did you hear about us?").selectOption("Instagram");
}

for (const scenario of [
  { name: "initialization-error", fixture: { ticketFailure: true }, text: "We couldn’t complete this request." },
  { name: "sales-closed", fixture: { ticketClosed: true }, text: "are now closed." },
  { name: "rate-limited", fixture: { rateLimited: true }, text: "Too many attempts." },
  { name: "processing", fixture: { processing: true }, text: "Processing payment" },
  { name: "checking-existing-payment", fixture: { checking: true }, text: "We’re checking an existing payment." },
])
  test(`ticket visual state: ${scenario.name}`, async ({ page, request }, info) => {
    await request.post("http://127.0.0.1:54329/fixture", { data: scenario.fixture });
    await page.goto("/?event=browser-ticket-event");
    if (scenario.name !== "sales-closed") {
      await fillTicket(page);
    }
    if (scenario.name === "processing") {
      await expect(page.getByRole("dialog", { name: "Processing payment", exact: true })).toBeVisible();
    } else {
      await expect(page.getByText(scenario.text, { exact: false })).toBeVisible();
    }
    await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(0);
    await captureState(page, info, `ticket-${scenario.name}`);
  });

test("ticket validation and secure payment preparation", async ({ page, request }, info) => {
  await page.goto("/?event=browser-ticket-event");
  await page.getByLabel("Full name", { exact: true }).fill("X");
  await page.getByLabel("Email address", { exact: true }).focus();
  await expect(page.locator("#ticket-name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#ticket-name")).toHaveAccessibleDescription("Enter your name.");
  await page.locator("#ticket-referral").focus();
  await page.locator("#ticket-phone").focus();
  await expect(page.locator("#ticket-referral")).toHaveAccessibleDescription("Choose how you heard about us.");
  await captureState(page, info, "ticket-validation");
  await request.post("http://127.0.0.1:54329/fixture", { data: { ticketDelay: 3000 } });
  await fillTicket(page);
  await expect(page.getByText("Preparing secure payment…")).toBeVisible();
  await expect(page.locator("#ticket-phone")).toBeDisabled();
  await captureState(page, info, "ticket-payment-loading");
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
});

test("already purchased without browser credential shows event details but no ticket credential", async ({ page, request }, info) => {
  await page.goto("/?event=browser-ticket-event");
  await fillTicket(page);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  const state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  const payload = JSON.stringify({
    id: "evt_already_purchased",
    type: "payment_intent.succeeded",
    livemode: false,
    data: { object: { ...state.intents[0], status: "succeeded", amount_received: 1000 } },
  });
  const signature = new Stripe("sk_test_fixture").webhooks.generateTestHeaderString({ payload, secret: "whsec_fixture" });
  expect((await request.post("/api/stripe/webhook", { data: payload, headers: { "Content-Type": "application/json", "stripe-signature": signature } })).status()).toBe(200);
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.goto("/?event=browser-ticket-event");
  await fillTicket(page);
  await expect(page.getByRole("heading", { name: "You already have a ticket!", exact: true })).toBeVisible();
  await expect(page.locator("#event-title, #ticket-purchase, #gift-card-instructions, #gift-card-offer")).toHaveCount(0);
  await expect(page.getByText(/use your saved ticket link or contact @el_solar_timbero/)).toBeVisible();
  await expect(page.locator('a[href="#ticket-purchase"]')).toBeHidden();
  await expect(page.locator(".event-date")).toHaveCount(1);
  await expect(page.locator(".event-date time")).toHaveAttribute("datetime", "2026-12-30");
  await expect(page.locator(".event-location").first()).toHaveText("$10");
  await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(0);
  await expect(page.getByText(/^EST-[A-F0-9]{12}$/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Save Ticket", exact: true })).toHaveCount(0);
  await captureState(page, info, "ticket-already-purchased-without-credential");
});

test("sales closed discovery and a direct initialization both reject sales without an order", async ({ page, request }, info) => {
  await request.post("http://127.0.0.1:54329/fixture", { data: { salesClosed: true } });
  await page.goto("/?event=browser-ticket-event");
  await expect(page.getByRole("heading", { name: "Online sales are now closed.", exact: true })).toBeVisible();
  await expect(page.getByText(/pay at the door|at the door via|love and support/i)).toHaveCount(0);
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Ticket QR code", exact: true })).toHaveCount(0);
  await expect(page.locator(".event-date")).toHaveCount(1);
  const state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(state.orders).toHaveLength(0);
  expect(state.intents).toHaveLength(0);
  await expect(page.locator('header a[href^="#"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^(Get My Ticket|Reserve My Spot)/ })).toHaveCount(0);
  await captureState(page, info, "ticket-sales-closed");
});

test("closed sales use the configured door price only while capacity remains", async ({ page, request }) => {
  const fixture = "http://127.0.0.1:54329/fixture";
  await request.post(fixture, { data: { salesClosed: true, posterDetails: { door_price_cents: 1750 } } });
  await page.goto("/?event=browser-ticket-event");
  await expect(page.getByRole("heading", { name: "Online sales are now closed.", exact: true })).toBeVisible();
  await expect(page.getByText("You can still come and pay at the door. $17.50 at the door via Venmo, Zelle or Cash.", { exact: true })).toBeVisible();
  await expect(page.getByText("Thank you for your love and support to the Cuban dance community in NYC. Can't wait to see you tonight!", { exact: true })).toBeVisible();
  await request.post(fixture, { data: { soldOut: true } });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Online sales are now closed.", exact: true })).toBeVisible();
  await expect(page.getByText(/pay at the door|at the door via|love and support/i)).toHaveCount(0);
});

test("sales closing after payment fields load is checked again before Stripe confirmation", async ({ page, request }) => {
  await page.goto("/?event=browser-ticket-event");
  await fillTicket(page);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  await request.post("http://127.0.0.1:54329/fixture", { data: { salesClosed: true, posterDetails: { door_price_cents: 1500 } } });
  await page.getByRole("button", { name: "Buy Now", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Online sales are now closed.", exact: true })).toBeVisible();
  await expect(page.locator("#event-title, #ticket-purchase, #gift-card-instructions, #gift-card-offer")).toHaveCount(0);
  await expect(page.getByText(/\$15 at the door via Venmo, Zelle or Cash/)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __confirmCalls?: number }).__confirmCalls ?? 0)).toBe(0);
  await expect(page.locator("form")).toHaveCount(0);
});

test("Midnight gift card follows mobile fields and sits in the desktop order summary", async ({ page, request }, info) => {
  await request.post("http://127.0.0.1:54329/fixture", { data: { ticketPromotion: true, posterDetails: { door_price_cents: 1500 } } });
  await page.goto("/?event=browser-ticket-event");
  await expect(page.locator("#ticket-purchase")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const panel = page.locator("#gift-card-instructions");

  const card = panel.locator('img[src*="Midnight-Havana"]');
  await expect(card).toBeVisible();
  await card.evaluate((image: HTMLImageElement) => image.decode());
  const desktopHeights: Record<number, number> = { 1280: 720, 1366: 768, 1440: 800, 1512: 827, 1920: 1080 };
  for (const width of info.project.name === "mobile" ? [320, 390, 640] : [641, 768, 1000, 1001, ...Object.keys(desktopHeights).map(Number)]) {
    await page.setViewportSize({ width, height: desktopHeights[width] ?? 1000 });
    await captureState(page, info, `gift-layout-${width}`);
    if (width > 1000) {
      const offer = page.getByRole("region", { name: "Guantanamera Gift Card Included" });
      const icon = await offer.locator("div[aria-hidden=true]").boundingBox();
      const text = await offer.getByRole("heading").boundingBox();
      const link = await offer.getByRole("link").boundingBox();
      if (!icon || !text || !link) throw new Error("Missing gift card banner content");
      // The desktop offer is intentionally shifted 60px left of the page center.
      expect(Math.abs((icon.x + text.x + text.width) / 2 - (width / 2 - 60))).toBeLessThan(1);
      expect(icon.x).toBeGreaterThanOrEqual(0);
      expect(text.x + text.width).toBeLessThan(link.x);
      expect(link.x + link.width).toBeLessThanOrEqual(width);
    }
    if (desktopHeights[width]) {
      await expect(page.getByRole("region", { name: "Guantanamera Gift Card Included" })).toBeInViewport({ ratio: 1 });
      await expect(page.getByText("$15 at the door via Venmo, Zelle or Cash", { exact: true })).toBeInViewport({ ratio: 1 });
    }
    const contrast = await panel
      .locator("p")
      .first()
      .evaluate((el) => {
        const luminance = (color: string) => {
          const [r, g, b] = color
            .match(/\d+/g)!
            .map(Number)
            .map((channel) => channel / 255)
            .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const foreground = luminance(getComputedStyle(el).color);
        let surface = el.parentElement!;
        while (surface.parentElement && getComputedStyle(surface).backgroundColor === "rgba(0, 0, 0, 0)") surface = surface.parentElement;
        const background = luminance(getComputedStyle(surface).backgroundColor);
        return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    const gift = await panel.evaluate((el) => el.getBoundingClientRect().toJSON());
    const summary = await page.getByRole("region", { name: "Order summary" }).evaluate((el) => el.getBoundingClientRect().toJSON());
    const form = await page.locator("#ticket-purchase form").evaluate((el) => el.getBoundingClientRect().toJSON());
    const controls = page.locator("#ticket-purchase fieldset input:not([type=hidden],[type=checkbox]), #ticket-purchase select");
    expect(await controls.evaluateAll((nodes) => nodes.map((n) => n.id))).toEqual(["ticket-name", "ticket-phone", "ticket-email", "ticket-referral"]);
    for (const control of await controls.all()) await expect(control).toHaveCSS("height", width <= 640 ? "44px" : "46px");
    expect(await controls.last().evaluate((el) => el.getBoundingClientRect().width)).toBeCloseTo(form.width);
    expect(await page.locator("#ticket-purchase").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(summary.right).toBeLessThanOrEqual(width);
    if (width <= 640) {
      expect(summary.bottom).toBeLessThanOrEqual(form.top);
      expect(gift.top).toBeGreaterThanOrEqual(form.bottom);
    } else {
      expect(summary.left).toBeGreaterThanOrEqual(form.right);
      expect(gift.left).toBeCloseTo(summary.left);
    }
  }
});

test("ticket gift-card offer requires acknowledgment before creating an order or payment", async ({ page, request }, info) => {
  await request.post("http://127.0.0.1:54329/fixture", { data: { ticketPromotion: true } });
  await page.goto("/?event=browser-ticket-event");
  const link = page.getByRole("link", { name: "How to use it" });
  await expect(page.getByRole("region", { name: "Guantanamera Gift Card Included" })).toContainText("$15");
  await expect(page.locator('[name="displayed_disclaimer_version"]')).toHaveValue("2026-10-26-ticket-gift-card-v1");
  await expect(link).toHaveAttribute("href", "#gift-card-instructions");
  await link.press("Enter");
  const panel = page.getByRole("complementary", { name: "Included with your ticket" });
  await expect(panel).toBeFocused();
  await expect(panel.getByText("At the door, show the ticket QR code from your email.")).toBeInViewport({ ratio: 1 });
  await expect(panel.getByText(/To your server, show the gift card QR code from your text/)).toBeInViewport({ ratio: 1 });
  await fillTicket(page);
  const checkbox = page.getByRole("checkbox");
  await expect(checkbox).toHaveCount(1);
  await expect(page.getByText(/my ticket purchase includes a \$15 Guantanamera gift card/)).toBeVisible();
  await page.getByLabel("Full name", { exact: true }).focus();
  await page.getByLabel("Email address", { exact: true }).focus();
  await expect(page.locator("#ticket-gift-card-error")).toContainText("acknowledge");
  let state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(state.orders).toHaveLength(0);
  expect(state.intents).toHaveLength(0);
  await checkbox.check();
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(state.orders).toHaveLength(1);
  expect(state.intents).toHaveLength(1);
  expect(state.orders[0].gift_card_disclaimer_accepted).toBe(true);
  expect(state.orders[0].disclaimer_version).toBe("2026-10-26-ticket-gift-card-v1");
  expect(state.intents[0].amount).toBe(1000);
  await captureState(page, info, "ticket-gift-card-offer");
  await page.getByRole("button", { name: "Buy Now", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await fulfillTestOrder(request, state.intents[0]);
  await expect(page.getByRole("heading", { name: "Your $15 Guantanamera gift card" })).toBeVisible();
  await captureState(page, info, "ticket-confirmed-gift");
  await page.goto(`${page.url()}?status=duplicate`);
  await expect(page.getByRole("heading", { name: "Existing ticket" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your $15 Guantanamera gift card" })).toBeVisible();
  await captureState(page, info, "ticket-existing-gift");
});

test("attendee details remain editable after card loads and reuse the same pending payment", async ({ page, request }) => {
  await page.goto("/?event=browser-ticket-event");
  await fillTicket(page);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  const before = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByRole("button", { name: "Return to payment" }).click();
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Edit details" }).click();
  await expect(page.getByLabel("Full name", { exact: true })).toBeEnabled();
  await expect(page.getByLabel("Phone number", { exact: true })).toBeEnabled();
  await expect(page.getByLabel("Email address", { exact: true })).toBeEnabled();
  await page.getByLabel("Full name", { exact: true }).fill("Updated Buyer");
  await page.getByLabel("Email address", { exact: true }).fill("updated@example.com");
  await page.getByLabel("How did you hear about us?").selectOption("Other");
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  await expect
    .poll(async () => {
      const state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
      return state.orders[0].submitted_email;
    })
    .toBe("updated@example.com");
  const after = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(after.orders).toHaveLength(1);
  expect(after.intents).toHaveLength(1);
  expect(after.orders[0].order_id).toBe(before.orders[0].order_id);
  expect(after.intents[0].id).toBe(before.intents[0].id);
  expect(after.orders[0].submitted_name).toBe("Updated Buyer");
  expect(after.orders[0].referral_source).toBe("Other");
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByLabel("Email address", { exact: true }).fill("invalid");
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toHaveCount(0);
  await page.getByLabel("Email address", { exact: true }).fill("updated@example.com");
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  // A changed phone identifies a different attendee; never retain the old card session.
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByLabel("Phone number", { exact: true }).fill("2015550124");
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  const changed = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(changed.orders).toHaveLength(2);
  expect(changed.intents).toHaveLength(2);
});

for (const url of ["/", "/?event=cuban-night-social-2026-11-09"]) {
  test(`November ticket returned by discovery renders the purchase experience at ${url}`, async ({ page, request }) => {
    await request.post("http://127.0.0.1:54329/fixture", { data: { novemberTicket: true } });
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("LOCAL ONLY — November 9 Event");
    await expect(page.getByText("No events are currently open.")).toHaveCount(0);
    await page.getByRole("button", { name: /^Get My Ticket \$10$/ }).click();
    await expect(page.getByLabel("Full name", { exact: true })).toBeVisible();
    await expect(page.getByText("General Admission", { exact: false })).toBeVisible();
    await expect(page.getByText("$10", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.locator('[name="displayed_disclaimer_version"]')).toHaveValue("2026-11-09-v1");
    await fillTicket(page);
    await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toHaveCount(0);
    // Keyboard activation avoids racing the CTA's ongoing smooth scroll.
    await page.getByRole("checkbox").focus();
    await page.getByRole("checkbox").press("Space");
    await expect(page.getByRole("checkbox")).toBeChecked();
    await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
    const state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
    expect(state.orders).toHaveLength(1);
    expect(state.orders[0].disclaimer_version).toBe("2026-11-09-v1");
    expect(state.intents).toHaveLength(1);
    expect(state.intents[0].amount).toBe(1000);
  });
}

test("a future sale has no header action until the purchase form opens", async ({ page, request }) => {
  await request.post("http://127.0.0.1:54329/fixture", { data: { salesNotStarted: true } });
  await page.goto("/?event=browser-ticket-event");
  await expect(page.getByText("This event is published. Tickets are not on sale yet.")).toBeVisible();
  await expect(page.locator('header a[href^="#"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^(Get My Ticket|Reserve My Spot)/ })).toHaveCount(0);
  await expect(page.locator("#ticket-purchase")).toHaveCount(0);
});

test("sold out event stays visible with no purchase form or promise of door admission", async ({ page, request }) => {
  await request.post("http://127.0.0.1:54329/ticket-mode");
  await request.post("http://127.0.0.1:54329/fixture", { data: { soldOut: true, posterDetails: { door_price_cents: 1500 } } });
  await page.goto("/?event=browser-ticket-event");
  await expect(page.locator('header a[href^="#"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^(Get My Ticket|Reserve My Spot)/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Tickets are sold out/i })).toBeVisible();
  await expect(page.getByLabel("Full name", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/pay at the door|at the door via/i)).toHaveCount(0);
});

test("expired reservation clears payment fields and allows retry without confirming the canceled payment", async ({ page, request }) => {
  await page.goto("/?event=browser-ticket-event");
  await fillTicket(page);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  await request.post("http://127.0.0.1:54329/fixture", { data: { reservationExpired: true } });
  await page.getByRole("button", { name: "Buy Now", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Timer expired" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __confirmCalls?: number }).__confirmCalls ?? 0)).toBe(0);
  await expect(page.getByRole("button", { name: "Try again", exact: true })).toBeVisible();
});

test("countdown expiry preserves attendee details, resets card fields on retry and supports cancel", async ({ page, request }) => {
  await request.post("http://127.0.0.1:54329/fixture", { data: { reservationMs: 300000 } });
  await page.goto("/?event=browser-ticket-event");
  await fillTicket(page);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  const attendee = await page.getByLabel("Full name", { exact: true }).inputValue();
  await expect(page.getByRole("timer", { name: "Checkout time remaining" })).toHaveText(/^[45]:[0-5][0-9]$/);
  await page.clock.install();
  await page.clock.fastForward(301000);
  await expect(page.getByRole("dialog", { name: "Timer expired" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toHaveCount(0);
  await page.clock.setSystemTime(new Date());
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(attendee);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  // Exercise server-side expiry for subsequent attempts without advancing the
  // browser clock ahead of the fixture server a second time.
  await request.post("http://127.0.0.1:54329/fixture", { data: { reservationExpired: true } });
  await page.getByRole("button", { name: "Buy Now", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Timer expired" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Timer expired" })).toHaveCount(0);
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Phone number", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Email address", { exact: true })).toHaveValue("");
  const state = await (await request.get("http://127.0.0.1:54329/ticket-state")).json();
  expect(state.intents.every((pi: { status: string }) => pi.status === "canceled")).toBe(true);
  await request.post("http://127.0.0.1:54329/fixture", { data: { reservationExpired: false } });
  await fillTicket(page);
  await expect(page.getByRole("button", { name: "Buy Now", exact: true })).toBeEnabled();
  await request.post("http://127.0.0.1:54329/fixture", { data: { reservationExpired: true } });
  await page.getByRole("button", { name: "Buy Now", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Timer expired" })).toBeVisible();
  await page.getByRole("button", { name: "Close popup", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Timer expired" })).toHaveCount(0);
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("");
});
