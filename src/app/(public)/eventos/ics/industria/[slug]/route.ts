import { filterEvents, statusOf, todayInSpain } from "@/lib/events/events";
import { buildEventsIcs } from "@/lib/events/ics";
import { loadEvents } from "@/lib/events/load";
import { INDUSTRIES } from "../../../../../../../content/catalog";

/**
 * Per-industry RFC 5545 calendar feed of upcoming dated events.
 * Accepts "todas" or a valid industry slug from content/catalog.ts.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const industry = slug === "todas" ? null : INDUSTRIES.find((item) => item.slug === slug);

  if (slug !== "todas" && !industry) {
    return new Response("No encontrado", { status: 404 });
  }

  const { events } = loadEvents();
  const today = todayInSpain();
  const byIndustry = industry
    ? filterEvents(events, { industria: industry.slug, ciudad: null, formato: null })
    : events;
  const upcoming = byIndustry.filter((event) => statusOf(event, today) === "upcoming");

  const calendarName = industry ? `Path: Eventos de ${industry.title}` : "Path: Todos los eventos";
  const body = buildEventsIcs(upcoming, calendarName);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="path-eventos-${slug}.ics"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
