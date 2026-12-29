# El Solar Timbero V2 redesign and execution plan

**Status** — Proposed work on `feature/redesign-v2`. The V2 header, footer, logo links, Instagram link, fonts and shared button treatment are already in place. The checkboxes below track future implementation.

**Goal** — Turn the public event page into a responsive Cuban concert poster with a two-step checkout. Keep existing tickets valid, preserve the RSVP experience and leave the organizer and door tools working as they do today.

**Start here** — Extract the shared public page wrapper and verify that the current pages look and behave the same. Then build the hero. Introduce the remaining components as each section needs them.

## Design reference and decisions

The supplied desktop mockup shows the page in this order.

1. The completed header contains the circular logo, star, slogan, venue branding and event action.
2. A parchment hero places the drummer and Cuban flag on the left, the dancer and Havana architecture on the right, and the event poster in the center. The poster includes the wordmark, “Presents”, a curved title on a burgundy banner, teal flourishes, a script tagline, date, venue, ticket action and optional door price.
3. A gift card strip includes a $15 card icon, benefit summary and “How to use it” link.
4. A ticket-shaped registration panel has a burgundy border, navy offset shadow and dashed divider. The left panel explains the gift card. The right panel collects attendee information, then displays payment.
5. The completed navy footer closes the page.

**Working interpretation** — The two large ticket illustrations in the mockup represent consecutive states of one panel. Render one registration panel at a time. Keep the gift card information in place as the right side changes. The mockup shows desktop only. On smaller screens, prioritize legible event details, the primary action and a usable single-column form.

| Decision to confirm | Recommended approach |
| --- | --- |
| Event title | Use the illustrated treatment for Cuban Night Social and allow longer or different event names to wrap. Keep one accessible heading. |
| Door admission | Confirm whether the $15 price and Zelle, Venmo or cash terms apply to every event. The public event model has no dedicated door-price field. Omit unconfirmed terms. Plan a separate backward-compatible data change only if per-event configuration is needed. |
| Gift card terms | Confirm the amount, SMS delivery, redemption timing and eligibility with the venue. Preserve the versioned consent flow. Distinguish the admission QR code from the restaurant’s gift card code. |
| Payment methods | Keep Stripe’s Payment Element. Show only methods supported by the active integration, browser, device and domain. |
| Editing details | Provide an Edit details action on the payment step and retain the existing recovery and cancellation behavior. |

## Architecture review

### Why the header and footer appear in two pages

[Home](../src/app/page.tsx) displays the selected event and registration flow. The [issued-ticket page](../src/app/tickets/%5Btoken%5D/page.tsx) displays an existing purchase. They import the same header and footer implementations. Each route repeats the surrounding page structure, which is why previous border and spacing changes required edits in two places.

The [root layout](../src/app/layout.tsx) owns fonts, metadata and the document structure. Keep it neutral. The homepage action depends on the selected event, and the ticket route can render a standalone card based on a query parameter. A reusable server component called `SiteLayout` lets each page choose the correct presentation without moving routes or adding client-side route detection.

| Route or state | Public header and footer | Event action |
| --- | --- | --- |
| Open RSVP or ticketed event at `/` or `/?event=…` | Yes | RSVP or Get Tickets, targeting the actual form |
| Closed, unavailable, sold out or not yet on sale | Yes for normal event states | Hide actions without a valid target |
| Full ticket at `/tickets/[token]`, including `?status=duplicate` | Yes | None |
| Standalone ticket at `/tickets/[token]?view=card` | No | None |
| Payment return at `/ticket/return` | No | None |
| Admin and door check-in | Existing separate layouts | None |
| Discovery failure, ticket read failure or invalid token | Preserve existing error handling during extraction | None |

Keep the shared wrapper responsible for background, width, clipping, shadow, page height, skip link, one main landmark, header and footer. Preserve the homepage’s `data-payment-page` marker, result visibility behavior, form anchors and empty-state centering. Keep standalone and error returns outside the wrapper where applicable.

### Where refactoring will help

