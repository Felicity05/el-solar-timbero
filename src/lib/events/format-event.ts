// Calendar dates have no local offset. Event times are instants in the venue's timezone.
export function formatEventDate(date: string, fullDate = false) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    ...(fullDate ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

export function formatEventTimeRange(startsAt: string, endsAt: string, timeZone: string, compact = false) {
  const formatter = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone });
  const start = formatter.format(new Date(startsAt));
  const end = formatter.format(new Date(endsAt));
  if (!compact) return `${start} – ${end}`;

  const shortStart = start.replace(":00", "");
  const shortEnd = end.replace(":00", "");
  const samePeriod = start.slice(-2) === end.slice(-2);
  return `${samePeriod ? shortStart.replace(/\s[AP]M$/, "") : shortStart}–${shortEnd}`;
}

export function formatEventPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
