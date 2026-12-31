"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useDynamicModule } from "@/components/ui/useDynamicModule";
import { INDUSTRY_META, type IndustrySlug } from "../../../content/catalog-meta";

const loadCompareView = () => import("./CompareView").then((m) => m.CompareView);

/** "Comparar" on an industry card: opens the comparison with that industry already picked. */
export function CompareButton({ slug, title }: { slug: IndustrySlug; title: string }) {
  const [open, setOpen] = useState(false);
  const {
    value: CompareView,
    status,
    retry,
  } = useDynamicModule(loadCompareView, {
    enabled: open,
  });
  // Pair it with the first live guide that is not itself.
  const other = INDUSTRY_META.find((i) => i.status === "live" && i.slug !== slug);
  const initial = other ? [slug, other.slug] : [slug];
  return (
    <>
      <Button variant="ghost" aria-label={`Comparar ${title}`} onClick={() => setOpen(true)}>
        Comparar
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Comparar ${title}`} wide>
        {open ? (
          CompareView ? (
            <CompareView initial={initial} />
          ) : status === "error" ? (
            <div role="alert">
              <p>No se pudo cargar el comparador.</p>
              <Button variant="secondary" onClick={retry}>
                Reintentar
              </Button>
            </div>
          ) : (
            <p role="status">Cargando comparador…</p>
          )
        ) : null}
      </Dialog>
    </>
  );
}
