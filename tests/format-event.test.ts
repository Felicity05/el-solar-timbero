import assert from "node:assert/strict";
import { test } from "node:test";
import { formatEventDate, formatEventPrice, formatEventTimeRange } from "@/lib/events/format-event";

test("calendar dates stay on the event day with or without the year", () => {
  assert.equal(formatEventDate("2027-01-04"), "Monday, Jan 4");
  assert.equal(formatEventDate("2027-01-04", true), "Monday, Jan 4, 2027");
});

test("full and compact times use the venue timezone and preserve the change to midnight", () => {
  const start = "2027-01-05T01:00:00Z";
  const end = "2027-01-05T05:00:00Z";
  assert.equal(formatEventTimeRange(start, end, "America/New_York"), "8:00 PM – 12:00 AM");
  assert.equal(formatEventTimeRange(start, end, "America/New_York", true), "8 PM–12 AM");
  assert.equal(formatEventTimeRange(start, "2027-01-05T04:30:00Z", "America/New_York", true), "8–11:30 PM");
});

test("ticket prices retain cents and omit decimals for whole dollars", () => {
  assert.equal(formatEventPrice(1000, "usd"), "$10");
  assert.equal(formatEventPrice(1050, "usd"), "$10.50");
  assert.equal(formatEventPrice(1099, "usd"), "$10.99");
});

test("poster times distinguish midnight from noon and preserve overnight minutes", () => {
  assert.equal(formatEventTimeRange("2027-01-05T01:00:00Z", "2027-01-05T05:00:00Z", "America/New_York", "poster"), "8PM – Midnight");
  assert.equal(formatEventTimeRange("2027-01-05T04:30:00Z", "2027-01-05T06:15:00Z", "America/New_York", "poster"), "11:30PM – 1:15AM");
  assert.equal(formatEventTimeRange("2027-01-05T17:00:00Z", "2027-01-05T20:00:00Z", "America/New_York", "poster"), "12PM – 3PM");
});
