import { formatEventDate, formatEventPrice, formatEventTimeRange } from "../events/format-event";
import type { TicketDisplay } from "./types";

export function receipt(ticket: TicketDisplay) {
  return {
    url: `${ticket.ticket_url}?view=card`,
    date: formatEventDate(ticket.event_date, false, "long"),
    hours: formatEventTimeRange(ticket.starts_at, ticket.ends_at, ticket.timezone, "poster"),
    price: ticket.amount_cents === 0 ? "Complimentary" : formatEventPrice(ticket.amount_cents, ticket.currency),
  };
}