| Area | Current behavior and reason to change | Proposed responsibility |
| --- | --- | --- |
| [Home](../src/app/page.tsx) | Fetches events, resolves the URL, selects states, binds actions and renders the page | Keep discovery and action binding on the server. Extract event rendering and testable state selection. |
| [EventHero](../src/components/event/EventHero.tsx) | Couples the old Capitol, car, couple and palms to a left-aligned title | Separate decorative artwork from dynamic content. Reuse [existing artwork](../public/artwork/timbero/) and the hero CSS module. |
| [EventDetails](../src/components/event/EventDetails.tsx) | One label appends PM to a localized time. Some prices round to whole dollars. | Share date, time range and currency formatting across the hero, form and results. |
| [TicketPurchaseForm](../src/components/tickets/TicketPurchaseForm.tsx) and [RsvpExperience](../src/components/rsvp/RsvpExperience.tsx) | Repeat the form grid and right-hand BrandPanel | Share a registration layout with an optional left panel and responsive stacking. |
| [Button styles](../src/components/shared/button-styles.ts) | The shared string and individual callers both set font size and padding | Keep the completed outlined treatment. Separate base appearance, variant and size to avoid conflicting utilities. |
| [Form styles](../src/components/shared/form-styles.ts) | Public, admin and check-in forms consume the same styles | Scope V2 styles to public forms and reuse attendee fields where validation allows. |
| [TicketPurchaseForm](../src/components/tickets/TicketPurchaseForm.tsx) | Roughly 405 lines combine attendee input, automatic payment preparation, reservation handling and presentation | Extract the two views first. Keep a single owner for checkout state, then introduce explicit submission. |
| [TicketPayment](../src/components/tickets/TicketPayment.tsx) | Already integrates Stripe and checks sales before confirmation | Preserve the integration. Customize the surrounding UI and Stripe appearance settings. |

### Proposed component map

Names marked “new” are candidates. Keep small pieces inline until separating them improves readability or reuse.

```text
src/
├── app/
│   ├── layout.tsx, page.tsx, globals.css
│   ├── actions.ts, ticket-actions.ts
│   └── admin/, check-in/, ticket/, tickets/, api/
├── components/
│   ├── layout/
│   │   ├── SiteLayout.tsx                              new
│   │   └── SiteHeader.tsx, SiteFooter.tsx               completed
│   ├── event/
│   │   ├── EventExperience.tsx, HeroArtwork.tsx         new
│   │   ├── EventHero.tsx, EventHero.module.css, EventDetails.tsx, HeroCta.tsx
│   │   ├── GiftCardBanner.tsx, GiftCardPanel.tsx        new
│   │   ├── RegistrationLayout.tsx                       new
│   │   └── EventResultLayout.tsx, EventResultCard.tsx
│   ├── forms/
│   │   └── AttendeeFields.tsx, FormField.tsx, FormSelect.tsx   new as needed
│   ├── tickets/
│   │   ├── TicketPurchaseForm.tsx
│   │   ├── TicketAttendeeStep.tsx, TicketPaymentStep.tsx      new
│   │   ├── useTicketCheckout.ts                               new if needed
│   │   ├── TicketPayment.tsx, useTicketPurchase.ts
│   │   ├── PaymentProcessingOverlay.tsx, ReservationCountdown.tsx
│   │   └── TicketConfirmation.tsx, TicketResult.tsx, TicketCard.tsx
│   ├── rsvp/
│   │   └── RsvpExperience.tsx, RsvpForm.tsx, RsvpResult.tsx, EventClosed.tsx
│   └── shared/
│       ├── button-styles.ts, form-styles.ts
│       ├── public-form-styles.ts                        new if needed
│       └── ElSolarLogoLink.tsx, GuantanameraLogoLink.tsx, InstagramLink.tsx
└── lib/
    ├── events/
    │   └── format-event.ts, get-event-state.ts         new
    └── admin/, tickets/, rsvp/, supabase/
```

### Boundaries to preserve

