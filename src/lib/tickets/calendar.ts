import type { TicketDisplay } from "./types";

const utc = (value: string | Date) =>
  new Date(value)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
const escapeText = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
function fold(line: string) {
  const encoder = new TextEncoder();
  let length = 0,
    result = "";
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (length + size > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += char;
    length += size;
  }
  return result;
}

function eventDetails(ticket: TicketDisplay) {
  const start = utc(ticket.starts_at),
    end = utc(ticket.ends_at);
  const location = [ticket.venue_name, ticket.venue_address].filter(Boolean).join(", ");
  return { start, end, location };
}
export function googleCalendarUrl(ticket: TicketDisplay) {
  const { start, end, location } = eventDetails(ticket);
  const google = new URLSearchParams({ action: "TEMPLATE", text: ticket.event_name, dates: `${start}/${end}`, location, ctz: ticket.timezone });
  return `https://calendar.google.com/calendar/render?${google}`;
}
export function calendarFile(ticket: TicketDisplay) {
  const { start, end, location } = eventDetails(ticket);
  const uid = `${start}-${encodeURIComponent(`${ticket.venue_name}-${ticket.event_name}`)}@elsolartimbero.com`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//El Solar Timbero//Events//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${utc(new Date())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeText(ticket.event_name)}`,
    `LOCATION:${escapeText(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
