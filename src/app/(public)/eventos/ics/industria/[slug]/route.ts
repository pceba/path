import {
  eventsIcsCalendarName,
  eventsIcsFilename,
  filterEvents,
  parseEventFilters,
  statusOf,
  todayInSpain,
} from "@/lib/events/events";
import { buildEventsIcs } from "@/lib/events/ics";
import { loadEvents } from "@/lib/events/load";
import { INDUSTRIES } from "../../../../../../../content/catalog";

/**
 * Per-industry RFC 5545 calendar feed of upcoming dated events, optionally narrowed by
 * `?ciudad=` and `?formato=` query parameters to match `/eventos`.
 * Accepts "todas" or a valid industry slug from content/catalog.ts.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const industry = slug === "todas" ? null : INDUSTRIES.find((item) => item.slug === slug);

  if (slug !== "todas" && !industry) {
    return new Response("No encontrado", { status: 404 });
  }

  const { events } = loadEvents();
  const { searchParams } = new URL(request.url);
  const filters = parseEventFilters(
    {
      industria: industry?.slug,
      ciudad: searchParams.get("ciudad") ?? undefined,
      formato: searchParams.get("formato") ?? undefined,
    },
    events,
  );
  const today = todayInSpain();
  const matching = filterEvents(events, filters);
  const upcoming = matching.filter((event) => statusOf(event, today) === "upcoming");

  const calendarName = eventsIcsCalendarName(filters, industry?.title ?? null);
  const filename = eventsIcsFilename(filters);
  const body = buildEventsIcs(upcoming, calendarName);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
