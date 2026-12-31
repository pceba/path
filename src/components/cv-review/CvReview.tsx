"use client";

import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AiDisclosure } from "@/components/byok/AiDisclosure";
import { KeyStep } from "@/components/byok/KeyStep";
import { EmptyArt } from "@/components/art";
import { useFocusOnTransition, useReturnFocus } from "@/lib/a11y/focus";
import { useHydrated } from "@/lib/browser/use-hydrated";
import { ByokError, PROVIDERS, streamChat, type ProviderId } from "@/lib/byok";
import { useStoredKey } from "@/lib/byok/use-key";
import { mapWasmError } from "@/lib/cv-wasm-errors";
import type { IndustryOption } from "@/lib/cv-review/industries";
import { buildPayload, sectionsToSend } from "@/lib/cv-review/payload";
import { describeRemovals } from "@/lib/cv-review/redact";
import { parseReview, type Review } from "@/lib/cv-review/review";
import { clearSaved, loadSaved, writeSaved, type SavedReview } from "@/lib/cv-review/saved";
import {
  cvFileKind,
  hasText,
  SECTION_IDS,
  SECTION_LABELS,
  type CvSections,
  type SectionId,
} from "@/lib/cv-review/sections";
import { Button, Checkbox, Chip, EmptyState, Field, Notice, Tag, toast } from "@/components/ui";
import { CvDrop } from "@/components/match/CvDrop";
import { Step, Steps } from "@/components/tool-steps/Steps";
import { ReviewResult } from "./ReviewResult";
import { CvIndustryParamSync } from "./CvReviewFromParams";
import styles from "./cv-review.module.css";

const MAX_CV_BYTES = 5 * 1024 * 1024;
const MAX_PASTE_CHARS = 60_000;

type Status = { tone: "status" | "alert"; text: string } | null;

function describe(e: unknown): string {
  if (e instanceof ByokError) return e.message;
  return "No nos ha llegado respuesta del proveedor. Revisa tu conexión y vuelve a enviar.";
}

function lineCount(text: string): number {
  return text ? text.split("\n").length : 0;
}

/**
 * CV -> sections (read in this tab by the Rust engine) -> one request to the provider the user
 * picked, with their own key. Nothing is stored unless the user presses "Guardar": then only
 * the feedback is kept, never the CV.
 */
