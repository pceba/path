"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { industryIcon } from "@/components/nav/nav-icons";
import {
  Button,
  Chip,
  EmptyState,
  FilterBar,
  FilterGroup,
  SearchField,
  SortSelect,
  useFilterParams,
} from "@/components/ui";
import { CompanyCard, type CompanyCardData } from "./CompanyCard";
import styles from "./directory.module.css";

export type DirectoryCompany = CompanyCardData & {
  /** First industry is where the firm is filed. */
  industries: readonly string[];
  /** Accent-free text the search looks in. */
  haystack: string;
};
export type DirectoryIndustry = { slug: string; title: string; line: string };

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

type Filters = { industry: string | null; city: string | null; q: string };

function View({
  companies,
  industries,
  cities,
  initial,
  onChange,
}: {
  companies: readonly DirectoryCompany[];
  industries: readonly DirectoryIndustry[];
  cities: readonly string[];
  initial: Filters;
  onChange: (updates: Record<string, string | null>) => void;
}) {
  const [industry, setIndustry] = useState(initial.industry);
  const [city, setCity] = useState(initial.city);
  const [q, setQ] = useState(initial.q);

  const shown = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    return companies.filter(
      (c) =>
        (!industry || c.industries.includes(industry)) &&
        (!city || c.cities.includes(city)) &&
        words.every((w) => c.haystack.includes(w)),
    );
  }, [companies, industry, city, q]);

  const pick = (slug: string | null) => {
    setIndustry(slug);
    onChange({ industria: slug });
  };
  const clear = () => {
    setIndustry(null);
    setCity(null);
    setQ("");
    onChange({ industria: null, ciudad: null, q: null });
  };
  // Grouped by industry while browsing; one plain grid once something narrows the list.
  const filtered = Boolean(industry || city || q.trim());
  const count = shown.length;

  return (
    <div className={styles.directory}>
      <FilterBar
        label="Filtros de empresas"
        activeCount={[industry, city].filter(Boolean).length}
        search={
          <SearchField
            label="Buscar empresa"
            hideLabel={false}
            value={q}
            maxLength={60}
            placeholder="Busca por nombre o por lo que hace"
            onChange={(v) => {
              setQ(v);
              onChange({ q: v.trim() || null });
            }}
          />
        }
        sort={
          <SortSelect
            label="Ciudad"
            value={city ?? ""}
            onChange={(v) => {
              setCity(v || null);
              onChange({ ciudad: v || null });
            }}
            options={[
              { value: "", label: "Todas" },
              ...cities.map((c) => ({ value: c, label: c })),
            ]}
          />
        }
      >
        <FilterGroup label="Industria">
          <Chip pressed={!industry} onClick={() => pick(null)}>
            Todas
          </Chip>
          {industries.map((i) => (
            <Chip key={i.slug} pressed={industry === i.slug} onClick={() => pick(i.slug)}>
              {i.title}
            </Chip>
          ))}
        </FilterGroup>
      </FilterBar>

      <p className={styles.count} role="status">
        {count === 1 ? "1 empresa" : `${count} empresas`}
        {filtered ? null : " en siete industrias"}
      </p>

      {count === 0 ? (
        <EmptyState
          title="Ninguna empresa con esos filtros"
          action={
            <Button variant="secondary" onClick={clear}>
              Quitar filtros
            </Button>
          }
        >
          Prueba con otra ciudad o busca por el nombre completo.
        </EmptyState>
      ) : filtered ? (
        <Grid companies={shown} />
      ) : (
        industries.map((i) => {
          const rows = shown.filter((c) => c.industries[0] === i.slug);
          if (rows.length === 0) return null;
          return (
            <section key={i.slug} aria-labelledby={`grupo-${i.slug}`} className={styles.group}>
              <div className={styles.groupHead}>
                <span className={styles.groupIcon}>
                  <Icon name={industryIcon(i.slug)} size={22} />
                </span>
                <div>
                  <h2 id={`grupo-${i.slug}`} className={styles.groupTitle}>
                    {i.title}
                  </h2>
                  <p className={styles.groupLine}>{i.line}</p>
                </div>
                <Link href={`/industrias/${i.slug}`} className={styles.groupLink}>
                  Ver la guía
                  <span className={styles.srOnly}> de {i.title}</span>
                </Link>
              </div>
              <Grid companies={rows} />
            </section>
          );
        })
      )}
    </div>
  );
}

function Grid({ companies }: { companies: readonly DirectoryCompany[] }) {
  return (
    <div className={styles.grid}>
      {companies.map((c) => (
        <CompanyCard key={c.slug} company={c} />
      ))}
    </div>
  );
}

type Props = {
  companies: readonly DirectoryCompany[];
  industries: readonly DirectoryIndustry[];
  cities: readonly string[];
};

function WithParams(props: Props) {
  const { get, set } = useFilterParams();
  const industry = get("industria");
  const city = get("ciudad");
  const initial: Filters = {
    industry: props.industries.some((i) => i.slug === industry) ? industry : null,
    city: city && props.cities.includes(city) ? city : null,
    q: (get("q") ?? "").slice(0, 60),
  };
  return <View {...props} initial={initial} onChange={set} />;
}

/** Every profile, by industry, with search and filters kept in the URL. */
export function CompanyDirectory(props: Props) {
  return (
    <Suspense
      fallback={
        <View {...props} initial={{ industry: null, city: null, q: "" }} onChange={() => {}} />
      }
    >
      <WithParams {...props} />
    </Suspense>
  );
}
