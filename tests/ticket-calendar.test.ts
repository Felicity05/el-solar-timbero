import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarFile, googleCalendarUrl } from "../src/lib/tickets/calendar";
import { receipt } from "../src/lib/tickets/receipt";
import type { TicketDisplay } from "../src/lib/tickets/types";

const ticket: TicketDisplay = {
  ticket_url: `https://example.test/tickets/${"a".repeat(64)}`,
  ticket_code: "EST-TEST-123",
  event_name: "Baile; música, NYC\nInvitados",
  event_date: "2027-03-13",
  starts_at: "2027-03-13T23:00:00-05:00",
  ends_at: "2027-03-14T03:00:00-04:00",
  timezone: "America/New_York",
  venue_name: "Guantanamera",
  venue_address: "939 8th Ave, New York, NY",
  ticket_type: "General Admission",
  amount_cents: 1050,
  currency: "usd",
};
test("calendar exports span midnight and the spring DST transition without exposing attendee credentials", () => {
  const file = calendarFile(ticket),
    google = googleCalendarUrl(ticket);
  const params = new URL(google).searchParams;
  assert.equal(params.get("dates"), "20270314T040000Z/20270314T070000Z");
  assert.equal(params.get("ctz"), ticket.timezone);
  assert.equal(params.get("text"), ticket.event_name);
  assert.equal(params.get("location"), `${ticket.venue_name}, ${ticket.venue_address}`);
  assert.ok(file.includes("DTSTART:20270314T040000Z\r\nDTEND:20270314T070000Z"));
  assert.ok(file.includes("SUMMARY:Baile\\; música\\, NYC\\nInvitados"));
  assert.ok(file.endsWith("END:VCALENDAR\r\n"));
  assert.ok(file.split("\r\n").every((line) => Buffer.byteLength(line) <= 75));
  for (const value of [file, decodeURIComponent(google)]) {
    assert.ok(!value.includes(ticket.ticket_code));
    assert.ok(!value.includes(ticket.ticket_url));
  }
  const uid = (s: string) => s.replace(/\r\n /g, "").match(/^UID:.+$/m)?.[0];
  assert.ok(uid(file));
  assert.equal(uid(file), uid(calendarFile({ ...ticket, ticket_url: "another", ticket_code: "other" })));
});
test("receipts preserve the original fractional amount, complimentary status and midnight label", () => {
  assert.equal(receipt(ticket).price, "$10.50");
  const free = receipt({ ...ticket, amount_cents: 0, ends_at: "2027-03-14T00:00:00-05:00" });
  assert.equal(free.price, "Complimentary");
  assert.equal(free.hours, "11PM – Midnight");
});