- Leave the completed header and footer designs in place. Reuse the existing `font-body`, `font-serif`, `font-cursive` and `font-display` roles.
- Keep event discovery, pricing, eligibility, consent verification and payment fulfillment authoritative on the server. Preserve server actions, webhook processing, database migrations and email delivery.
- Preserve ticket URLs, token handling, QR validation, confirmation polling, duplicate purchase recovery, expiration and cancellation. Keep ticket pages private with their current metadata and response headers.
- Leave authentication, admin forms and check-in screens outside the public redesign. Keep `archive/v1` and the `v1.0.0` snapshot intact.
- Keep the existing result components, payment overlay, countdown and [purchase polling hook](../src/components/tickets/useTicketPurchase.ts) unless a specific UI requirement calls for a change.

## Execution plan

### Phase 1 — Shared layout and event selection

**Priority: high. Effort: low to medium.** Preserve the current appearance while separating the page structure from event behavior.

- [x] Capture [baseline screenshots and test results](../refrence/v1/README.md) for open RSVP, ticketed, closed, confirmation and card-only views.
- [x] Extract `SiteLayout` and use it on the homepage and full ticket page. Preserve skip navigation, form IDs, result visibility and empty-state centering.
- [x] Extract `EventExperience` and a pure event-state resolver. Preserve the distinction between a missing selection, an unknown slug, an empty event list and a database error.
- [x] Preserve the existing priority when sold-out and closed flags overlap. Retain the event slug as the registration key so state resets between events.
- [x] Verify which header actions have a valid target. Address any behavior changes separately from the wrapper extraction.
- [x] Review button sizing and introduce shared formatting helpers before wiring up the new hero.

The homepage only offers a header action for an open form. RSVP confirmations and duplicates hide the action when the form disappears. For the new hero, use `outlinedButtonStyle` with its own sizing and the [event formatting helpers](../src/lib/events/format-event.ts) for dates, time ranges and prices.

**Exit check** — One header and footer per full public page, none on standalone tickets, and unchanged route URLs. Existing event selection and confirmation tests pass.

Suggested commit — `refactor: share public site layout and event presentation logic`

### Phase 2 — Poster hero

**Priority: high. Effort: medium.**

- [x] Replace the old hero scene with the supplied paper, drummer, flag, dancer and Havana artwork. Layer the figures, flag, palms and Havana buildings independently over `paper-ultrawide.webp`.
- [x] Center the wordmark, title, stars, dividers and script tagline. Keep decorative images out of the accessibility tree and leave the title readable when artwork crops.
- [x] Render real event dates, venue, address, time and price. Test an overnight event, midnight, fractional-dollar prices and different browser time zones.
- [x] Apply shared action styles to the hero. Preserve scrolling and focus on the first usable field. Keep the CTA meaningful on mobile and when no tickets can be purchased.
- [x] Test short and long titles, phone layouts, tablet widths and ultrawide screens. Confirm that the approved header and footer are unchanged.

**Exit check** — Both RSVP and paid events render correctly with live event data. Text and controls remain visible without overlapping the artwork.

Suggested commit — `feat: redesign event hero with vintage Cuban poster styling`

### Phase 3 — Gift card experience

**Priority: high. Effort: medium.**

- [x] Create `GiftCardBanner` and `GiftCardPanel`. Link “How to use it” to the instructions on the same page.
- [x] Use the event’s promotion configuration and admission mode. Keep language consistent with [ticket promotion validation](../src/lib/tickets/promotion.ts) and the RSVP consent rules.
- [x] Show paid-ticket wording only for eligible paid events. Use appropriate wording for eligible free events. Hide the offer, panel and promotion consent when there is no promotion.
- [x] Explain what to show at the door and what to show the restaurant. Keep the instructions accessible on phones.

**Exit check** — Verify all four combinations of RSVP or paid admission, each with and without a promotion. No ineligible event promises a gift card.

Suggested commit — `feat: add responsive gift card promotion and redemption details`

### Phase 3.5 — Configurable door pricing

**Priority: high. Effort: medium.**

