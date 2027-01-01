"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { parseCvReviewParams, type CvReviewUrlParams } from "@/lib/cv-review/application-link";
import type { IndustryOption } from "@/lib/cv-review/industries";

/**
 * Reads `?candidatura=`, `?empresa=`, `?puesto=`, and `?industria=` inside a
 * `<Suspense fallback={null}>` boundary so `/preparacion/cv/revisar` stays statically prerendered
 * without remounting `CvReview` on hydration. Unknown or invalid values are ignored.
 */
export function CvIndustryParamSync({
  industries,
  onResolve,
}: {
  industries: IndustryOption[];
  onResolve: (params: CvReviewUrlParams) => void;
}) {
  const searchParams = useSearchParams();
  const allowedSlugs = useMemo(() => new Set(industries.map((i) => i.slug)), [industries]);
  const parsed = useMemo(
    () => parseCvReviewParams(searchParams, allowedSlugs),
    [searchParams, allowedSlugs],
  );
  const { applicationId, firmLabel, roleLabel, industrySlug } = parsed;

  useEffect(() => {
    if (applicationId || firmLabel || roleLabel || industrySlug) {
      onResolve({ applicationId, firmLabel, roleLabel, industrySlug });
    }
  }, [applicationId, firmLabel, roleLabel, industrySlug, onResolve]);

  return null;
}
