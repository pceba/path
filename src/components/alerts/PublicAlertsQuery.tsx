"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { toUiIndustry } from "@/lib/alerts/industries";

export function buildAccountAlertsHref(params: {
  origen?: string | null;
  industria?: string | null;
}): string {
  const accountParams = new URLSearchParams();
  if (params.origen === "calendario") accountParams.set("origen", "calendario");
  const industrySlug = params.industria ? toUiIndustry(params.industria) : null;
  if (industrySlug) accountParams.set("industria", industrySlug);
  const qs = accountParams.toString();
  return qs ? `/cuenta/alertas?${qs}` : "/cuenta/alertas";
}

function CalendarNoticeInner() {
  const searchParams = useSearchParams();
  if (searchParams.get("origen") !== "calendario") return null;
  return (
    <Notice>
      Al configurar las alertas, preseleccionaremos las industrias de los programas que sigues en
      este navegador.
    </Notice>
  );
}

/** Shows the calendar preselection notice when `/alertas` is opened with `?origen=calendario`. */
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