- [ ] Add a new Supabase migration for `public.events.door_price_cents`, a nullable positive integer with no default. Leave existing events at `NULL`. Defer any historical backfill to a separate, optional script.
- [ ] Update `admin_save_event()` to save or clear the price and preserve it when an older client omits the field. Copy it in `admin_duplicate_event()`, expose it in `get_available_rsvp_events()` and verify that `admin_event_detail()` returns it.
- [ ] Add an optional door price beside the online price in `EventForm.tsx` for ticketed events. In `src/lib/admin/events.ts`, reuse `priceCents()` to validate dollar input and convert it to cents. Clear the price on blank input or a switch to RSVP.
- [ ] Extend the discovery schema in `rsvp-event.ts`. Use `formatEventPrice()` in `EventExperience.tsx` and pass the formatted price to `HeroCta.tsx`. Show “`<doorPrice>` at the door via Venmo, Zelle or Cash” only for ticketed events with a configured price.
- [ ] Update the closed state in `TicketResult.tsx` to use the message below when a door price is configured. Replace `<doorPrice>` with the formatted amount. With no price, show only “Online sales are now closed.” Avoid inviting guests to sold-out events, including when the sales window has closed.
- [ ] Set a $15 door price for the local ticketed fixture in `supabase/seed.local.sql`. Test creating, editing, duplicating and clearing prices, including fractional dollars, invalid values and V1 compatibility.
- [ ] Run database, unit and browser tests. Review the hero and sales-closed page on mobile and desktop for priced, unpriced, sold-out and RSVP events.

**Sales-closed message with a configured door price**

> Online sales are now closed. You can still come and pay at the door. `<doorPrice>` at the door via Venmo, Zelle or Cash. Thank you for your love and support to the Cuban dance community in NYC. Can't wait to see you tonight!

**Exit check** — The hero and closed page use the same event-specific door price. Online ticket prices, Stripe charges, gift card values, existing orders and QR codes remain unchanged.

Suggested commit — `feat: configure door pricing per event`

### Phase 4 — Registration layout and attendee fields

**Priority: high. Effort: medium.**

- [ ] Build the bordered ticket container, dashed divider and offset shadow. Let it collapse to one usable column without an aside.
- [ ] Replace the duplicated form grid. Check remaining uses before retiring `BrandPanel`.
- [ ] Share full name, email, phone and referral fields where practical. Preserve input names, autocomplete, field errors, focus behavior, hidden anti-spam fields and accessible labels.
- [ ] Keep validation and consent specific to each flow. Separate public control styles from internal forms.
- [ ] Reuse the shared button treatment for primary, secondary and text-link actions. Keep buttons for actions and links for navigation. Include keyboard focus, disabled, pending and reduced-motion states.

**Exit check** — Both forms remain functional with the current payment behavior. Admin and check-in styles are unchanged.

Suggested commit — `refactor: share public registration layout and attendee fields`

### Phase 5 — Explicit two-step checkout

**Priority: high. Effort: high.** Isolate this behavioral change from the visual refactor.

The current form waits 800 ms after valid input and starts preparing payment automatically. The proposed flow starts only when the attendee selects **Continue to Payment**. This changes when a reservation can begin and when the Stripe element mounts.

1. Collect attendee details and any required promotion acknowledgment.
2. Validate on Continue, focus the first invalid field and prevent repeated submission while initializing.
3. Initialize or recover one pending purchase. Display the reservation countdown when applicable.
4. Show ticket type, price, the Stripe Payment Element and **Buy Now**. Allow Edit details and cancellation.
5. Recheck sales before confirmation. Handle decline, expiration, sold out, closed sales and retry.
6. Preserve the processing overlay, payment return flow, polling and redirect to the existing ticket.

