import { buildEventIcs } from "@/lib/events/ics";
import { loadEvents } from "@/lib/events/load";

/** One `.ics` per event that has dates. Without dates there is nothing to add, so 404. */
export function generateStaticParams() {
  return loadEvents()
    .events.filter((e) => e.starts !== null)
    .map((e) => ({ id: e.id }));
}

export async function GET(_req: Request, ctx: RouteContext<"/eventos/ics/[id]">) {
  const { id } = await ctx.params;
  const event = loadEvents().events.find((e) => e.id === id);
  const ics = event ? buildEventIcs(event) : null;
  if (!event || !ics) {
    return new Response("No hay fechas publicadas para este evento.", { status: 404 });
  }
  return new Response(ics, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${event.id}.ics"`,
    },
  });
}
