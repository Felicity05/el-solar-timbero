import Link from "next/link";

export default function EventClosed({ selectedEventUnavailable = false }: { selectedEventUnavailable?: boolean }) {
  return (
    <section className="w-full px-6 py-20 text-center mobile:py-8" aria-labelledby="rsvp-title">
      <h1 id="rsvp-title" className="font-serif text-dark-primary text-5xl mobile:text-4xl">
        {selectedEventUnavailable ? "This event is no longer available" : "No events are currently open."}
      </h1>
      <p className="mt-5 text-lg">Check back soon for upcoming El Solar Timbero events.</p>
      {selectedEventUnavailable && (
        <Link href="/" className="mt-5 inline-block text-dark-primary font-bold underline underline-offset-4">
          View available events
        </Link>
      )}
    </section>
  );
}