- [ ] Extract attendee and payment views while keeping entered values available across steps. Avoid nested forms and accidental duplicate Stripe mounts.
- [ ] Replace the automatic initialization effect with explicit form submission. Ensure editing does not silently restart a reservation or create a second payment.
- [ ] Keep initialization, edit, retry, expiry and cancellation transitions together. Extract `useTicketCheckout` only if it clarifies ownership. Keep status polling in `useTicketPurchase`.
- [ ] Keep card details inside Stripe’s element. Retain payment credentials, recovery logic and existing server-side checks.
- [ ] Update [checkout tests](../tests/browser/ticket.spec.ts) in the same milestone. Verify zero initialization before Continue, one initialization on valid submission, one payment element, and recovery after editing or retrying.

**Exit check** — Complete a sandbox purchase, recover a pending purchase, test decline, edit, expiry, cancellation and duplicate submission. Verify one successful order produces one valid admission ticket.

Suggested commit — `feat: introduce two-step ticket checkout and payment styling`

### Phase 6 — Remaining states

**Priority: high before release. Effort: medium.**

- [ ] Free RSVP, validation errors, success and duplicate RSVP.
- [ ] Ticket success, duplicate purchase with or without a saved credential, and standalone admission card.
- [ ] Sold out, not yet on sale, sales closed, no upcoming events, unknown event and discovery failure.
- [ ] Preparing payment, processing, delayed confirmation, payment failure, retry and expired reservation.
- [ ] Preserve useful error messages, support information, keyboard focus and a clear next action in each state.

**Exit check** — Every state has a usable layout, and no screen offers an unavailable action or exposes another attendee’s ticket.

Suggested commit — `feat: align public event and confirmation states with V2`

### Phase 7 — Regression testing and release

**Priority: release gate.** Run relevant checks after each milestone and the complete suite before merging.

- [ ] Run the repository checks below. Follow [CI](../.github/workflows/ci.yml) for the fixture environment used by the production build and Playwright.
- [ ] Extend [responsive tests](../tests/browser/layout-branding.spec.ts) for the hero, registration panel and checkout. Check 320, 375, 390, 640, 641, 720, 768, 1024, 1366, 1440, 1920 and 3440px. Check clipping, focus targets and overlap at breakpoint boundaries.
- [ ] Verify keyboard navigation, error announcements, heading order, visible focus, contrast, zoom and reduced motion.
- [ ] Run local database integration tests against disposable data. Confirm ticket capacity and concurrent fulfillment remain correct.
- [ ] Verify Stripe sandbox behavior separately from browser tests that use a payment test double. Check webhook delivery, email isolation, existing ticket links, QR scanning and check-in.
- [ ] Review a Vercel preview with testing credentials. Confirm real payments and customer emails cannot be triggered from Preview.
- [ ] Review the diff, confirm no secrets or test artifacts are included, and open a PR into `main` when authorized. Wait for CI before merging. Verify the public event, existing ticket URLs and payment return route after release.

```sh
npm run typecheck
npm run lint
npm test
npm audit --omit=dev --audit-level=high
# Use the CI fixture environment for both commands below.
npm run build
npm run test:e2e
```

**Exit check** — All required CI jobs pass, the responsive review is complete, and existing tickets remain usable. Record any unresolved limitations before requesting deployment.

Suggested commit — `test: cover V2 registration, checkout and responsive layouts`

## Development and rollback notes

- Work in the V2 directory on `feature/redesign-v2`. Run V1 separately from the `archive/v1` worktree on port 3001 for comparison. Keep V2 on port 3000.
- Both local versions share development data. Changes to local events can appear in both versions. Use fictional data and isolate outgoing email before testing purchases.
- Keep production secrets out of previews and fixture builds. Check the active environment before running database or payment tests. A local production build may load `.env.production`.
- Keep each milestone independently reviewable. If a visual change breaks checkout, revert that change without altering issued tickets, payment records or database history. Review any future schema changes separately for V1 compatibility.

## Related project guides

[Architecture](architecture.md) · [Design system](design-system.md) · [Artwork](artwork.md) · [Database](database.md) · [RSVP](rsvp-submission.md) · [Ticketing](ticketing.md) · [Ticket email](ticket-email.md) · [Check-in](check-in.md) · [Admin](admin.md) · [Deployment](deployment.md)
