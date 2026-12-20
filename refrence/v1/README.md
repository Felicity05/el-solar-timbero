# V1 public page screenshots

Captured from `archive/v1` at `90a15d0` for [Phase 1 of the V2 plan](../../docs/redesign-v2-plan.md#phase-1--shared-layout-and-event-selection). V2 already has different header, footer and button styling. Use these images to compare page structure and states while keeping those deliberate V2 changes.

Each link opens a full-page PNG. Desktop uses a 1440 × 1100 viewport. Mobile uses Chromium with Playwright’s iPhone 13 profile, 390 CSS pixels wide at 3× resolution. Heights vary by content. The browser tests use local fixtures, including fictional events and test-only QR codes.

| Page state | Desktop | Mobile |
| --- | --- | --- |
| Open RSVP | [Desktop](desktop/rsvp-form.png) | [Mobile](mobile/rsvp-form.png) |
| Open ticket sales | [Desktop](desktop/ticket-form.png) | [Mobile](mobile/ticket-form.png) |
| No open events | [Desktop](desktop/event-closed.png) | [Mobile](mobile/event-closed.png) |
| Ticket sales closed | [Desktop](desktop/ticket-sales-closed.png) | [Mobile](mobile/ticket-sales-closed.png) |
| RSVP confirmation | [Desktop](desktop/rsvp-success.png) | [Mobile](mobile/rsvp-success.png) |
| Full ticket confirmation | [Desktop](desktop/ticket-success.png) | [Mobile](mobile/ticket-success.png) |
| Standalone ticket with QR code | [Desktop](desktop/ticket-individual-page.png) | [Mobile](mobile/ticket-individual-page.png) |

## Baseline checks

- V1 `90a15d0` passed all 93 unit and database tests and all 10 selected Playwright capture tests. The production build succeeded.
- V2 before refactoring, `dafa2ce`, passed its production build and 93/93 unit and database tests. Playwright passed 82/86 tests. All four failures were in [layout-branding.spec.ts](../../tests/browser/layout-branding.spec.ts) for RSVP and ticketed pages on mobile and desktop. The test expects a “Follow … on Instagram” link in the header. V2 removed that header link and retains Instagram in the footer. The failed assertion runs before the width checks, so those checks have yet to run on this version.
