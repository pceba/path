"use client";

import { Button } from "@/components/ui/Button";
import { useDynamicModule } from "@/components/ui/useDynamicModule";
import type { IndustrySlug } from "../../../content/catalog-meta";

const loadCompareView = () => import("./CompareView").then((m) => m.CompareView);

/**
 * Deferred wrapper for `CompareView` on `/industrias` so the comparison table and data stay out
 * of First Load JS and load asynchronously once the page hydrates.
 */
export function LazyCompareView({ initial }: { initial?: IndustrySlug[] }) {
  const { value: CompareView, status, retry } = useDynamicModule(loadCompareView);

  if (CompareView) {
    return <CompareView initial={initial} />;
  }

  if (status === "error") {
    return (
      <div role="alert">
        <p>No se pudo cargar el comparador.</p>
        <Button variant="secondary" onClick={retry}>
          Reintentar
        </Button>
      </div>
    );
  }

  return <p role="status">Cargando comparador…</p>;
}
