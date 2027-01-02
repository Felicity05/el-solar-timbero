import Link from "next/link";
import { notFound } from "next/navigation";
import TicketResult from "@/components/tickets/TicketResult";
import SiteLayout from "@/components/layout/SiteLayout";
import { readTicket, ticketFailure } from "@/lib/tickets/server";
import Image from "next/image";
import { receipt } from "@/lib/tickets/receipt";
import { renderReceipt } from "@/lib/tickets/render-receipt";
import { type Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Your ticket — El Solar Timbero",
  description: "Your individual El Solar Timbero admission ticket.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function TicketPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ view: string | string[]; status?: string | string[] }> }) {
  const { token } = await params;
  const { view, status } = await searchParams;
  const cardOnly = view === "card";
  const duplicate = status === "duplicate";

  let ticket;
  try {
    ticket = await readTicket(token);
  } catch (error) {
    ticketFailure("ticket.read", error);
    return (
      <main className="paper-surface text-navy flex min-h-dvh flex-col items-center justify-center px-6 py-12 text-center">
        <h1 className="text-dark-primary font-serif text-4xl">Your ticket is temporarily unavailable.</h1>
        <p className="mt-4">Please refresh or contact @el_solar_timbero for help.</p>
        <Link href="/" className="mt-6 underline">
          Back to home
        </Link>
      </main>
    );
  }
  if (!ticket) notFound();

  if (cardOnly) {
    const { date, hours, price } = receipt(ticket);
    const png = await renderReceipt(ticket);
    return (
      <main className="bg-navy flex min-h-dvh items-center justify-center px-4 py-6">
        <article className="w-full max-w-[434px]">
          <div className="sr-only">
            <h1>{ticket.event_name}</h1>
            <p className="event-date">
              <time dateTime={ticket.event_date}>{date}</time> · {hours}
            </p>
            <p>
              {ticket.venue_name} · {ticket.venue_address}
            </p>
            <p>Show at the door</p>
            <p>{ticket.ticket_code}</p>
            <p>
              Admit one · {ticket.ticket_type} · {price}
            </p>
          </div>
          <Image unoptimized loading="eager" src={`data:image/png;base64,${png.toString("base64")}`} alt="Ticket QR code" width={868} height={1280} className="h-auto w-full" />
        </article>
      </main>
    );
  }

  return (
    <SiteLayout page="ticket">
      <TicketResult kind={duplicate ? "duplicate" : "success"} ticket={ticket} />
    </SiteLayout>
  );
}
