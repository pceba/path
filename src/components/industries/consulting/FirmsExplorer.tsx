"use client";

import Link from "next/link";
import { useState } from "react";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Chip } from "@/components/ui/Chip";
import { FilterGroup } from "@/components/ui/FilterBar";
import { Cite } from "@/components/ui/Sources";
import type { Firm } from "../../../../content/industrias/consultoria/firms";
import styles from "./firms.module.css";

type FirmRow = Firm & {
  logo: string | null;
  /** The firm's profile on Path. */
  href: string | null;
};

const ALL = "Todas";
const CITIES = [ALL, "Madrid", "Barcelona"] as const;

function Office({ city, value }: { city: string; value: boolean | null }) {
  const state = value === null ? "unknown" : value ? "yes" : "no";
  const text = value === null ? "Sin confirmar" : value ? "Sí" : "No";
  return (
    <span className={styles.office} data-state={state}>
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.city}>{city}</span>
      <span className={styles.officeText}>{text}</span>
    </span>
  );
}

/** One filter row: a `FilterGroup` of `Chip`s, exactly one pressed. */
function Chips({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <FilterGroup label={legend}>
      {options.map((o) => (
        <Chip key={o} pressed={value === o} onClick={() => onChange(o)}>
          {o}
        </Chip>
      ))}
    </FilterGroup>
  );
}

/**
 * Filterable firm list (type + confirmed office). A real table from 56rem up; cards on phones.
 * Both views render the same filtered rows; CSS shows one of them.
 */
export function FirmsExplorer({ firms }: { firms: FirmRow[] }) {
  const types = [ALL, ...Array.from(new Set(firms.map((f) => f.type)))];
  const [type, setType] = useState<string>(ALL);
  const [city, setCity] = useState<string>(ALL);

  const rows = firms.filter(
    (f) =>
      (type === ALL || f.type === type) &&
      (city === ALL ||
        (city === "Madrid" && f.madrid === true) ||
        (city === "Barcelona" && f.barcelona === true)),
  );

  const cites = (f: Firm) => f.cite?.map((n) => <Cite key={n} n={n} />);

  return (
    <div className={styles.wrap}>
      <details className={styles.filterBox}>
        <summary className={styles.filterSummary}>Filtrar por tipo y oficina</summary>
        <div className={styles.filters}>
          {/* A pre-filtered list (e.g. strategy firms only) needs no type filter. */}
          {types.length > 2 ? (
            <Chips legend="Tipo" options={types} value={type} onChange={setType} />
          ) : null}
          <Chips legend="Oficina confirmada en" options={CITIES} value={city} onChange={setCity} />
        </div>
      </details>
      <p role="status" className={styles.count}>
        {rows.length} {rows.length === 1 ? "empresa" : "empresas"}
      </p>

      {/* Phones: one collapsed row per firm, details on demand */}
      <ul className={styles.cards}>
        {rows.map((f) => (
          <li key={f.name} className={styles.card}>
            <details>
              <summary className={styles.summary}>
                <CompanyLogo name={f.name} logo={f.logo} size="sm" />
                <span>
                  <span className={styles.type}>{f.type}</span>
                  <span className={styles.name}>{f.name}</span>
                </span>
              </summary>
              <div className={styles.body}>
                <div className={styles.offices}>
                  <Office city="Madrid" value={f.madrid} />
                  <Office city="Barcelona" value={f.barcelona} />
                </div>
                <p className={styles.entry}>
                  {f.entry}
                  {cites(f)}
                </p>
                {f.href ? (
                  <Link href={f.href} prefetch={false} className={styles.out}>
                    Ficha de {f.name}
                  </Link>
                ) : null}
                <a
                  href={f.careersUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                  className={styles.out}
                >
                  Web oficial de carreras<span className="sr-only"> de {f.name}</span>
                  <span aria-hidden="true"> ↗</span>
                </a>
              </div>
            </details>
          </li>
        ))}
      </ul>

      {/* Desktop: table */}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className="sr-only">Firmas de consultoría en España</caption>
          <thead>
            <tr>
              <th scope="col">Firma</th>
              <th scope="col">Madrid</th>
              <th scope="col">Barcelona</th>
              <th scope="col">Vía de entrada</th>
              <th scope="col">
                <span className="sr-only">Enlace</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => (
              <tr key={f.name}>
                <th scope="row">
                  <span className={styles.firm}>
                    <CompanyLogo name={f.name} logo={f.logo} size="sm" />
                    <span>
                      {/* Sources sit by the type, not by the name: next to another link they would be
                          too small a target. */}
                      <span className={styles.type}>
                        {f.type}
                        {cites(f)}
                      </span>
                      <span className={styles.name}>
                        {f.href ? (
                          <Link href={f.href} prefetch={false} className={styles.profile}>
                            {f.name}
                          </Link>
                        ) : (
                          f.name
                        )}
                      </span>
                    </span>
                  </span>
                </th>
                <td>
                  <Office city="Madrid" value={f.madrid} />
                </td>
                <td>
                  <Office city="Barcelona" value={f.barcelona} />
                </td>
                <td className={styles.entry}>{f.entry}</td>
                <td>
                  <a
                    href={f.careersUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                    className={styles.out}
                  >
                    Web<span className="sr-only"> oficial de carreras de {f.name}</span>
                    <span aria-hidden="true"> ↗</span>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
