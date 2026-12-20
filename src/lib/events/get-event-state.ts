import type { RsvpEvent } from "@/lib/rsvp/rsvp-event";

export type EventState = { kind: "empty" | "unavailable"; event: RsvpEvent | undefined } | { kind: "sold_out" | "not_started" | "closed" | "ticketed" | "rsvp"; event: RsvpEvent };

export function getEventState(events: readonly RsvpEvent[], requested?: string | string[]): EventState {
  const event = requested === undefined ? events[0] : events.find((item) => item.slug === requested);

  if (event?.admission_mode === "ticketed") {
    if (event.sold_out && !event.sales_closed) return { kind: "sold_out", event };
    if (event.sales_not_started) return { kind: "not_started", event };
    if (event.sales_closed) return { kind: "closed", event };
  }

  if (event?.open) return { kind: event.admission_mode, event };
  return { kind: requested === undefined ? "empty" : "unavailable", event };
}
