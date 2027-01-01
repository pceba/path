"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import {
  formatAlertCriteria,
  hasOfferCriteria,
  parseAlertSearchParams,
  toAlertSearchParams,
} from "@/lib/alerts/search-params";

export function buildAccountAlertsHref(params: {
  origen?: string | null;
  industria?: string | null;
  ciudad?: string | null;
  remoto?: string | null;
  puesto?: string | null;
}): string {
  const query = parseAlertSearchParams({
    origen: params.origen ?? undefined,
    industria: params.industria ?? undefined,
    ciudad: params.ciudad ?? undefined,
    remoto: params.remoto ?? undefined,
    puesto: params.puesto ?? undefined,
  });
  const qs = toAlertSearchParams(query).toString();
  return qs ? `/cuenta/alertas?${qs}` : "/cuenta/alertas";
}

function CalendarNoticeInner() {
  const searchParams = useSearchParams();
  const query = parseAlertSearchParams({
    origen: searchParams.get("origen") ?? undefined,
    industria: searchParams.get("industria") ?? undefined,
    ciudad: searchParams.get("ciudad") ?? undefined,
    remoto: searchParams.get("remoto") ?? undefined,
    puesto: searchParams.get("puesto") ?? undefined,
  });
  if (query.origin === "calendario") {
    return (
      <Notice>
        Al configurar las alertas, preseleccionaremos las industrias de los programas que sigues en
        este navegador.
      </Notice>
    );
  }
  if (query.origin === "ofertas" && hasOfferCriteria(query)) {
    return (
      <Notice>
        Al configurar las alertas, preseleccionaremos tu búsqueda de ofertas:{" "}
        {formatAlertCriteria(query).join(", ")}.
      </Notice>
    );
  }
  return null;
}

/** Shows the calendar or offers preselection notice when `/alertas` is opened with context params. */
export function AlertasCalendarNotice() {
  return (
    <Suspense fallback={null}>
      <CalendarNoticeInner />
    </Suspense>
  );
}

function CtaButtonInner() {
  const searchParams = useSearchParams();
  const href = buildAccountAlertsHref({
    origen: searchParams.get("origen"),
    industria: searchParams.get("industria"),
    ciudad: searchParams.get("ciudad"),
    remoto: searchParams.get("remoto"),
    puesto: searchParams.get("puesto"),
  });
  return (
    <ButtonLink href={href} variant="primary">
      Activar alertas
    </ButtonLink>
  );
}

/**
 * Primary CTA for `/alertas`. Falls back to `/cuenta/alertas` in static HTML so the page stays
 * statically prerendered and usable before hydration or without JavaScript.
 */
export function AlertasCtaButton() {
  return (
    <Suspense
      fallback={
        <ButtonLink href="/cuenta/alertas" variant="primary">
          Activar alertas
        </ButtonLink>
      }
    >
      <CtaButtonInner />
    </Suspense>
  );
}
