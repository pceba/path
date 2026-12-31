"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import type { IndustryOption } from "@/lib/cv-review/industries";

/**
 * Reads `?industria=<slug>` inside a `<Suspense fallback={null}>` boundary so
 * `/preparacion/cv/revisar` stays statically prerendered without remounting `CvReview` on
 * hydration. Unknown slugs are ignored so `CvReview` keeps its default state.
 */
export function CvIndustryParamSync({
  industries,
  onResolve,
}: {
  industries: IndustryOption[];
  onResolve: (slug: string) => void;
}) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("industria");
  const resolved = raw && industries.some((i) => i.slug === raw) ? raw : null;

  useEffect(() => {
    if (resolved) onResolve(resolved);
  }, [resolved, onResolve]);

  return null;
}
