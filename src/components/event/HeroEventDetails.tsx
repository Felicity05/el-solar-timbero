import { FaCalendarDays, FaClock, FaLocationDot } from "react-icons/fa6";
import { formatEventDate, formatEventTimeRange } from "@/lib/events/format-event";
import type { EventDetailsData } from "./EventDetails";

export default function HeroEventDetails({ event }: { event: EventDetailsData }) {
  return (
    <div className="text-foreground mobile:text-center mx-auto mt-(--space-before-event-details) grid w-fit max-w-full gap-y-1 text-left font-serif text-[clamp(15px,3.65cqw,30px)] leading-[1.12] [overflow-wrap:anywhere]">
      <div className="event-date mobile:block flex items-start gap-[0.3em]">
        <FaCalendarDays aria-hidden="true" className="text-dark-primary mobile:inline-block mobile:mr-[0.3em] mobile:align-[-0.1em] size-[1em] shrink-0" />
        <p className="mobile:contents">
          <time dateTime={event.event_date}>{formatEventDate(event.event_date, false, "long")}</time>{" "}
          <span className="mobile:mt-1 mobile:flex mobile:items-center mobile:justify-center mobile:gap-[0.3em] inline-block whitespace-nowrap uppercase">
            <FaClock aria-hidden="true" className="text-dark-primary mobile:block hidden size-[1em]" />
            <span aria-hidden="true" className="text-dark-primary mobile:hidden text-[0.75em]">
              ★
            </span>{" "}
            {formatEventTimeRange(event.starts_at, event.ends_at, event.timezone, "poster")}
          </span>
        </p>
      </div>
      <div className="event-location mobile:block flex items-start gap-[0.3em]">
        <FaLocationDot aria-hidden="true" className="text-dark-primary mobile:inline-block mobile:mr-[0.3em] mobile:align-[-0.1em] size-[1em] shrink-0" />
        <p className="mobile:contents text-balance">
          {event.venue_name}{" "}
          <span aria-hidden="true" className="mobile:hidden">
            –
          </span>{" "}
          <span className="mobile:block mobile:text-balance">{event.venue_address}</span>
        </p>
      </div>
      {event.admission_mode === "rsvp" && <p className="text-dark-primary text-center">Free RSVP</p>}
    </div>
  );
}