export function CvReview({
  industries,
  initialIndustry,
  syncFromUrl = false,
}: {
  industries: IndustryOption[];
  initialIndustry?: string;
  /** When true, reads `?industria=` inside an internal `<Suspense>` boundary without remounting. */
  syncFromUrl?: boolean;
}) {
  const fileId = useId();
  const pasteId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const emptyHeadingRef = useRef<HTMLHeadingElement>(null);
  const saveBtnRef = useRef<HTMLButtonElement>(null);
  const forgetBtnRef = useRef<HTMLButtonElement>(null);

  const [sections, setSections] = useState<CvSections | null>(null);
  const [fileLabel, setFileLabel] = useState("");
  const [paste, setPaste] = useState("");
  const [status, setStatus] = useState<Status>(null);
  const [readingCv, setReadingCv] = useState(false);

  const validInitialIndustry =
    initialIndustry && industries.some((i) => i.slug === initialIndustry) ? initialIndustry : null;
  const [industrySlug, setIndustrySlug] = useState<string | null>(validInitialIndustry);
  const userPickedIndustry = useRef(false);
  const handleUrlIndustry = useCallback((slug: string) => {
    if (!userPickedIndustry.current) setIndustrySlug(slug);
  }, []);
  const [include, setInclude] = useState<ReadonlySet<SectionId>>(new Set());
  const [redact, setRedact] = useState(true);

  const [provider, setProvider] = useState<ProviderId>("gemini");
  const [models, setModels] = useState<Record<ProviderId, string>>({
    gemini: PROVIDERS.gemini.defaultModel,
    anthropic: PROVIDERS.anthropic.defaultModel,
    openai: PROVIDERS.openai.defaultModel,
  });
  const stored = useStoredKey(provider);
  const model = models[provider].trim() || PROVIDERS[provider].defaultModel;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [rawReply, setRawReply] = useState<string | null>(null);
  const [reviewedFor, setReviewedFor] = useState<IndustryOption | null>(null);
  const hydrated = useHydrated();
  const [savedOverride, setSavedOverride] = useState<SavedReview | null | undefined>(undefined);
  const initialSaved = useMemo(() => (hydrated ? loadSaved() : null), [hydrated]);
  const saved = savedOverride === undefined ? initialSaved : savedOverride;

  // Leaving the page cancels a request in flight.
  useEffect(() => () => abort.current?.abort(), []);

  const industry = industries.find((i) => i.slug === industrySlug) ?? null;
  const savedIndustry = saved ? (industries.find((i) => i.slug === saved.industry) ?? null) : null;

  const payload = useMemo(
    () => (sections && industry ? buildPayload({ sections, include, redact, industry }) : null),
    [sections, industry, include, redact],
  );
  const sendable = sections ? sectionsToSend(sections, include) : [];
  const canSend = Boolean(payload && sendable.length > 0 && stored && !busy);

  function reset() {
    abort.current?.abort();
    setSections(null);
    setFileLabel("");
    setPaste("");
    setStatus(null);
    setInclude(new Set());
    setReview(null);
    setRawReply(null);
    setError(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function load(next: CvSections, label: string) {
    setSections(next);
    setFileLabel(label);
    setInclude(new Set(SECTION_IDS.filter((id) => next[id].length > 0)));
    setReview(null);
    setRawReply(null);
    setError(null);
    setStatus(
      hasText(next)
        ? { tone: "status", text: "Hemos leído tu CV en este navegador. No se ha enviado nada." }
        : {
            tone: "alert",
            text: "No hemos encontrado texto. Si es un PDF escaneado, prueba con un DOCX o TXT, o pega el texto.",
          },
    );
  }

  async function onFile(file: File | undefined) {
    if (!file || readingCv || busy) return;
    const kind = cvFileKind(file.name);
    if (!kind) {
      setStatus({ tone: "alert", text: "Solo leemos archivos PDF, DOCX o TXT." });
      return;
    }
    if (file.size > MAX_CV_BYTES) {
      setStatus({ tone: "alert", text: "El archivo pesa más de 5 MB." });
      return;
    }
    setReadingCv(true);
    setStatus(null);
    try {
      const { readCvSections } = await import("@/lib/cv-review/engine");
      load(await readCvSections(new Uint8Array(await file.arrayBuffer()), kind), file.name);
    } catch (e) {
      setStatus({
        tone: "alert",
        text: mapWasmError(e, "cv"),
      });
    } finally {
      setReadingCv(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function loadPasted() {
    const text = paste.trim();
    if (!text || readingCv || busy) return;
    setReadingCv(true);
    setStatus(null);
    try {
      const { sectionsFromText } = await import("@/lib/cv-review/engine");
      load(await sectionsFromText(text), "Texto pegado");
    } catch (e) {
      setStatus({
        tone: "alert",
        text: mapWasmError(e, "cv"),
      });
    } finally {
      setReadingCv(false);
    }
  }

  function toggle(id: SectionId, on: boolean) {
    setInclude((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function send() {
    if (!payload || !industry || !stored) return;
    setError(null);
    setReview(null);
    setRawReply(null);
    setBusy(true);
    const controller = new AbortController();
    abort.current = controller;
    try {
      const reply = await streamChat(
        {
          provider,
          key: stored.key,
          model,
          system: payload.system,
          messages: [{ role: "user", content: payload.userText }],
          maxTokens: 2500,
        },
        { signal: controller.signal },
      );
      const parsed = parseReview(reply, payload.sent, new Set(industry.guide.map((g) => g.slug)));
      setReview(parsed);
      setRawReply(parsed ? null : reply);
      setReviewedFor(industry);
    } catch (e) {
      if (controller.signal.aborted) {
        setStatus({ tone: "status", text: "Cancelado. No se ha guardado nada." });
      } else {
        setError(describe(e));
      }
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  // Move focus to the result heading once it exists, so screen-reader users land on it.
  const hasResult = Boolean(review || rawReply);
  useFocusOnTransition(hasResult, resultHeading, { enabled: hasResult });

  const isSaved = Boolean(
    saved &&
    review &&
    reviewedFor &&
    saved.industry === reviewedFor.slug &&
    saved.review === review,
  );
  useFocusOnTransition(isSaved, isSaved ? forgetBtnRef : saveBtnRef, { enabled: hasResult });

  const hasSavedBlock = Boolean(saved && savedIndustry && !hasResult);
  useReturnFocus(hasSavedBlock, emptyHeadingRef, resultHeading, {
    getFallback: () => pageRef.current,
  });

  function save() {
    if (!review || !reviewedFor) return;
    const next: SavedReview = {
      industry: reviewedFor.slug,
      savedAt: new Date().toISOString(),
      review,
    };
    if (writeSaved(next)) {
      setSavedOverride(next);
      toast("Revisión guardada en este navegador");
    } else {
      toast("Tu navegador no deja guardar. La revisión sigue aquí hasta que cierres la página.");
    }
  }

  function forgetSaved() {
    clearSaved();
    setSavedOverride(null);
    toast("Revisión borrada de este navegador");
  }

  const sectionList = sections ? SECTION_IDS.filter((id) => sections[id].length > 0) : [];
  const onlyOther = sections && sectionList.length === 1 && sectionList[0] === "other";
  const providerLabel = PROVIDERS[provider].label;

  return (
    <div className={styles.page} ref={pageRef} tabIndex={-1}>
      {syncFromUrl ? (
        <Suspense fallback={null}>
          <CvIndustryParamSync industries={industries} onResolve={handleUrlIndustry} />
        </Suspense>
      ) : null}
      {!hasResult ? <AiDisclosure /> : null}
      <Steps label="Pasos de la revisión del CV">
        <Step n={1} title="Tu CV" note="Súbelo o pega el texto. Se lee en esta pestaña.">
          <p className={styles.privacy}>
            <strong>Tu CV no se sube a Path.</strong> Lo leemos aquí, en tu navegador. Solo sale de
            tu dispositivo cuando tú pulsas «Enviar», y va directo al proveedor de IA que elijas:
            antes verás el texto exacto.
          </p>
          <CvDrop
            id={fileId}
            accept=".pdf,.docx,.txt"
            fileName={null}
            inputRef={fileInput}
            disabled={busy || readingCv}
            onFile={(file) => void onFile(file)}
          />
          <details className={styles.how}>
            <summary>¿Prefieres pegar el texto?</summary>
            <div className={styles.pasteBox}>
              <Field
                id={pasteId}
                label="Texto de tu CV"
                hint="Con títulos como «Formación» o «Experiencia» lo ordenamos mejor."
              >
                <textarea
                  id={pasteId}
                  className={styles.textarea}
                  rows={8}
                  maxLength={MAX_PASTE_CHARS}
                  value={paste}
                  disabled={busy || readingCv}
                  aria-describedby={`${pasteId}-hint`}
                  onChange={(e) => setPaste(e.target.value)}
                />
              </Field>
              <Button
                variant="secondary"
                onClick={() => void loadPasted()}
                disabled={!paste.trim() || busy || readingCv}
              >
                {readingCv ? "Leyendo…" : "Usar este texto"}
              </Button>
            </div>
          </details>
          {readingCv ? (
            <p className={styles.muted} role="status">
              Leyendo tu CV en este navegador…
            </p>
          ) : status ? (
            <Notice tone={status.tone}>{status.text}</Notice>
          ) : null}
          {sections && hasText(sections) ? (
            <div className={styles.found}>
              <p className={styles.foundTitle}>{fileLabel}: secciones que hemos encontrado</p>
              <ul className={styles.tags}>
                {sectionList.map((id) => (
                  <li key={id}>
                    <Tag variant="mono">
                      {SECTION_LABELS[id]}: {lineCount(sections[id])}{" "}
                      {lineCount(sections[id]) === 1 ? "línea" : "líneas"}
                    </Tag>
                  </li>
                ))}
              </ul>
              {onlyOther ? (
                <p className={styles.muted}>
                  No hemos reconocido títulos de sección: se enviará todo como un solo bloque. Si tu
                  CV usa títulos como «Formación» o «Experiencia», la revisión será más precisa.
                </p>
              ) : null}
              <Button variant="ghost" onClick={reset} disabled={busy || readingCv}>
                Quitar este CV
              </Button>
            </div>
          ) : null}
        </Step>

        {sections && hasText(sections) ? (
          <>
            <Step n={2} title="Sector" note="Cambia lo que se espera de cada sección.">
              <p className={styles.muted}>
                Elige para qué sector quieres revisar el CV: cambia lo que se espera de cada
                sección.
              </p>
              <div className={styles.chips} role="group" aria-label="Sector">
                {industries.map((i) => (
                  <Chip
                    key={i.slug}
                    pressed={i.slug === industrySlug}
                    onClick={() => {
                      userPickedIndustry.current = true;
                      setIndustrySlug(i.slug);
                    }}
                    disabled={busy}
                  >
                    {i.title}
                  </Chip>
                ))}
              </div>
              {industry ? (
                <p className={styles.muted} aria-live="polite">
                  {industry.line}{" "}
                  {industry.live
                    ? "La revisión enlazará a las páginas de nuestra guía."
                    : "Su guía está en preparación: el criterio será general y solo enlazaremos a su portada."}
                </p>
              ) : null}
            </Step>

            <KeyStep
              n={3}
              idPrefix="cv-"
              provider={provider}
              onProvider={setProvider}
              model={models[provider]}
              onModel={(m) => setModels((s) => ({ ...s, [provider]: m }))}
              stored={stored}
              disabled={busy}
              cost={
                <>
                  tu proveedor te factura la llamada según el modelo. Una revisión es una sola
                  petición con un CV; pon un límite de gasto en la consola y borra la clave cuando
                  termines.
                </>
              }
            />

            <Step
              n={4}
              title="Qué se envía"
              note="Tú decides qué secciones salen y ves el texto exacto antes."
            >
              <fieldset className={styles.fieldset} disabled={busy}>
                <legend className={styles.legend}>Secciones que quieres revisar</legend>
                {SECTION_IDS.map((id) => (
                  <Checkbox
                    key={id}
                    checked={include.has(id) && sections[id].length > 0}
                    disabled={sections[id].length === 0 || busy}
                    onChange={(e) => toggle(id, e.target.checked)}
                  >
                    {SECTION_LABELS[id]}
                    {sections[id].length === 0 ? " (no encontrada)" : ""}
                  </Checkbox>
                ))}
              </fieldset>

              <Checkbox
                checked={redact}
                disabled={busy}
                onChange={(e) => setRedact(e.target.checked)}
              >
                Quitar datos personales (nombre, email, teléfono, enlaces, dirección)
              </Checkbox>
              {redact && payload ? (
                <p className={styles.muted} role="status">
                  {describeRemovals(payload.counts)} Es una ayuda, no una garantía: lee la vista
                  previa.
                </p>
              ) : (
                <p className={styles.muted}>
                  Sin este paso, el proveedor recibirá tu CV tal cual, con tus datos de contacto.
                </p>
              )}

              {payload ? (
                <>
                  <div>
                    <p className={styles.previewLabel} id="cv-preview-label">
                      Vista previa: este es el texto exacto que se enviará
                    </p>
                    <pre
                      className={styles.preview}
                      tabIndex={0}
                      aria-labelledby="cv-preview-label"
                      data-testid="cv-preview"
                    >
                      {payload.userText}
                    </pre>
                  </div>
                  <details className={styles.how}>
                    <summary>También enviamos estas instrucciones</summary>
                    <pre
                      className={styles.preview}
                      tabIndex={0}
                      aria-label="Instrucciones para la IA"
                    >
                      {payload.system}
                    </pre>
                  </details>
                  <p className={styles.sendTo}>
                    <strong>Destino:</strong> {providerLabel} (
                    <code>{PROVIDERS[provider].host}</code>), modelo <code>{model}</code>. Va
                    directo desde tu navegador, con tu clave; Path no lo ve.
                  </p>
                </>
              ) : (
                <p className={styles.muted}>Elige un sector para ver el texto que se enviaría.</p>
              )}

              <div className={styles.actions}>
                <Button onClick={() => void send()} disabled={!canSend}>
                  {busy ? "Revisando…" : `Enviar a ${providerLabel} y revisar`}
                </Button>
                {busy ? (
                  <Button variant="secondary" onClick={() => abort.current?.abort()}>
                    Cancelar
                  </Button>
                ) : null}
              </div>
              {!busy && !canSend ? (
                <p className={styles.muted}>
                  {!industry
                    ? "Elige un sector."
                    : sendable.length === 0
                      ? "Marca al menos una sección."
                      : !stored
                        ? `Guarda una clave de ${providerLabel} para enviar.`
                        : null}
                </p>
              ) : null}
              {busy ? (
                <p className={styles.muted} role="status">
                  Esperando la respuesta de {providerLabel}… Puedes cancelar cuando quieras.
                </p>
              ) : null}
              {error ? <Notice tone="alert">{error}</Notice> : null}
            </Step>
          </>
        ) : null}
      </Steps>

      {!sections || !hasText(sections) ? (
        saved && savedIndustry ? (
          <SavedBlock saved={saved} industry={savedIndustry} onForget={forgetSaved} />
        ) : (
          <EmptyState
            title="Aquí aparecerá tu revisión"
            illustration={<EmptyArt kind="saved" />}
            headingLevel="h2"
            headingRef={emptyHeadingRef}
            headingTabIndex={-1}
          >
            <p>
              Sube tu CV y elige un sector: recibirás feedback por secciones (formación,
              experiencia, habilidades, idiomas) con cambios concretos y enlaces a la guía.
            </p>
          </EmptyState>
        )
      ) : null}

      {hasResult && reviewedFor ? (
        <section className={styles.resultPanel} aria-labelledby="cv-result-title">
          <h2 id="cv-result-title" ref={resultHeading} tabIndex={-1} className={styles.resultTitle}>
            Tu revisión: {reviewedFor.title}
          </h2>
          <AiDisclosure />
          {review ? (
            <>
              <ReviewResult review={review} industry={reviewedFor} headingId="cv-result-title" />
              <div className={styles.actions}>
                {isSaved ? (
                  <>
                    <p className={styles.muted} role="status">
                      Guardada en este navegador (solo el feedback, no tu CV).
                    </p>
                    <Button ref={forgetBtnRef} variant="secondary" onClick={forgetSaved}>
                      Borrar copia guardada
                    </Button>
                  </>
                ) : (
                  <Button ref={saveBtnRef} variant="secondary" onClick={save}>
                    Guardar esta revisión en este navegador
                  </Button>
                )}
              </div>
              {!isSaved ? (
                <p className={styles.muted}>
                  Si no la guardas, desaparece al cerrar o recargar la página. Nunca guardamos tu
                  CV.
                </p>
              ) : null}
            </>
          ) : (
            <div className={styles.stack}>
              <Notice tone="alert">
                No he podido convertir la respuesta en tarjetas. Aquí tienes el texto tal cual.
              </Notice>
              <p className={styles.raw}>{rawReply}</p>
            </div>
          )}
        </section>
      ) : null}

      {sections && hasText(sections) && saved && savedIndustry && !hasResult ? (
        <SavedBlock saved={saved} industry={savedIndustry} onForget={forgetSaved} />
      ) : null}
    </div>
  );
}

/** A review kept from an earlier visit, with its date and a way to delete it. */
function SavedBlock({
  saved,
  industry,
  onForget,
}: {
  saved: SavedReview;
  industry: IndustryOption;
  onForget: () => void;
}) {
  const date = new Date(saved.savedAt).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <section className={styles.resultPanel} aria-labelledby="cv-saved-title">
      <h2 id="cv-saved-title" className={styles.resultTitle}>
        Tu última revisión guardada: {industry.title}
      </h2>
      <p className={styles.muted}>
        Guardada el {date} en este navegador. Solo el feedback, no tu CV.
      </p>
      <ReviewResult review={saved.review} industry={industry} headingId="cv-saved-title" />
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onForget}>
          Borrar copia guardada
        </Button>
      </div>
    </section>
  );
}
