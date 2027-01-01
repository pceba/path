"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, FilterGroup, SearchField, SortSelect } from "@/components/ui/FilterBar";
import { useFilterParams } from "@/components/ui/useFilterParams";
import { CompanyCard, type CompanyCardData } from "./CompanyCard";
import { useFollowedCompanies, type FollowableCompany } from "./useFollowedCompanies";
import styles from "./directory.module.css";

type DirectoryCompany = CompanyCardData & {
  /** First industry is where the firm is filed. */
  industries: readonly string[];
  /** Accent-free text the search looks in. */
  haystack: string;
};
type DirectoryIndustry = { slug: string; title: string; line: string };

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

type Filters = { industry: string | null; city: string | null; q: string; followedOnly: boolean };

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
  const [followedOnly, setFollowedOnly] = useState(initial.followedOnly);
  const followed = useFollowedCompanies();

  const shown = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    return companies.filter(
      (c) =>
        (!industry || c.industries.includes(industry)) &&
        (!city || c.cities.includes(city)) &&
        (!followedOnly || followed.slugs.has(c.slug)) &&
        words.every((w) => c.haystack.includes(w)),
    );
  }, [companies, industry, city, q, followedOnly, followed.slugs]);

  const pick = (slug: string | null) => {
    setIndustry(slug);
    onChange({ industria: slug });
  };
  const toggleFollowed = () => {
    const next = !followedOnly;
    setFollowedOnly(next);
    onChange({ seguidas: next ? "1" : null });
  };
  const clear = () => {
    setIndustry(null);
    setCity(null);
    setQ("");
    setFollowedOnly(false);
    onChange({ industria: null, ciudad: null, q: null, seguidas: null });
  };
  // Grouped by industry while browsing; one plain grid once something narrows the list.
  const filtered = Boolean(industry || city || q.trim() || followedOnly);
  const count = shown.length;

  return (
    <div className={styles.directory}>
      <FilterBar
        label="Filtros de empresas"
        activeCount={[industry, city, q.trim(), followedOnly ? "1" : ""].filter(Boolean).length}
        onReset={clear}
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
        <FilterGroup label="Seguimiento">
          <Chip
            pressed={followedOnly}
            count={followed.slugs.size > 0 ? followed.slugs.size : undefined}
            onClick={toggleFollowed}
          >
            Solo seguidas
          </Chip>
        </FilterGroup>
      </FilterBar>

      <p className={styles.count} role="status">
        {count === 1 ? "1 empresa" : `${count} empresas`}
        {filtered ? null : " en siete industrias"}
      </p>

      {count === 0 ? (
        followedOnly && followed.slugs.size === 0 ? (
          <EmptyState
            title="Todavía no sigues ninguna empresa"
            action={
              <Button variant="secondary" onClick={clear}>
                Ver todas las empresas
              </Button>
            }
          >
            Pulsa «Seguir empresa» en las fichas que te interesen para montar tu lista y recibir sus
            novedades.
          </EmptyState>
        ) : (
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
        )
      ) : filtered ? (
        <Grid
          companies={shown}
          followedSlugs={followed.slugs}
          followBusy={followed.busy}
          onToggleFollow={followed.toggle}
        />
      ) : (
        industries.map((i) => {
          const rows = shown.filter((c) => c.industries[0] === i.slug);
          if (rows.length === 0) return null;
          return (
            <section key={i.slug} aria-labelledby={`grupo-${i.slug}`} className={styles.group}>
              <div className={styles.groupHead}>
                <div className={styles.groupText}>
                  <h2 id={`grupo-${i.slug}`} className={styles.groupTitle}>
                    {i.title}
                  </h2>
                  <p className={styles.groupLine}>{i.line}</p>
                </div>
                <Link href={`/industrias/${i.slug}`} className={styles.groupLink}>
                  Ver la guía
                  <span className="sr-only"> de {i.title}</span>
                </Link>
              </div>
              <Grid
                companies={rows}
                followedSlugs={followed.slugs}
                followBusy={followed.busy}
                onToggleFollow={followed.toggle}
              />
            </section>
          );
        })
      )}
    </div>
  );
}

function Grid({
  companies,
  followedSlugs,
  followBusy,
  onToggleFollow,
}: {
  companies: readonly DirectoryCompany[];
  followedSlugs: ReadonlySet<string>;
  followBusy: string | null;
  onToggleFollow: (company: FollowableCompany) => void;
}) {
  return (
    <div className={styles.grid}>
      {companies.map((c) => (
        <CompanyCard
          key={c.slug}
          company={c}
          following={followedSlugs.has(c.slug)}
          followBusy={followBusy === c.slug}
          onToggleFollow={onToggleFollow}
        />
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
    followedOnly: get("seguidas") === "1",
  };
  return <View {...props} initial={initial} onChange={set} />;
}

/** Every profile, by industry, with search and filters kept in the URL. */
export function CompanyDirectory(props: Props) {
  return (
    <Suspense
      fallback={
        <View
          {...props}
          initial={{ industry: null, city: null, q: "", followedOnly: false }}
          onChange={() => {}}
        />
      }
    >
      <WithParams {...props} />
    </Suspense>
  );
}
