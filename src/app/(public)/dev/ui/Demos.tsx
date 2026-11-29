"use client";

import { useState } from "react";
import {
  Button,
  Chip,
  FilterBar,
  FilterGroup,
  Input,
  Segmented,
  Sheet,
  Text,
  Tooltip,
} from "@/components/ui";

/** Interactive demos for `/dev/ui`: the primitives that hold state need a client wrapper. */

export function ChipDemo() {
  const [on, setOn] = useState<string[]>(["Consultoría"]);
  const toggle = (k: string) =>
    setOn((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]));
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
      {["Consultoría", "Banca de inversión", "Big Law"].map((k, i) => (
        <Chip key={k} pressed={on.includes(k)} count={i + 2} onClick={() => toggle(k)}>
          {k}
        </Chip>
      ))}
      <Chip href="/dev/ui" pressed={false}>
        Como enlace
      </Chip>
      <Chip disabled>Desactivado</Chip>
    </div>
  );
}

export function FilterBarDemo() {
  const [industry, setIndustry] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"recientes" | "encaje">("recientes");
  return (
    <FilterBar
      activeCount={(industry ? 1 : 0) + (q ? 1 : 0)}
      search={
        <Input
          type="search"
          aria-label="Buscar en el ejemplo"
          placeholder="Buscar"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      }
      sort={
        <Segmented
          label="Ordenar"
          value={sort}
          onChange={setSort}
          options={[
            { value: "recientes", label: "Recientes" },
            { value: "encaje", label: "Mejor encaje" },
          ]}
        />
      }
    >
      <FilterGroup label="Industria">
        {["Consultoría", "Banca de inversión", "Big Law", "Data science"].map((k) => (
          <Chip
            key={k}
            pressed={industry === k}
            onClick={() => setIndustry(industry === k ? null : k)}
          >
            {k}
          </Chip>
        ))}
      </FilterGroup>
    </FilterBar>
  );
}

export function SegmentedDemo() {
  const [v, setV] = useState<"lista" | "tabla" | "mapa">("lista");
  return (
    <Segmented
      label="Vista del ejemplo"
      value={v}
      onChange={setV}
      options={[
        { value: "lista", label: "Lista" },
        { value: "tabla", label: "Tabla" },
        { value: "mapa", label: "Mapa" },
      ]}
    />
  );
}

export function TooltipDemo() {
  return (
    <div style={{ display: "flex", gap: "var(--space-4)", paddingBlockStart: "var(--space-8)" }}>
      <Tooltip content="Guarda esta guía en tu navegador">
        <Button variant="secondary">Guardar</Button>
      </Tooltip>
      <Tooltip content="Esc cierra">
        <Button variant="ghost">Pasa el ratón o enfoca</Button>
      </Tooltip>
    </div>
  );
}

export function SheetDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Abrir hoja
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Filtros de ejemplo">
        <div style={{ padding: "var(--space-6)", display: "grid", gap: "var(--space-4)" }}>
          <Text>En 375 px sube desde abajo; en escritorio es un diálogo centrado.</Text>
          <Button onClick={() => setOpen(false)}>Aplicar</Button>
        </div>
      </Sheet>
    </>
  );
}
