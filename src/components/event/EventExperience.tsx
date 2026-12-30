import { formatEventPrice } from "@/lib/events/format-event";
import { ticketReturnUrl } from "@/lib/tickets/config";
import TicketResult from "@/components/tickets/TicketResult";
import { initializeTicket, checkTicketSales, cancelTicketCheckout } from "@/app/ticket-actions";
import TicketPurchaseForm from "@/components/tickets/TicketPurchaseForm";
import GiftCardBanner from "./GiftCardBanner";
import GiftCardPanel from "./GiftCardPanel";
import HeroCta from "@/components/event/HeroCta";
import BrandPanel from "@/components/event/BrandPanel";
import EventHero from "@/components/event/EventHero";
import RsvpExperience from "@/components/rsvp/RsvpExperience";
import RsvpResult from "@/components/rsvp/RsvpResult";
import { submitRsvp } from "@/app/actions";
import EventClosed from "@/components/rsvp/EventClosed";
import type { EventState } from "@/lib/events/get-event-state";

export default function EventExperience({ state }: { state: EventState }) {
  const { kind, event } = state;
  const promotion = event !== undefined && event.disclaimer_version !== null;
  const ticketed = kind === "ticketed";
  const banner = promotion && <GiftCardBanner ticketed={ticketed} />;
  const aside = promotion ? <GiftCardPanel ticketed={ticketed} /> : <BrandPanel />;
  switch (kind) {
    case "empty":
    case "unavailable":
      return <EventClosed selectedEventUnavailable={kind === "unavailable"} />;
    case "sold_out":
    case "not_started":
    case "closed":
      return <TicketResult kind={kind} event={event} />;
    case "ticketed":
      return (
        <TicketPurchaseForm
          key={event.slug}
          slug={event.slug}
          event={event}
          initializeAction={initializeTicket.bind(null, event.slug)}
          cancelAction={cancelTicketCheckout.bind(null, event.slug)}
          checkSalesAction={checkTicketSales.bind(null, event.slug)}
          priceCents={event.price_cents!}
          currency={event.currency!}
          ticketType={event.ticket_type_name!}
          returnUrl={ticketReturnUrl()}
          hero={
            <>
              <EventHero
                event={event}
                cta={
                  <HeroCta price={formatEventPrice(event.price_cents!, event.currency!)} doorPrice={event.door_price_cents ? formatEventPrice(event.door_price_cents, event.currency!) : undefined} />
                }
              />
              {banner}
            </>
          }
          aside={aside}
        />
      );
    case "rsvp":
      return (
        <RsvpExperience
          key={event.slug}
          submitAction={submitRsvp.bind(null, event.slug)}
          disclaimerVersion={event.disclaimer_version}
          hero={
            <>
              <EventHero event={event} cta={<HeroCta />} />
              {banner}
            </>
          }
          aside={aside}
          success={<RsvpResult kind="success" event={event} />}
          duplicate={<RsvpResult kind="duplicate" event={event} />}
        />
      );
  }
}
