import assert from "node:assert/strict";
import { test } from "node:test";
import { getEventState } from "../src/lib/events/get-event-state";
import type { RsvpEvent } from "../src/lib/rsvp/rsvp-event";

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
