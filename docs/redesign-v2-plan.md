# El Solar Timbero V2 redesign and execution plan

**Status** — Proposed work on `feature/redesign-v2`. The V2 header, footer, logo links, Instagram link, fonts and shared button treatment are already in place. The checkboxes below track future implementation.

**Goal** — Turn the public event page into a responsive Cuban concert poster with automatic payment preparation. Keep existing tickets valid, preserve the RSVP experience and leave the organizer and door tools working as they do today.

**Start here** — Extract the shared public page wrapper and verify that the current pages look and behave the same. Then build the hero. Introduce the remaining components as each section needs them.

## Design reference and decisions

The supplied desktop mockup shows the page in this order.

1. The completed header contains the circular logo, star, slogan, venue branding and event action.
2. A parchment hero places the drummer and Cuban flag on the left, the dancer and Havana architecture on the right, and the event poster in the center. The poster includes the wordmark, “Presents”, a curved title on a burgundy banner, teal flourishes, a script tagline, date, venue, ticket action and optional door price.
3. A gift card strip includes a $15 card icon, benefit summary and “How to use it” link.
4. Paid checkout places the form on the left and a receipt on the right. On phones, show the compact receipt above the form and gift-card instructions below it.
5. The completed navy footer closes the page.

**Checkout behavior** — Prepare payment automatically once attendee details are valid and any required consent is checked. Keep Edit details and Buy Now.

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
| [TicketPurchaseForm](../src/components/tickets/TicketPurchaseForm.tsx) and [RsvpExperience](../src/components/rsvp/RsvpExperience.tsx) | Shared registration layout | Keep RSVP eligibility and paid benefits distinct. |
| [Button styles](../src/components/shared/button-styles.ts) | Header and hero actions share their outlined treatment | Use the primary, secondary and text actions in [Checkout.module.css](../src/components/tickets/Checkout.module.css) for registration. |
| [Form styles](../src/components/shared/form-styles.ts) | Admin and check-in keep their existing controls | Both public forms use [AttendeeFields](../src/components/event/AttendeeFields.tsx) and checkout styles. Each form owns its validation and consent. |
| [TicketPurchaseForm](../src/components/tickets/TicketPurchaseForm.tsx) | Automatic payment preparation | Preserve validation, reservation handling and recovery when editing details. |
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
│   │   ├── RegistrationLayout.tsx, AttendeeFields.tsx
│   │   └── EventResultLayout.tsx, EventResultCard.tsx
│   ├── tickets/
│   │   ├── TicketExperience.tsx, TicketPurchaseForm.tsx
│   │   ├── TicketSummary.tsx, Checkout.module.css
│   │   ├── TicketPayment.tsx, useTicketPurchase.ts
│   │   ├── PaymentProcessingOverlay.tsx, ReservationCountdown.tsx
│   │   └── TicketConfirmation.tsx, TicketResult.tsx, TicketCard.tsx
│   ├── rsvp/
│   │   └── RsvpExperience.tsx, RsvpForm.tsx, RsvpResult.tsx, EventClosed.tsx
│   └── shared/
│       ├── button-styles.ts, form-styles.ts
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

- [x] Add a new Supabase migration for `public.events.door_price_cents`, a nullable positive integer with no default. Leave existing events at `NULL`. Defer any historical backfill to a separate, optional script.
- [x] Update `admin_save_event()` to save or clear the price and preserve it when an older client omits the field. Copy it in `admin_duplicate_event()`, expose it in `get_available_rsvp_events()` and verify that `admin_event_detail()` returns it.
- [x] Add an optional door price beside the online price in `EventForm.tsx` for ticketed events. In `src/lib/admin/events.ts`, reuse `priceCents()` to validate dollar input and convert it to cents. Clear the price on blank input or a switch to RSVP.
- [x] Extend the discovery schema in `rsvp-event.ts`. Use `formatEventPrice()` in `EventExperience.tsx` and pass the formatted price to `HeroCta.tsx`. Show “`<doorPrice>` at the door via Venmo, Zelle or Cash” only for ticketed events with a configured price.
- [x] Update the closed state in `TicketResult.tsx` to use the message below when a door price is configured. Replace `<doorPrice>` with the formatted amount. With no price, show only “Online sales are now closed.” Avoid inviting guests to sold-out events, including when the sales window has closed.
- [x] Set a $15 door price for the local ticketed fixture in `supabase/seed.local.sql`. Test creating, editing, duplicating and clearing prices, including fractional dollars, invalid values and V1 compatibility.
- [x] Run database, unit and browser tests. Review the hero and sales-closed page on mobile and desktop for priced, unpriced, sold-out and RSVP events.

