import type { Metadata } from "next";
import Link from "next/link";
import { assertOnboarded, requireAccountAuth } from "./onboarding";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input, Panel } from "@/components/ui/Form";
import { LinkList } from "@/components/ui/LinkList";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Tag } from "@/components/ui/Tag";
import { Heading } from "@/components/ui/Typography";
import { EncajeCard } from "@/components/account/EncajeCard";
import { IndustryCheckboxes } from "@/components/account/IndustryCheckboxes";
import { OnboardingCard } from "@/components/account/OnboardingCard";
import { normalizeTargetIndustries } from "@/lib/profile/target-industries";
import { validateSaved } from "@/lib/saved/validate";
import { groupByStage, localDate, upcomingSteps } from "@/lib/tracker/derive";
import { deadlineStatus } from "@/lib/tracker/insights";
import { STAGES, type Application } from "@/lib/tracker/types";
import ui from "@/components/account/account-ui.module.css";
import { getIndustryMeta, industryHref, type IndustryMeta } from "../../../../content/catalog-meta";
import { deleteAccount, signOut, updateProfile } from "./actions";
import styles from "../account.module.css";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

const MESSAGES: Record<string, string> = {
  guardar: "No hemos podido guardar los cambios.",
  sectores: "Algún sector seleccionado no es válido. Elige solo opciones de la lista.",
  confirmar: "Escribe ELIMINAR para confirmar el borrado.",
  eliminar: "No hemos podido eliminar la cuenta. Inténtalo de nuevo.",
};

