"use client";

import { Button } from "@/components/ui/Button";
import { downloadBlobFile } from "@/lib/browser/download";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import { nextStepsIcs, toCsv } from "@/lib/tracker/insights";
import type { Application } from "@/lib/tracker/types";

/** Everything is generated in the browser from the entries on screen; nothing is uploaded. */
export function ExportBar({
  items,
  onImport,
}: {
  items: Application[];
  onImport?: (opener: HTMLElement) => void;
}) {
  if (items.length === 0) {
    return onImport ? (
      <Button variant="secondary" onClick={(e) => onImport(e.currentTarget)}>
        Importar CSV
      </Button>
    ) : null;
  }
  const hasDated = nextStepsIcs(items) !== null;
  return (
    <>
      {onImport ? (
        <Button variant="secondary" onClick={(e) => onImport(e.currentTarget)}>
          Importar CSV
        </Button>
      ) : null}
      <Button
        variant="secondary"
        onClick={() => {
          downloadBlobFile(
            "candidaturas.csv",
            `\uFEFF${toCsv(items, (i) => INDUSTRY_LABELS[i])}`,
            "text/csv;charset=utf-8",
          );
        }}
      >
        Exportar CSV
      </Button>
      <Button
        variant="secondary"
        disabled={!hasDated}
        title={hasDated ? undefined : "Añade fechas a tus próximos pasos"}
        onClick={() => {
          const ics = nextStepsIcs(items);
          if (ics) downloadBlobFile("proximos-pasos.ics", ics, "text/calendar;charset=utf-8");
        }}
      >
        Añadir pasos al calendario
      </Button>
    </>
  );
}
