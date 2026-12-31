import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { getEventState } from "@/lib/events/get-event-state";
import type { RsvpEvent } from "@/lib/rsvp/rsvp-event";

const first: RsvpEvent = {
  slug: "first",
  name: "First event",
  event_date: "2027-01-04",
  starts_at: "2027-01-04T20:00:00-05:00",
  ends_at: "2027-01-05T00:00:00-05:00",
  timezone: "America/New_York",
  venue_name: "Guantanamera",
  venue_address: "939 8th Ave",
  open: true,
  sales_closed: false,
  disclaimer_version: null,
  admission_mode: "rsvp",
};
const second: RsvpEvent = { ...first, slug: "second", admission_mode: "ticketed" };

test("only an omitted selection defaults to the first event", () => {
  const events = [first, second];
  assert.deepEqual(getEventState(events), { kind: "rsvp", event: first });
  assert.deepEqual(getEventState(events, "second"), { kind: "ticketed", event: second });
  for (const requested of ["missing", "", ["first", "second"]]) {
    assert.deepEqual(getEventState(events, requested), { kind: "unavailable", event: undefined });
  }
});

test("an empty list distinguishes a direct visit from an unavailable event link", () => {
  assert.equal(getEventState([]).kind, "empty");
  assert.equal(getEventState([], "missing").kind, "unavailable");
});

test("ticket sales states take precedence over showing the purchase form", () => {
  assert.equal(getEventState([{ ...second, sold_out: true }]).kind, "sold_out");
  assert.equal(getEventState([{ ...second, sales_not_started: true }]).kind, "not_started");
  assert.equal(getEventState([{ ...second, sales_closed: true }]).kind, "closed");
});

test("closed sales take priority over sold out for the selected ticketed event", () => {
  const closed = { ...second, open: false, sold_out: true, sales_closed: true };
  assert.deepEqual(getEventState([first, closed], closed.slug), { kind: "closed", event: closed });
});

test("both registration experiences use the event slug as their React key", () => {
  const source = readFileSync(new URL("../src/components/event/EventExperience.tsx", import.meta.url), "utf8");
  assert.match(source, /<TicketExperience\b[^>]*\bkey=\{event\.slug}/);
  assert.match(source, /<RsvpExperience\b[^>]*\bkey=\{event\.slug}/);
});
