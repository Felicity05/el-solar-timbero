import "server-only";
import { z } from "zod";
import { callRsvpRpc } from "./rsvp-rpc";
import { reportRsvpFailure } from "./rsvp-diagnostics";
import { RSVP_OPEN } from "./rsvp-config";

const eventSchema = z.object({
  slug: z.string(),
  name: z.string(),
  event_date: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  timezone: z.string(),
  venue_name: z.string(),
  venue_address: z.string(),
  open: z.boolean(),
  sales_closed: z.boolean().default(false),
  sold_out: z.boolean().optional(),
  sales_not_started: z.boolean().optional(),
  needs_reservation_cleanup: z.boolean().optional(),
  disclaimer_version: z.string().nullable(),
  admission_mode: z.enum(["rsvp", "ticketed"]).default("rsvp"),
  door_price_cents: z.number().int().positive().nullish(),
  price_cents: z.number().int().positive().nullable().optional(),
  currency: z.string().nullable().optional(),
  ticket_type_name: z.string().nullable().optional(),
});
export type RsvpEvent = z.infer<typeof eventSchema>;

export async function getAvailableRsvpEvents(): Promise<RsvpEvent[]> {
  let data = await callRsvpRpc("event.discovery", "get_available_rsvp_events");
  let parsed = z.array(eventSchema).safeParse(data);
  if (!parsed.success)
    throw reportRsvpFailure({
      operation: "event.discovery",
      rpc: "get_available_rsvp_events",
      stage: "response_validation",
      code: "INVALID_RESPONSE",
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        code: issue.code,
      })),
    });
  if (parsed.data.some((event) => event.needs_reservation_cleanup)) {
    const { cleanupExpiredReservations } = await import("../tickets/reservations");
    await Promise.all(parsed.data.filter((event) => event.needs_reservation_cleanup).map((event) => cleanupExpiredReservations(event.slug)));
    data = await callRsvpRpc("event.discovery", "get_available_rsvp_events");
    parsed = z.array(eventSchema).safeParse(data);
    if (!parsed.success) throw reportRsvpFailure({ operation: "event.discovery", rpc: "get_available_rsvp_events", stage: "response_validation", code: "INVALID_RESPONSE" });
  }
  return parsed.data.filter((event) => {
    if (event.admission_mode === "ticketed") {
      // Ticket availability comes from the RPC, independently of RSVP settings.
      // A disclosure version identifies the event's acknowledgment; it is not
      // an event-discovery allowlist tied to the first paid event's date.
      return (event.open || event.sales_closed || event.sold_out || event.sales_not_started) && event.price_cents && event.currency === "usd" && event.ticket_type_name;
    }
    return event.open && RSVP_OPEN;
  });
}

// The event rendered with the form stays bound to that form. Never re-select
// another event at submit time, even if the upcoming event order changes.
export async function getRsvpEventForSubmission(slug: string): Promise<RsvpEvent | null> {
  if (!RSVP_OPEN || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const data = await callRsvpRpc("event.lookup", "get_rsvp_event", {
    p_event_slug: slug,
  });
  if (data === null) return null;
  const parsed = eventSchema.safeParse(data);
  if (!parsed.success)
    throw reportRsvpFailure({
      operation: "event.lookup",
      rpc: "get_rsvp_event",
      stage: "response_validation",
      code: "INVALID_RESPONSE",
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        code: issue.code,
      })),
    });
  return parsed.data.slug === slug && parsed.data.admission_mode === "rsvp" && parsed.data.open ? parsed.data : null;
}