export default async function CuentaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; guardado?: string }>;
}) {
  const { error, guardado } = await searchParams;
  const { supabase, user } = await requireAccountAuth("/cuenta");

  // All four reads are RLS-scoped to this user. A failure on a secondary table (e.g. a table not
  // migrated yet) shows the empty state instead of breaking the hub.
  const [profileRes, appsRes, savedRes, alertsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, degree, target_industries, onboarded_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("applications").select("id, firm, stage, next_step, next_step_on"),
    supabase
      .from("saved_items")
      .select("ref, data", { count: "exact" })
      .eq("kind", "posting")
      .order("created_at", { ascending: false })
      .limit(3),
    supabase.from("alert_subscriptions").select("active").maybeSingle(),
  ]);

  const profile = profileRes.data;
  assertOnboarded(profile, "/cuenta");

  const apps = (appsRes.data ?? []) as unknown as Application[];
  const byStage = groupByStage(apps);
  const today = localDate();
  const upcoming = upcomingSteps(apps, today);
  const savedCount = savedRes.count;
  const saved = (savedRes.data ?? []).flatMap((row) => {
    const checked = validateSaved(row);
    return checked.ok ? [checked.value] : [];
  });
  const alerts = alertsRes.data;
  const savedSectors: IndustryMeta[] = normalizeTargetIndustries(
    profile.target_industries,
  ).slugs.flatMap((slug) => {
    const meta = getIndustryMeta(slug);
    return meta ? [meta] : [];
  });
  const hasTargetIndustries = savedSectors.length > 0;
  const greeting = profile.display_name ? `Hola, ${profile.display_name}` : "Hola";

  return (
    <Page wide>
      <PageHeader
        eyebrow="Mi cuenta"
        title={greeting}
        lead={`Sesión iniciada como ${user.email}.`}
      />

      {guardado ? <Notice>Cambios guardados.</Notice> : null}
      {error && MESSAGES[error] ? <Notice tone="alert">{MESSAGES[error]}</Notice> : null}

      <div className={ui.grid}>
        <OnboardingCard
          remoteApplications={apps.length}
          hasTargetIndustries={hasTargetIndustries}
        />

        {savedSectors.length > 0 ? (
          <div className={ui.wide}>
            <Card
              headingLevel="h2"
              title="Tus sectores"
              footer={
                <div className={ui.row}>
                  <ButtonLink href="/ofertas?mis_sectores=1" variant="primary">
                    Ver ofertas en tus sectores
                  </ButtonLink>
                  <ButtonLink href="/encaje" variant="secondary">
                    Ver tu encaje
                  </ButtonLink>
                  <ButtonLink href="/cuenta/alertas" variant="secondary">
                    {alerts ? "Gestionar alertas" : "Activar alertas"}
                  </ButtonLink>
                </div>
              }
            >
              <p className={ui.muted}>
                Accesos directos a las guías de los sectores que elegiste. Puedes actualizarlos más
                abajo en Mi perfil.
              </p>
              <ul className={ui.sectorList} aria-label="Guías de tus sectores">
                {savedSectors.map((sector) => (
                  <li key={sector.slug}>
                    <Link href={industryHref(sector.slug)} className={ui.sectorLink}>
                      {sector.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        ) : null}

        <div className={ui.wide}>
          <Card
            headingLevel="h2"
            title="Candidaturas"
            footer={
              <div>
                <ButtonLink
                  href="/candidaturas"
                  variant={apps.length === 0 ? "primary" : "secondary"}
                >
                  {apps.length === 0 ? "Añadir la primera" : "Abrir mi tablero"}
                </ButtonLink>
              </div>
            }
          >
            {apps.length === 0 ? (
              <p>
                Aún no has añadido ninguna. Apunta a qué empresas te presentas y qué toca hacer cada
                semana.
              </p>
            ) : (
              <>
                <ul className={ui.counts}>
                  {STAGES.map((s) => (
                    <li key={s.slug}>
                      <strong>{byStage[s.slug].length}</strong>
                      {s.label}
                    </li>
                  ))}
                </ul>
                {upcoming.length > 0 ? (
                  <ul className={ui.list} aria-label="Próximos 14 días">
                    {upcoming.slice(0, 4).map((a) => {
                      const isOverdue = deadlineStatus(a, today) === "overdue";
                      return (
                        <li key={a.id}>
                          <Link
                            href={`/candidaturas?editar=${encodeURIComponent(a.id)}`}
                            className={ui.agendaLink}
                          >
                            <span className={ui.mono}>{a.next_step_on}</span>
                            <span>
                              <strong>{a.firm}</strong>: {a.next_step ?? "Próximo paso"}
                            </span>
                            {isOverdue ? <Tag tone="danger">Vencido</Tag> : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={ui.muted}>
                    No tienes pasos vencidos ni fechados en los próximos 14 días.
                  </p>
                )}
              </>
            )}
          </Card>
        </div>

        <Card
          headingLevel="h2"
          title="Guardadas"
          footer={
            <div>
              <ButtonLink href="/cuenta/guardados" variant="secondary">
                {(savedCount ?? 0) === 0 ? "Ver guardadas" : "Abrir mis guardadas"}
              </ButtonLink>
            </div>
          }
        >
          {(savedCount ?? 0) === 0 ? (
            <p>
              Pulsa «Guardar oferta» en las ofertas que te interesen y las tendrás aquí, sin
              apuntarlas todavía a tus candidaturas.
            </p>
          ) : (
            <>
              <p>
                <strong>{savedCount}</strong>{" "}
                {savedCount === 1 ? "oferta guardada" : "ofertas guardadas"}.
              </p>
              <ul className={ui.list} aria-label="Últimas guardadas">
                {saved.map((item) => (
                  <li key={item.ref}>
                    <strong>{item.data.title}</strong>
                    {item.data.company ? `, ${item.data.company}` : ""}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card
          headingLevel="h2"
          title="Alertas"
          footer={
            <div>
              <ButtonLink href="/cuenta/alertas" variant="secondary">
                {alerts ? "Gestionar alertas" : "Activar alertas"}
              </ButtonLink>
            </div>
          }
        >
          {alerts ? (
            <p>
              <Tag tone={alerts.active ? "success" : "muted"}>
                {alerts.active ? "Activas" : "En pausa"}
              </Tag>
            </p>
          ) : (
            <p>
              Un resumen por semana como máximo, solo si hay ofertas nuevas que encajan contigo.
            </p>
          )}
        </Card>

        <div className={ui.wide}>
          <EncajeCard />
        </div>

        <div className={ui.wide}>
          <Card
            headingLevel="h2"
            title="Tus datos"
            footer={
              <div className={ui.row}>
                <a href="/cuenta/exportar" className={styles.download}>
                  Descargar mis datos (JSON)
                </a>
                <form action={signOut}>
                  <SubmitButton variant="secondary" pendingLabel="Cerrando sesión…">
                    Cerrar sesión
                  </SubmitButton>
                </form>
              </div>
            }
          >
            <p>Descarga una copia de todo lo que guardamos sobre ti, o cierra la sesión.</p>
          </Card>
        </div>
      </div>

      <section aria-labelledby="accesos-rapidos" className={styles.shortcuts}>
        <Heading level="h2" id="accesos-rapidos">
          Otras herramientas
        </Heading>
        <LinkList
          columns
          items={[
            {
              href: "/diagnostico",
              label: "Diagnóstico",
              text: "Ocho preguntas para ver qué industria encaja mejor contigo.",
            },
            {
              href: "/calendario",
              label: "Calendario",
              text: "Cuándo abren y cierran los programas de las empresas.",
            },
          ]}
        />
      </section>

      <div className={styles.stack}>
        <Panel title="Mi perfil">
          <form action={updateProfile} className={styles.form}>
            <Field id="display_name" label="Nombre">
              <Input
                id="display_name"
                name="display_name"
                autoComplete="name"
                maxLength={80}
                defaultValue={profile.display_name ?? ""}
              />
            </Field>
            <Field id="degree" label="Estudios">
              <Input
                id="degree"
                name="degree"
                maxLength={120}
                defaultValue={profile.degree ?? ""}
              />
            </Field>
            <IndustryCheckboxes selected={profile.target_industries} />
            <div className={styles.actions}>
              <SubmitButton pendingLabel="Guardando…">Guardar cambios</SubmitButton>
            </div>
          </form>
        </Panel>

        <Panel title="Eliminar mi cuenta" tone="danger">
          <p>
            Se borrarán tu cuenta, tu perfil, tus consentimientos, tus ofertas guardadas, las
            candidaturas sincronizadas y tus avisos de ofertas. No se puede deshacer.
          </p>
          <form action={deleteAccount} className={styles.form}>
            <Field id="confirm" label="Escribe ELIMINAR para confirmar">
              <Input id="confirm" name="confirm" autoComplete="off" required />
            </Field>
            <div className={styles.actions}>
              <SubmitButton variant="danger" pendingLabel="Eliminando…">
                Eliminar mi cuenta definitivamente
              </SubmitButton>
            </div>
          </form>
        </Panel>
      </div>
    </Page>
  );
}
