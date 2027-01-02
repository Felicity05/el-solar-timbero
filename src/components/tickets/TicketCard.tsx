import { QRCodeSVG } from "qrcode.react";
import type { TicketDisplay } from "@/lib/tickets/types";
import { receipt } from "@/lib/tickets/receipt";

export default function TicketCard({ ticket }: { ticket: TicketDisplay }) {
  const { url, date, hours, price } = receipt(ticket);
  return (
    <article aria-label="Admission ticket" className="text-navy @container relative mx-auto w-full max-w-108.5 text-center wrap-anywhere">
      <div className="bg-paper relative pt-[4%] pb-[4%] [mask:radial-gradient(circle_at_bottom_left,transparent_2.6cqw,black_2.8cqw)_left/51%_100%_no-repeat,radial-gradient(circle_at_bottom_right,transparent_2.6cqw,black_2.8cqw)_right/51%_100%_no-repeat]">
        <div className="absolute inset-x-0 top-0 h-3/4 bg-[url('/artwork/homepage-havana-scene-v2.png')] mask-[linear-gradient(black,transparent)] bg-cover bg-bottom-right opacity-70" />
        <div className="relative px-[5%] leading-tight">
          <div role="img" aria-label="El Solar Timbero" className="mx-auto aspect-3/1 w-[54%] bg-[url('/artwork/timbero/el_solar_timbero_logo.png')] bg-contain bg-center bg-no-repeat" />
          <h2 className="mt-[1%] font-serif text-[8cqw] leading-none">{ticket.event_name}</h2>
          <p className="event-date font-heading text-primary my-[1.5%] text-[clamp(12px,3.85cqw,18px)] tracking-wider uppercase">
            <time dateTime={ticket.event_date}>{date}</time> · {hours}
          </p>
          <p className="text-[max(15px,4.5cqw)] font-bold">{ticket.venue_name}</p>
          <p className="text-[max(13px,3.8cqw)]">{ticket.venue_address}</p>
        </div>
      </div>
      <div className="bg-paper font-heading text-primary px-[5%] pb-[4%] text-[max(12px,3.8cqw)] tracking-widest uppercase [mask:radial-gradient(circle_at_top_left,transparent_2.6cqw,black_2.8cqw)_left/51%_100%_no-repeat,radial-gradient(circle_at_top_right,transparent_2.6cqw,black_2.8cqw)_right/51%_100%_no-repeat]">
        <p className="border-accent-gold/60 border-t-2 border-dashed pt-[5%] pb-[1%]">Show at the door</p>
        <a href={url} aria-label="Open your ticket" className="mx-auto block w-[65%]">
          <QRCodeSVG
            value={url}
            size={280}
            level="M"
            marginSize={4}
            bgColor="#f3e3bd"
            fgColor="#0c303b"
            role="img"
            aria-label="Ticket QR code"
            title="Your admission ticket QR code"
            style={{ width: "100%", height: "auto" }}
          />
        </a>
        <p className="text-navy py-[2%]">{ticket.ticket_code}</p>
        <p className="border-accent-gold/70 border-t border-dashed pt-[3%] text-[max(11px,3.6cqw)] tracking-wider">
          Admit one　•　{ticket.ticket_type}　•　<span className="event-location">{price}</span>
        </p>
      </div>
      {/* Overlap the masked paper edge to prevent a hairline at fractional pixel heights. */}
      <div aria-hidden="true" className="-mt-px h-[calc(2.3cqw+1px)] bg-[conic-gradient(from_-45deg_at_bottom,var(--color-paper)_90deg,transparent_0)] bg-size-[4.6cqw_100%]" />
    </article>
  );
}