**Sales-closed message with a configured door price**

> Online sales are now closed. You can still come and pay at the door. `<doorPrice>` at the door via Venmo, Zelle or Cash. Thank you for your love and support to the Cuban dance community in NYC. Can't wait to see you tonight!

**Exit check** — The hero and closed page use the same event-specific door price. Online ticket prices, Stripe charges, gift card values, existing orders and QR codes remain unchanged.

Suggested commit — `feat: configure door pricing per event`

### Phase 4 — Registration layout and attendee fields

**Priority: high. Effort: medium.**

- [x] Use the responsive Malecón form and receipt layout for free RSVP and paid checkout.
- [x] Use `RegistrationLayout` for RSVP and paid tickets. Move page-level paid ticket states into `TicketExperience` and retire the unused `BrandPanel`.
- [x] Share full name, email, phone and referral fields where practical. Preserve input names, autocomplete, field errors, focus behavior, hidden anti-spam fields and accessible labels.
- [x] Keep validation and consent specific to each flow. Separate public control styles from internal forms.
- [x] Reuse the shared button treatment for primary, secondary and text-link actions. Keep buttons for actions and links for navigation. Include keyboard focus, disabled, pending and reduced-motion states.

**Exit check** — Both forms remain functional with the current payment behavior. Admin and check-in styles are unchanged.

Suggested commit — `refactor: refine registration layouts and share attendee fields`

### Phase 5 — Remaining states

**Priority: high before release. Effort: medium.**

- [x] Free RSVP, validation errors, success and duplicate RSVP.
- [x] Complete the confirmation, existing ticket, receipt, email, download and calendar work detailed below. Mobile wallet passes are planned for Phase 7.
- [x] Sold out, not yet on sale, sales closed, no upcoming events, unknown event and discovery failure.
- [x] Preparing payment, processing, delayed confirmation, payment failure, retry and expired reservation.
- [x] Preserve useful error messages, support information, keyboard focus and a clear next action in each state.

**Exit check** — Every state has a usable layout, and no screen offers an unavailable action or exposes another attendee’s ticket.

Suggested commit — `feat: align public event and confirmation states with V2`

#### Ticket confirmation, receipt and calendar

Use the supplied “New purchase / Already purchased” Malecón night mockup for both states at every width. Budget 20–32 engineering hours for this ticket work, including tests. Estimates assume one developer, the existing ticket infrastructure and usable artwork. Allow another 3–6 hours if the night scene needs to be prepared separately.

