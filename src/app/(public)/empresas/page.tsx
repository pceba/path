import type { Metadata } from "next";
import Link from "next/link";
import { CompanyDirectory } from "@/components/companies/CompanyDirectory";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { cardData } from "@/lib/companies/card";
import { COMPANIES } from "@/lib/companies/data";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { INDUSTRIES } from "../../../../content/catalog";
import styles from "./empresas.module.css";

export const metadata: Metadata = {
  title: "Empresas",
  description:
    "Fichas de las empresas que analizan las guías: a qué se dedican, dónde están en España, cómo se entra y qué conviene preparar. Cada dato con su fuente.",
};

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export default function CompaniesPage() {
  const title = new Map(INDUSTRIES.map((i) => [i.slug, i.title]));
  const companies = COMPANIES.map((c) => ({
    ...cardData(c),
    industries: c.industries,
    haystack: fold(
      [c.name, ...(c.aliases ?? []), c.kind, c.line, ...c.industries.map((i) => title.get(i))].join(
        " ",
      ),
    ),
  }));
  const cities = [...new Set(COMPANIES.flatMap((c) => c.cities ?? []))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );

  return (
    <>
      <Page wide>
        <PageHeader
          eyebrow="Oportunidades"
          title="Conoce la empresa antes de aplicar"
          lead="A qué se dedica cada una, dónde está en España, cómo se entra y qué conviene preparar. Cada dato lleva su fuente."
        />
        <CompanyDirectory
          companies={companies}
          industries={INDUSTRIES.map(({ slug, title, line }) => ({ slug, title, line }))}
          cities={cities}
        />
        <p className={styles.note}>
          Path no está afiliado a ninguna de estas empresas y ninguna ha pagado por aparecer aquí.
          Los logos son marcas de sus dueños. ¿Trabajas en una y quieres llegar a estudiantes? Mira{" "}
          <Link href={ROUTES.forCompanies}>Para empresas</Link>.
        </p>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.calendar, NEXT_STEP_ACTIONS.tracker]} />
    </>
  );
}
