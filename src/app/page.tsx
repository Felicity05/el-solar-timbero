import SiteLayout from "@/components/layout/SiteLayout";
import { getAvailableRsvpEvents } from "@/lib/rsvp/rsvp-event";
import { diagnosticReference, reportRsvpFailure, RsvpDiagnosticError } from "@/lib/rsvp/rsvp-diagnostics";
import EventExperience from "@/components/event/EventExperience";
import { getEventState } from "@/lib/events/get-event-state";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ event?: string | string[] }> }) {
  const requested = (await searchParams).event;
  let events;
  try {
    events = await getAvailableRsvpEvents();
  } catch (error) {
    const failure =
      error instanceof RsvpDiagnosticError
        ? error
        : reportRsvpFailure({
            operation: "event.discovery",
            stage: "unexpected_result",
            code: "UNKNOWN",
          });
    return (
      <main className="paper-surface m-auto mx-auto max-w-5xl p-10">
        <h1 className="font-heading text-4xl">Events temporarily unavailable</h1>
        <p className="mt-4">We couldn’t load upcoming events. Please try again shortly.</p>
        <p className="mt-3 text-sm">{diagnosticReference(failure).trim()}</p>
      </main>
    );
  }

  const state = getEventState(events, requested);
  return (
    <SiteLayout page="home" eventAction={state.kind === "ticketed" || state.kind === "rsvp" ? state.kind : undefined} centerContent={!state.event}>
      <EventExperience state={state} />
    </SiteLayout>
  );
}