- [x] **Confirmation and recovery (6–9 hours).** Update [TicketResult](../src/components/tickets/TicketResult.tsx) and the [ticket page](../src/app/tickets/[token]/page.tsx). Use a navy night waterfront with palms, a red classic car, gold accents and “¡Nos vemos en El Solar!” in script. On desktop, position status, message and actions to the left and the receipt to the right. On mobile stack the status, receipt, full-width Save Ticket, calendar and home links, then the artwork. Keep the shared site header and footer. Put Back to home in the ticket header on desktop.
- [x] Use “Ticket confirmed” for new purchases and “Existing ticket” for recovered purchases. Keep [TicketConfirmation](../src/components/tickets/TicketConfirmation.tsx) recovery and the duplicate redirect. A duplicate without a valid credential gets email, saved-link and support guidance only. Never issue another ticket or expose a code or save action based on the duplicate flag alone.
- [x] Verify promotion eligibility from the original order before showing the separate $15 Guantanamera SMS gift-card strip. The [ticket snapshot migration](../supabase/migrations/20261231163000_ticket_gift_card_snapshot.sql) returns a boolean flag. Older deployments hide the strip when the flag is absent. Expose only the minimum required information. Use neutral email guidance unless send status is known. Preserve complimentary tickets, historical prices and fractional amounts.
- [x] **Receipt and QR (5–8 hours).** Share one receipt data model and design across [TicketCard](../src/components/tickets/TicketCard.tsx), standalone view, email and download. Include cream paper, Havana artwork, logo, event name, local date and hours, venue/address, perforations, “Show at the door”, QR, readable ticket code, admit-one line, admission type, actual price and torn edge. Keep the standalone card free of site navigation.
- [x] Preserve the exact existing QR payload ending in `?view=card`, error correction M and at least four clear modules on every side. Use solid navy `#0c303b` on solid paper `#f3e3bd` with no artwork behind the QR. Keep existing ticket links and check-in validation unchanged.
- [x] **Email and Save Ticket (4–7 hours).** Render one high-resolution PNG on the server with local fonts and artwork. Embed the full receipt in [ticket email](../src/lib/tickets/email.ts) and serve the same design as a private download. Link the entire receipt, including the QR code, and the bold uppercase “OPEN YOUR TICKET” link to the same standalone receipt page. Show the downloadable PNG there. Keep the confirmation, admission instructions, refund policy and link in both HTML and plain text so the ticket stays accessible when images are blocked. Keep event details and the ticket code on the receipt only. Preserve email retries and duplicate-send protection. Avoid public caching, third-party renderers and tokens in filenames. Offer open/share on mobile where direct download is limited.
- [x] **Add to calendar (2–4 hours).** Offer an [iCalendar file](https://www.rfc-editor.org/rfc/rfc5545) for Apple Calendar and Outlook, plus a prefilled Google Calendar link. Use actual start and end instants, venue timezone, address, event title and stable public event UID. Test midnight and daylight saving boundaries. Exclude ticket tokens, codes and attendee information. No calendar account access or ongoing sync.
- [ ] Apply the ticket snapshot migration to hosted testing and confirm eligibility with a paid test order. Include it in the production migration review before release.
- [ ] **Verification (3–4 hours).** Exercise new, recovered, missing-credential, invalid and complimentary tickets, with and without promotions. Compare desktop and mobile screenshots. Verify email rendering, offline download and calendar import. Decode each QR to the original URL and test physical phone scans, printed copies and repeat check-in rejection with disposable tickets.

### Phase 6 — Regression testing and release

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

### Phase 7 — V2.1 Feature Improvements

#### Mobile wallet passes

Schedule this work after the V2 release. Budget 18–30 additional engineering hours, excluding enrollment and provider review time. Keep Save Ticket available throughout. Use native pass templates with matching branding and the same admission credential. Wallet passes are independent of Apple Pay and Google Pay.

- [ ] **[Apple Wallet](https://developer.apple.com/wallet/get-started/) (8–12 hours).** Confirm Apple Developer access, register the pass type and provision its signing certificate. Generate a signed event-ticket `.pkpass` on the server. Offer the official badge on supported devices and test saving and scanning on iPhone. Document certificate renewal.
- [ ] **[Google Wallet](https://developers.google.com/wallet/tickets/events/web) (8–14 hours).** Set up an issuer and service account, create an event ticket class and per-ticket object, sign the save link on the server, test in demo mode and obtain publishing access. Test saving and scanning on Android.
- [ ] **Shared verification (2–4 hours).** Keep signing credentials server-only, separate testing and production, validate ticket access before issuance, reuse stable pass IDs on repeat saves and hide unsupported actions. Verify offline display and server-side rejection of invalid or already-used tickets. Live pass updates and revocation notifications are outside this estimate.

## Development and rollback notes

- Work in the V2 directory on `feature/redesign-v2`. Run V1 separately from the `archive/v1` worktree on port 3001 for comparison. Keep V2 on port 3000.
- Both local versions share development data. Changes to local events can appear in both versions. Use fictional data and isolate outgoing email before testing purchases.
- Keep production secrets out of previews and fixture builds. Check the active environment before running database or payment tests. A local production build may load `.env.production`.
- Keep each milestone independently reviewable. If a visual change breaks checkout, revert that change without altering issued tickets, payment records or database history. Review any future schema changes separately for V1 compatibility.

## Related project guides

[Architecture](architecture.md) · [Design system](design-system.md) · [Artwork](artwork.md) · [Database](database.md) · [RSVP](rsvp-submission.md) · [Ticketing](ticketing.md) · [Ticket email](ticket-email.md) · [Check-in](check-in.md) · [Admin](admin.md) · [Deployment](deployment.md)
