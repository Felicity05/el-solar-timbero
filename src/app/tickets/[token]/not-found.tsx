import Link from "next/link";
export default function TicketNotFound() {
  return (
    <main className="paper-surface text-navy flex min-h-dvh flex-col items-center justify-center px-6 py-12 text-center">
      <h1 className="text-dark-primary font-serif text-4xl">Ticket not found</h1>
      <p className="mt-4">This ticket link is invalid or the ticket is no longer valid.</p>
      <p className="mt-3">Check your saved ticket or contact @el_solar_timbero for help.</p>
      <Link href="/" className="mt-6 underline">
        Back to home
      </Link>
    </main>
  );
}
