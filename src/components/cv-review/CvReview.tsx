"use client";

import Link from "next/link";
import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { resolveIndustryMeta } from "../../../content/catalog-meta";
import { AiDisclosure } from "@/components/byok/AiDisclosure";
import { Icon } from "@/components/icons";
import { useTrackedApplications } from "@/components/tracker/useTrackedApplications";
import {
  focusElement,
  useDismissFocus,
  useFocusOnTransition,
  useReturnFocus,
} from "@/lib/a11y/focus";
import { PROVIDERS } from "@/lib/byok/providers";
import { ByokError, type ProviderId } from "@/lib/byok/types";
import { useStoredKey } from "@/lib/byok/use-key";
import { mapWasmError } from "@/lib/cv-wasm-errors";
import {
  formatApplicationRoleLabel,
  type CvReviewUrlParams,
} from "@/lib/cv-review/application-link";
import type { ExportReviewInput } from "@/lib/cv-review/export";
import type { IndustryOption } from "@/lib/cv-review/industries";
import type { Review } from "@/lib/cv-review/review";
import {
  addSavedReview,
  clearSavedReviews,
  createSavedId,
  MAX_FIRM_LABEL,
  MAX_ROLE_LABEL,
  MAX_SAVED_REVIEWS,
  removeSavedReview,
  updateSavedReviewLink,
  writeSavedReviews,
  type SavedReview,
} from "@/lib/cv-review/saved";
import {
  cvFileKind,
  hasText,
  MAX_JOB_DESCRIPTION_CHARS,
  SECTION_IDS,
  SECTION_LABELS,
  sectionsToSend,
  type CvSections,
  type SectionId,
} from "@/lib/cv-review/sections";
import type { TrackedApplicationSummary } from "@/lib/tracker/tracked-applications";
import { STAGE_LABELS } from "@/lib/tracker/types";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Checkbox, Field, Input } from "@/components/ui/Form";
import { announce } from "@/components/ui/LiveRegion";
import { Notice } from "@/components/ui/Notice";
import { ROUTES } from "@/components/ui/site-data";
import { Tag } from "@/components/ui/Tag";
import { toast } from "@/components/ui/Toast";
import { useDynamicModule, type DynamicModuleState } from "@/components/ui/useDynamicModule";
import { CvDrop } from "@/components/match/CvDrop";
import { Step, Steps } from "@/components/tool-steps/Steps";
import { CvIndustryParamSync } from "./CvReviewFromParams";
import { useSavedReviews } from "./useSavedReviews";
import styles from "./cv-review.module.css";

const MAX_CV_BYTES = 5 * 1024 * 1024;
const MAX_PASTE_CHARS = 60_000;

const loadKeyStep = () => import("@/components/byok/KeyStep").then((m) => m.KeyStep);
const loadPayloadModule = () =>
  Promise.all([import("@/lib/cv-review/payload"), import("@/lib/cv-review/redact")]).then(
    ([payloadMod, redactMod]) => ({
      buildPayload: payloadMod.buildPayload,
      describeRemovals: redactMod.describeRemovals,
    }),
  );
const loadReviewResult = () => import("./ReviewResult").then((m) => m.ReviewResult);
const loadChat = () => import("@/lib/byok/chat");
const loadReviewParser = () => import("@/lib/cv-review/review");
const loadExport = () => import("@/lib/cv-review/export");

type PayloadModule = Awaited<ReturnType<typeof loadPayloadModule>>;
type ReviewResultComponent = Awaited<ReturnType<typeof loadReviewResult>>;

type Status = { tone: "status" | "alert"; text: string } | null;

function describe(e: unknown): string {
  if (e instanceof ByokError) return e.message;
  return "No nos ha llegado respuesta del proveedor. Revisa tu conexión y vuelve a enviar.";
}

function lineCount(text: string): number {
  return text ? text.split("\n").length : 0;
}

function shortDateEs(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
  });
}

/**
 * Dynamically imports the Markdown formatter and copies the formatted review to the clipboard.
 * Returns `false` without throwing if the clipboard API is unavailable or the chunk import fails.
 */
export async function copyReviewMarkdown(
  input: ExportReviewInput,
  loadExportModule: () => Promise<typeof import("@/lib/cv-review/export")> = loadExport,
): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    toast("Tu navegador no permite copiar automáticamente. Usa «Descargar (.md)».");
    return false;
  }
  try {
    const { formatReviewMarkdown } = await loadExportModule();
    const markdown = formatReviewMarkdown(input);
    await navigator.clipboard.writeText(markdown);
    toast("Revisión copiada al portapapeles");
    return true;
  } catch {
    toast("No se ha podido copiar al portapapeles. Prueba con «Descargar (.md)».");
    return false;
  }
}

/**
 * Dynamically imports the Markdown formatter and triggers a `.md` download.
 * Returns `false` without throwing if the chunk import or download fails.
 */
export async function downloadReviewMarkdown(
  input: ExportReviewInput,
  industrySlug: string,
  loadExportModule: () => Promise<typeof import("@/lib/cv-review/export")> = loadExport,
): Promise<boolean> {
  try {
    const { formatReviewMarkdown, reviewFilename } = await loadExportModule();
    const markdown = formatReviewMarkdown(input);
    const filename = reviewFilename(industrySlug, input.roleLabel, input.savedAt);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast("Revisión descargada en Markdown");
    return true;
  } catch {
    toast("No se ha podido descargar el archivo.");
    return false;
  }
}

export function PayloadPreviewFallback({
  status,
  onRetry,
}: {
  status: DynamicModuleState<PayloadModule>["status"];
  onRetry: () => void;
}) {
  if (status === "error") {
    return (
      <div className={styles.stack}>
        <Notice tone="alert">
          No se ha podido preparar la vista previa del envío. Revisa tu conexión e inténtalo de
          nuevo.
        </Notice>
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }
  return (
    <p className={styles.muted} role="status">
      Preparando la vista previa del envío...
    </p>
  );
}

export function ReviewResultSlot({
  module,
  review,
  industry,
  headingId,
}: {
  module: DynamicModuleState<ReviewResultComponent>;
  review: Review;
  industry: IndustryOption;
  headingId: string;
}) {
  if (module.value) {
    const LoadedReviewResult = module.value;
    return <LoadedReviewResult review={review} industry={industry} headingId={headingId} />;
  }
  if (module.status === "error") {
    return (
      <div className={styles.stack}>
        <Notice tone="alert">
          No se ha podido cargar el resultado de la revisión. Revisa tu conexión e inténtalo de
          nuevo.
        </Notice>
        <div className={styles.actions}>
          <Button variant="secondary" onClick={module.retry}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }
  return (
    <p className={styles.muted} role="status">
      Cargando resultado de la revisión...
    </p>
  );
}

/**
 * CV -> sections (read in this tab by the Rust engine) -> one request to the provider the user
 * picked, with their own key. Nothing is stored unless the user presses "Guardar": then only
 * the feedback, sector, optional short role label, and date are kept, never the CV or offer text.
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
  const appPickerId = useId();
  const resultLinkId = useId();
  const roleId = useId();
  const jobDescId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const roleInputRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const savedHeadingRef = useRef<HTMLHeadingElement>(null);
  const emptyHeadingRef = useRef<HTMLHeadingElement>(null);
  const saveBtnRef = useRef<HTMLButtonElement>(null);
  const forgetBtnRef = useRef<HTMLButtonElement>(null);
  const openSavedByUserRef = useRef(false);

  const [sections, setSections] = useState<CvSections | null>(null);
  const [fileLabel, setFileLabel] = useState("");
  const [paste, setPaste] = useState("");
  const [status, setStatus] = useState<Status>(null);
  const [readingCv, setReadingCv] = useState(false);

  const validInitialIndustry =
    initialIndustry && industries.some((i) => i.slug === initialIndustry) ? initialIndustry : null;
  const [industrySlug, setIndustrySlug] = useState<string | null>(validInitialIndustry);
  const [roleLabel, setRoleLabel] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [offerOpen, setOfferOpen] = useState(false);
  const [linkedApp, setLinkedApp] = useState<{ id: string; firmLabel: string } | null>(null);
  const [urlApplicationId, setUrlApplicationId] = useState<string | null>(null);
  const userPickedIndustry = useRef(false);
  const userEditedRole = useRef(false);
  const userChangedLink = useRef(false);
  const userToggledOffer = useRef(false);
  const handleUrlParams = useCallback((params: CvReviewUrlParams) => {
    if (params.applicationId) {
      setUrlApplicationId(params.applicationId);
      if (!userChangedLink.current) {
        setLinkedApp({
          id: params.applicationId,
          firmLabel: params.firmLabel ?? "",
        });
      }
    }
    if (params.industrySlug && !userPickedIndustry.current) {
      setIndustrySlug(params.industrySlug);
    }
    if (params.roleLabel && !userEditedRole.current) {
      setRoleLabel(params.roleLabel);
    }
    if ((params.roleLabel || params.applicationId) && !userToggledOffer.current) {
      setOfferOpen(true);
    }
  }, []);
  const [include, setInclude] = useState<ReadonlySet<SectionId>>(new Set());
  const [redact, setRedact] = useState(true);

  const { items: trackedApps } = useTrackedApplications();
  const trackedById = useMemo(
    () => new Map(trackedApps.map((app) => [app.id, app])),
    [trackedApps],
  );
  const resolvedLinkedApp = useMemo(() => {
    if (!linkedApp) return null;
    const live = trackedById.get(linkedApp.id);
    const firmLabel = (linkedApp.firmLabel || live?.firm || "").slice(0, MAX_FIRM_LABEL);
    return { id: linkedApp.id, firmLabel };
  }, [linkedApp, trackedById]);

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
  const [reviewedRoleLabel, setReviewedRoleLabel] = useState("");
  const [reviewedAppLink, setReviewedAppLink] = useState<{ id: string; firmLabel: string } | null>(
    null,
  );
  const [currentSavedId, setCurrentSavedId] = useState<string | null>(null);
  const storedSavedList = useSavedReviews();
  const [savedOverride, setSavedOverride] = useState<SavedReview[] | undefined>(undefined);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(null);
  const savedList = savedOverride === undefined ? storedSavedList : savedOverride;

  // Leaving the page cancels a request in flight.
  useEffect(() => () => abort.current?.abort(), []);

  const industryBySlug = useMemo(
    () => new Map(industries.map((item) => [item.slug, item])),
    [industries],
  );
  const industry = industrySlug ? (industryBySlug.get(industrySlug) ?? null) : null;

  const validSavedList = useMemo(
    () => savedList.filter((item) => industryBySlug.has(item.industry)),
    [savedList, industryBySlug],
  );
  const activeSaved = useMemo(() => {
    if (validSavedList.length === 0) return null;
    if (selectedSavedId) {
      const found = validSavedList.find((item) => item.id === selectedSavedId);
      if (found) return found;
    }
    if (urlApplicationId) {
      const matched = validSavedList.find((item) => item.applicationId === urlApplicationId);
      if (matched) return matched;
    }
    return validSavedList[0] ?? null;
  }, [validSavedList, selectedSavedId, urlApplicationId]);
  const activeSavedIndustry = activeSaved
    ? (industryBySlug.get(activeSaved.industry) ?? null)
    : null;

  const hasCvText = Boolean(sections && hasText(sections));
  // Lazy-load KeyStep only after CV text is loaded (Step 3 is hidden until then).
  const keyStepModule = useDynamicModule(loadKeyStep, {
    enabled: hasCvText,
  });
  // Lazy-load payload builder + PII redaction only after CV text is loaded and a sector is chosen.
  const payloadModule = useDynamicModule(loadPayloadModule, {
    enabled: Boolean(hasCvText && industry),
  });
  // Lazy-load ReviewResult only when displaying an active or saved review.
  const reviewResultModule = useDynamicModule(loadReviewResult, {
    enabled: Boolean(review || (activeSaved && activeSavedIndustry)),
  });

  const payload = useMemo(
    () =>
      sections && industry && payloadModule.value
        ? payloadModule.value.buildPayload({ sections, include, redact, industry, jobDescription })
        : null,
    [sections, industry, include, redact, jobDescription, payloadModule.value],
  );
  const sendable = sections ? sectionsToSend(sections, include) : [];
  const canSend = Boolean(payload && sendable.length > 0 && stored && !busy);

  function reset() {
    markCvCleared();
    abort.current?.abort();
    setSections(null);
    setFileLabel("");
    setPaste("");
    setStatus(null);
    setInclude(new Set());
    setReview(null);
    setRawReply(null);
    setCurrentSavedId(null);
    setError(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function load(next: CvSections, label: string) {
    setSections(next);
    setFileLabel(label);
    setInclude(new Set(SECTION_IDS.filter((id) => next[id].length > 0)));
    setReview(null);
    setRawReply(null);
    setCurrentSavedId(null);
    setError(null);
    setStatus(
      hasText(next)
        ? { tone: "status", text: "Hemos leído tu CV. No se ha enviado nada." }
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
    setCurrentSavedId(null);
    setBusy(true);
    const controller = new AbortController();
    abort.current = controller;
    const roleSnapshot = roleLabel.trim().slice(0, MAX_ROLE_LABEL);
    const linkSnapshot = resolvedLinkedApp;
    try {
      let streamChat: Awaited<ReturnType<typeof loadChat>>["streamChat"];
      let parseReview: Awaited<ReturnType<typeof loadReviewParser>>["parseReview"];
      try {
        const [chatMod, reviewMod] = await Promise.all([loadChat(), loadReviewParser()]);
        streamChat = chatMod.streamChat;
        parseReview = reviewMod.parseReview;
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "No se ha podido cargar el módulo de revisión. Revisa tu conexión e inténtalo de nuevo.",
          );
        }
        return;
      }
      if (controller.signal.aborted) return;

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
      setReviewedRoleLabel(roleSnapshot);
      setReviewedAppLink(linkSnapshot);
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

  const hasCv = Boolean(sections && hasText(sections));
  const { markDismissed: markCvCleared } = useDismissFocus(hasCv, fileInput);

  const hasJobOffer = jobDescription.length > 0 || roleLabel.length > 0;
  const { markDismissed: markJobOfferCleared } = useDismissFocus(hasJobOffer, roleInputRef);

  // Move focus to the result heading once it exists, so screen-reader users land on it.
  const hasResult = Boolean(review || rawReply);
  useFocusOnTransition(hasResult, resultHeading, { enabled: hasResult });

  const isSaved = Boolean(currentSavedId && savedList.some((item) => item.id === currentSavedId));
  useFocusOnTransition(isSaved, isSaved ? forgetBtnRef : saveBtnRef, { enabled: hasResult });

  const hasSavedBlock = Boolean(activeSaved && activeSavedIndustry && !hasResult);
  useReturnFocus(hasSavedBlock, emptyHeadingRef, resultHeading, {
    initialFocusRef: savedHeadingRef,
    onOpenFocus: (el) => {
      if (!openSavedByUserRef.current) return;
      openSavedByUserRef.current = false;
      focusElement(el, { preventScroll: true });
    },
    getFallback: () => pageRef.current,
  });

  function selectTrackedApplication(appId: string) {
    userChangedLink.current = true;
    if (!appId) {
      const prevFirm = resolvedLinkedApp?.firmLabel;
      setLinkedApp(null);
      announce(
        prevFirm
          ? `Candidatura de ${prevFirm} desvinculada.`
          : "Vínculo con la candidatura quitado.",
        "polite",
      );
      return;
    }
    const app = trackedById.get(appId);
    if (!app) return;
    setLinkedApp({ id: app.id, firmLabel: app.firm.slice(0, MAX_FIRM_LABEL) });
    const mappedIndustry = app.industry ? resolveIndustryMeta(app.industry)?.slug : undefined;
    if (mappedIndustry && industryBySlug.has(mappedIndustry)) {
      userPickedIndustry.current = true;
      setIndustrySlug(mappedIndustry);
    }
    const nextRole = formatApplicationRoleLabel(app.firm, app.role);
    if (nextRole) {
      userEditedRole.current = true;
      setRoleLabel(nextRole);
    }
    userToggledOffer.current = true;
    setOfferOpen(true);
    announce(`Candidatura vinculada: ${app.firm}.`, "polite");
  }

  function changeResultLink(appId: string) {
    if (!appId) {
      const prevFirm = reviewedAppLink?.firmLabel;
      setReviewedAppLink(null);
      if (isSaved && currentSavedId) {
        const nextList = updateSavedReviewLink(savedList, currentSavedId, null);
        if (writeSavedReviews(nextList)) setSavedOverride(nextList);
      }
      announce(
        prevFirm
          ? `Revisión desvinculada de ${prevFirm}.`
          : "Revisión desvinculada de la candidatura.",
        "polite",
      );
      return;
    }
    const app = trackedById.get(appId);
    if (!app) return;
    const nextLink = { id: app.id, firmLabel: app.firm.slice(0, MAX_FIRM_LABEL) };
    setReviewedAppLink(nextLink);
    if (isSaved && currentSavedId) {
      const nextList = updateSavedReviewLink(savedList, currentSavedId, {
        applicationId: nextLink.id,
        firmLabel: nextLink.firmLabel,
      });
      if (writeSavedReviews(nextList)) setSavedOverride(nextList);
    }
    announce(`Revisión vinculada a ${app.firm}.`, "polite");
  }

  function changeSavedLink(savedId: string, appId: string) {
    setSelectedSavedId(savedId);
    if (!appId) {
      const existing = savedList.find((item) => item.id === savedId);
      const nextList = updateSavedReviewLink(savedList, savedId, null);
      if (writeSavedReviews(nextList)) setSavedOverride(nextList);
      announce(
        existing?.firmLabel
          ? `Revisión desvinculada de ${existing.firmLabel}.`
          : "Revisión desvinculada de la candidatura.",
        "polite",
      );
      return;
    }
    const app = trackedById.get(appId);
    if (!app) return;
    const nextList = updateSavedReviewLink(savedList, savedId, {
      applicationId: app.id,
      firmLabel: app.firm,
    });
    if (writeSavedReviews(nextList)) setSavedOverride(nextList);
    announce(`Revisión vinculada a ${app.firm}.`, "polite");
  }

  function save() {
    if (!review || !reviewedFor) return;
    const trimmedRole = reviewedRoleLabel.trim().slice(0, MAX_ROLE_LABEL);
    const nextEntry: SavedReview = {
      id: createSavedId(),
      industry: reviewedFor.slug,
      savedAt: new Date().toISOString(),
      review,
      ...(trimmedRole ? { roleLabel: trimmedRole } : {}),
      ...(reviewedAppLink
        ? {
            applicationId: reviewedAppLink.id,
            ...(reviewedAppLink.firmLabel ? { firmLabel: reviewedAppLink.firmLabel } : {}),
          }
        : {}),
    };
    const nextList = addSavedReview(savedList, nextEntry);
    if (writeSavedReviews(nextList)) {
      setSavedOverride(nextList);
      setCurrentSavedId(nextEntry.id);
      setSelectedSavedId(nextEntry.id);
      toast(
        savedList.length >= MAX_SAVED_REVIEWS
          ? `Revisión guardada (se mantienen las ${MAX_SAVED_REVIEWS} más recientes)`
          : "Revisión guardada",
      );
    } else {
      toast("Tu navegador no deja guardar. La revisión sigue aquí hasta que cierres la página.");
    }
  }

  function forgetSavedById(id: string) {
    const nextList = removeSavedReview(savedList, id);
    writeSavedReviews(nextList);
    setSavedOverride(nextList);
    if (currentSavedId === id) setCurrentSavedId(null);
    if (selectedSavedId === id) setSelectedSavedId(nextList[0]?.id ?? null);
    toast("Revisión borrada");
  }

  function forgetAllSaved() {
    clearSavedReviews();
    setSavedOverride([]);
    setCurrentSavedId(null);
    setSelectedSavedId(null);
    toast("Todas las revisiones guardadas se han borrado");
  }

  const sectionList = sections ? SECTION_IDS.filter((id) => sections[id].length > 0) : [];
  const onlyOther = sections && sectionList.length === 1 && sectionList[0] === "other";
  const providerLabel = PROVIDERS[provider].label;

  return (
    <div className={styles.page} ref={pageRef} tabIndex={-1}>
      {syncFromUrl ? (
        <Suspense fallback={null}>
          <CvIndustryParamSync industries={industries} onResolve={handleUrlParams} />
        </Suspense>
      ) : null}
      {!hasResult ? <AiDisclosure /> : null}
      {resolvedLinkedApp &&
      (!sections || !hasText(sections)) &&
      activeSaved?.applicationId !== resolvedLinkedApp.id ? (
        <div className={styles.linkedBar} data-testid="linked-application-banner">
          <span className={styles.linkedChip}>
            <Icon name="link" size={14} />
            <span>
              Candidatura vinculada:{" "}
              <strong>{resolvedLinkedApp.firmLabel || "Candidatura guardada"}</strong>
            </span>
          </span>
          <div className={styles.linkedActions}>
            <Link href={ROUTES.tracker} className={styles.trackerBackLink}>
              Ver candidaturas
            </Link>
            <Button
              variant="ghost"
              disabled={busy}
              aria-label={
                resolvedLinkedApp.firmLabel
                  ? `Desvincular candidatura de ${resolvedLinkedApp.firmLabel}`
                  : "Desvincular candidatura"
              }
              onClick={() => selectTrackedApplication("")}
            >
              Desvincular
            </Button>
          </div>
        </div>
      ) : null}
      <Steps label="Pasos de la revisión del CV">
        <Step n={1} title="Tu CV" note="Sube un PDF, DOCX o TXT, o pega el texto.">
          <p className={styles.privacy}>
            <strong>Tu CV se lee en este navegador y no se sube a Path.</strong> Solo sale de tu
            dispositivo cuando pulsas «Enviar», directo al proveedor de IA que elijas.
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
              Leyendo tu CV…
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
              <p className={styles.muted}>Elige para qué sector quieres revisar el CV.</p>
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
              <div className={styles.appLinkBlock}>
                {resolvedLinkedApp ? (
                  <div className={styles.linkedBar} data-testid="linked-application-chip">
                    <span className={styles.linkedChip}>
                      <Icon name="link" size={14} />
                      <span>
                        Candidatura vinculada:{" "}
                        <strong>{resolvedLinkedApp.firmLabel || "Candidatura guardada"}</strong>
                      </span>
                    </span>
                    <div className={styles.linkedActions}>
                      <Link href={ROUTES.tracker} className={styles.trackerBackLink}>
                        Ver candidaturas
                      </Link>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        aria-label={
                          resolvedLinkedApp.firmLabel
                            ? `Desvincular candidatura de ${resolvedLinkedApp.firmLabel}`
                            : "Desvincular candidatura"
                        }
                        onClick={() => selectTrackedApplication("")}
                      >
                        Desvincular
                      </Button>
                    </div>
                  </div>
                ) : null}
                {trackedApps.length > 0 ? (
                  <Field
                    id={appPickerId}
                    label="Vincular a una candidatura (opcional)"
                    hint="Rellena el sector y el puesto automáticamente para abrir esta revisión luego desde Candidaturas."
                  >
                    <select
                      id={appPickerId}
                      className={styles.select}
                      value={
                        resolvedLinkedApp && trackedById.has(resolvedLinkedApp.id)
                          ? resolvedLinkedApp.id
                          : ""
                      }
                      disabled={busy}
                      onChange={(e) => selectTrackedApplication(e.target.value)}
                    >
                      <option value="">Sin vincular</option>
                      {trackedApps.map((app) => (
                        <option key={app.id} value={app.id}>
                          {app.firm}
                          {app.role ? ` (${app.role})` : ""}, {STAGE_LABELS[app.stage]}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : (
                  <p className={styles.muted}>
                    ¿Llevas tus procesos en Path?{" "}
                    <Link href={ROUTES.tracker} className={styles.trackerBackLink}>
                      Añade candidaturas
                    </Link>{" "}
                    para vincular cada revisión a su empresa.
                  </p>
                )}
              </div>
              <details
                className={styles.how}
                open={offerOpen}
                onToggle={(e) => {
                  userToggledOffer.current = true;
                  setOfferOpen(e.currentTarget.open);
                }}
              >
                <summary>¿Quieres ajustarlo a una oferta concreta? (opcional)</summary>
                <div className={styles.jobBox}>
                  <Field
                    id={roleId}
                    label="Nombre del puesto (opcional)"
                    hint="Solo sirve para etiquetar la revisión si la guardas o la exportas."
                  >
                    <Input
                      ref={roleInputRef}
                      id={roleId}
                      type="text"
                      maxLength={MAX_ROLE_LABEL}
                      placeholder="Ej. Analista junior de estrategia"
                      value={roleLabel}
                      disabled={busy}
                      onChange={(e) => {
                        userEditedRole.current = true;
                        setRoleLabel(e.target.value);
                      }}
                    />
                  </Field>
                  <Field
                    id={jobDescId}
                    label="Descripción de la oferta (opcional)"
                    hint={`Pega los requisitos y funciones del puesto. Si la dejas vacía, haremos una revisión general del sector (máx. ${MAX_JOB_DESCRIPTION_CHARS.toLocaleString("es-ES")} caracteres).`}
                  >
                    <textarea
                      id={jobDescId}
                      className={styles.textarea}
                      rows={6}
                      maxLength={MAX_JOB_DESCRIPTION_CHARS}
                      placeholder="Pega aquí los requisitos, responsabilidades o tecnologías de la oferta…"
                      value={jobDescription}
                      disabled={busy}
                      aria-describedby={`${jobDescId}-hint`}
                      onChange={(e) => setJobDescription(e.target.value)}
                    />
                  </Field>
                  {jobDescription.length > 0 || roleLabel.length > 0 ? (
                    <div className={styles.jobMeta}>
                      <span className={styles.muted} aria-live="polite">
                        {jobDescription.length.toLocaleString("es-ES")} /{" "}
                        {MAX_JOB_DESCRIPTION_CHARS.toLocaleString("es-ES")} caracteres
                      </span>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => {
                          markJobOfferCleared();
                          setRoleLabel("");
                          setJobDescription("");
                        }}
                      >
                        Limpiar oferta
                      </Button>
                    </div>
                  ) : null}
                </div>
              </details>
            </Step>

            {keyStepModule.value ? (
              <keyStepModule.value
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
            ) : keyStepModule.status === "error" ? (
              <Step n={3} title="Tu clave de IA" note="Se guarda solo en este navegador.">
                <div className={styles.stack}>
                  <Notice tone="alert">
                    No se ha podido cargar la configuración de clave. Revisa tu conexión e inténtalo
                    de nuevo.
                  </Notice>
                  <div className={styles.actions}>
                    <Button variant="secondary" onClick={keyStepModule.retry}>
                      Reintentar
                    </Button>
                  </div>
                </div>
              </Step>
            ) : (
              <Step n={3} title="Tu clave de IA" note="Se guarda solo en este navegador.">
                <p className={styles.muted} role="status">
                  Cargando configuración de clave...
                </p>
              </Step>
            )}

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
              {redact && payload && payloadModule.value ? (
                <p className={styles.muted} role="status">
                  {payloadModule.value.describeRemovals(payload.counts)} Es una ayuda, no una
                  garantía: lee la vista previa.
                </p>
              ) : !redact ? (
                <p className={styles.muted}>
                  Sin este paso, el proveedor recibirá tu CV tal cual, con tus datos de contacto.
                </p>
              ) : null}

              {payload ? (
                <>
                  <div>
                    <p className={styles.previewLabel} id="cv-preview-label">
                      Vista previa: este es el texto exacto que se enviará
                    </p>
                    <pre
                      className={styles.preview}
                      tabIndex={0}
                      role="region"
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
                      role="region"
                      aria-label="Instrucciones para la IA"
                    >
                      {payload.system}
                    </pre>
                  </details>
                  <p className={styles.sendTo}>
                    <strong>Destino:</strong> {providerLabel} (
                    <code>{PROVIDERS[provider].host}</code>), modelo <code>{model}</code>. Se envía
                    con tu clave; Path no lo ve.
                  </p>
                </>
              ) : industry ? (
                <PayloadPreviewFallback
                  status={payloadModule.status}
                  onRetry={payloadModule.retry}
                />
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
        activeSaved && activeSavedIndustry ? (
          <SavedBlock
            savedList={validSavedList}
            active={activeSaved}
            industry={activeSavedIndustry}
            industryBySlug={industryBySlug}
            headingRef={savedHeadingRef}
            reviewResultModule={reviewResultModule}
            trackedApps={trackedApps}
            trackedById={trackedById}
            onSelect={setSelectedSavedId}
            onLinkChange={changeSavedLink}
            onForget={forgetSavedById}
            onForgetAll={forgetAllSaved}
          />
        ) : (
          <EmptyState
            title="Aquí aparecerá tu revisión"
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
            Tu revisión:{" "}
            {reviewedRoleLabel ? `${reviewedRoleLabel} (${reviewedFor.title})` : reviewedFor.title}
          </h2>
          <AiDisclosure />
          {review ? (
            <>
              <ReviewResultSlot
                module={reviewResultModule}
                review={review}
                industry={reviewedFor}
                headingId="cv-result-title"
              />
              <div className={styles.linkPanel}>
                {reviewedAppLink ? (
                  <div className={styles.linkedBar} data-testid="result-linked-chip">
                    <span className={styles.linkedChip}>
                      <Icon name="link" size={14} />
                      <span>
                        Candidatura vinculada:{" "}
                        <strong>
                          {reviewedAppLink.firmLabel ||
                            trackedById.get(reviewedAppLink.id)?.firm ||
                            "Candidatura guardada"}
                        </strong>
                      </span>
                    </span>
                    <div className={styles.linkedActions}>
                      <Link href={ROUTES.tracker} className={styles.trackerBackLink}>
                        Ver candidaturas
                      </Link>
                      <Button
                        variant="ghost"
                        aria-label={
                          reviewedAppLink.firmLabel
                            ? `Desvincular revisión de ${reviewedAppLink.firmLabel}`
                            : "Desvincular revisión de la candidatura"
                        }
                        onClick={() => changeResultLink("")}
                      >
                        Desvincular
                      </Button>
                    </div>
                  </div>
                ) : trackedApps.length > 0 ? (
                  <Field
                    id={resultLinkId}
                    label="Vincular esta revisión a una candidatura"
                    hint={
                      isSaved
                        ? "Se actualiza al instante en este navegador y aparecerá en Candidaturas."
                        : "Se guardará vinculada cuando pulses «Guardar esta revisión»."
                    }
                  >
                    <select
                      id={resultLinkId}
                      className={styles.select}
                      value=""
                      onChange={(e) => changeResultLink(e.target.value)}
                    >
                      <option value="">Elige una candidatura…</option>
                      {trackedApps.map((app) => (
                        <option key={app.id} value={app.id}>
                          {app.firm}
                          {app.role ? ` (${app.role})` : ""}, {STAGE_LABELS[app.stage]}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}
              </div>
              <div className={styles.actions}>
                <Button
                  variant="secondary"
                  onClick={() =>
                    void copyReviewMarkdown({
                      review,
                      industryTitle: reviewedFor.title,
                      roleLabel: reviewedRoleLabel || undefined,
                      savedAt: new Date().toISOString(),
                    })
                  }
                >
                  Copiar revisión
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    void downloadReviewMarkdown(
                      {
                        review,
                        industryTitle: reviewedFor.title,
                        roleLabel: reviewedRoleLabel || undefined,
                        savedAt: new Date().toISOString(),
                      },
                      reviewedFor.slug,
                    )
                  }
                >
                  Descargar (.md)
                </Button>
                {isSaved && currentSavedId ? (
                  <>
                    <Button
                      ref={forgetBtnRef}
                      variant="secondary"
                      onClick={() => forgetSavedById(currentSavedId)}
                    >
                      Borrar copia guardada
                    </Button>
                    {validSavedList.length > 1 ? (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          openSavedByUserRef.current = true;
                          setSelectedSavedId(currentSavedId);
                          setReview(null);
                          setRawReply(null);
                        }}
                      >
                        Ver historial ({validSavedList.length})
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <Button ref={saveBtnRef} variant="secondary" onClick={save}>
                    Guardar esta revisión
                  </Button>
                )}
              </div>
              {isSaved ? (
                <p className={styles.muted} role="status">
                  Guardada (sin tu CV ni la oferta).
                </p>
              ) : (
                <p className={styles.muted}>
                  Si no la guardas, desaparece al cerrar la página; nunca guardamos tu CV ni la
                  oferta.
                </p>
              )}
            </>
          ) : (
            <div className={styles.stack}>
              <Notice tone="alert">
                No hemos podido convertir la respuesta en tarjetas. Aquí tienes el texto tal cual.
              </Notice>
              <p className={styles.raw}>{rawReply}</p>
            </div>
          )}
        </section>
      ) : null}

      {sections && hasText(sections) && activeSaved && activeSavedIndustry && !hasResult ? (
        <SavedBlock
          savedList={validSavedList}
          active={activeSaved}
          industry={activeSavedIndustry}
          industryBySlug={industryBySlug}
          headingRef={savedHeadingRef}
          reviewResultModule={reviewResultModule}
          trackedApps={trackedApps}
          trackedById={trackedById}
          onSelect={setSelectedSavedId}
          onLinkChange={changeSavedLink}
          onForget={forgetSavedById}
          onForgetAll={forgetAllSaved}
        />
      ) : null}
    </div>
  );
}

/** Saved review history kept in this browser, with switcher, export, and delete controls. */
function SavedBlock({
  savedList,
  active,
  industry,
  industryBySlug,
  headingRef,
  reviewResultModule,
  trackedApps,
  trackedById,
  onSelect,
  onLinkChange,
  onForget,
  onForgetAll,
}: {
  savedList: readonly SavedReview[];
  active: SavedReview;
  industry: IndustryOption;
  industryBySlug: ReadonlyMap<string, IndustryOption>;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  reviewResultModule: DynamicModuleState<ReviewResultComponent>;
  trackedApps: readonly TrackedApplicationSummary[];
  trackedById: ReadonlyMap<string, TrackedApplicationSummary>;
  onSelect: (id: string) => void;
  onLinkChange: (savedId: string, applicationId: string) => void;
  onForget: (id: string) => void;
  onForgetAll: () => void;
}) {
  const [confirmingForgetAll, setConfirmingForgetAll] = useState(false);
  const forgetAllTriggerRef = useRef<HTMLButtonElement>(null);
  const forgetAllConfirmRef = useRef<HTMLDivElement>(null);
  const shouldReturnForgetAllFocusRef = useRef(false);
  const savedLinkId = useId();

  const isConfirmingForgetAll = confirmingForgetAll && savedList.length > 1;
  const isLatest = active.id === savedList[0]?.id;

  useReturnFocus(isConfirmingForgetAll, forgetAllTriggerRef, undefined, {
    initialFocusRef: forgetAllConfirmRef,
    shouldReturnFocus: () => shouldReturnForgetAllFocusRef.current,
  });
  const date = new Date(active.savedAt).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const titleLabel = active.roleLabel ? `${active.roleLabel} (${industry.title})` : industry.title;
  const linkedLiveApp = active.applicationId ? trackedById.get(active.applicationId) : undefined;
  const linkedFirmDisplay = active.applicationId
    ? (linkedLiveApp?.firm ?? active.firmLabel ?? "Candidatura guardada")
    : null;
  const exportInput: ExportReviewInput = {
    review: active.review,
    industryTitle: industry.title,
    roleLabel: active.roleLabel,
    savedAt: active.savedAt,
  };

  function cancelForgetAll() {
    shouldReturnForgetAllFocusRef.current = true;
    setConfirmingForgetAll(false);
  }

  function resetForgetAll() {
    shouldReturnForgetAllFocusRef.current = false;
    setConfirmingForgetAll(false);
  }

  return (
    <section className={styles.resultPanel} aria-labelledby="cv-saved-title">
      {savedList.length > 1 ? (
        <div className={styles.history}>
          <p className={styles.historyTitle}>
            Revisiones guardadas ({savedList.length}/{MAX_SAVED_REVIEWS})
          </p>
          <div className={styles.chips} role="group" aria-label="Revisiones guardadas">
            {savedList.map((item) => {
              const ind = industryBySlug.get(item.industry);
              const baseLabel = item.roleLabel
                ? `${item.roleLabel} (${ind?.title ?? item.industry})`
                : (ind?.title ?? item.industry);
              return (
                <Chip
                  key={item.id}
                  pressed={item.id === active.id}
                  onClick={() => {
                    resetForgetAll();
                    onSelect(item.id);
                  }}
                >
                  {baseLabel} ({shortDateEs(item.savedAt)})
                </Chip>
              );
            })}
          </div>
        </div>
      ) : null}
      <h2 id="cv-saved-title" ref={headingRef} tabIndex={-1} className={styles.resultTitle}>
        {isLatest ? "Tu última revisión guardada" : "Revisión guardada"}: {titleLabel}
      </h2>
      <p className={styles.muted}>Guardada el {date} (sin tu CV ni la oferta).</p>
      <div className={styles.linkPanel}>
        {active.applicationId && linkedFirmDisplay ? (
          <div className={styles.linkedBar} data-testid="saved-linked-chip">
            <span className={styles.linkedChip}>
              <Icon name="link" size={14} />
              <span>
                Candidatura vinculada: <strong>{linkedFirmDisplay}</strong>
              </span>
            </span>
            <div className={styles.linkedActions}>
              <Link href={ROUTES.tracker} className={styles.trackerBackLink}>
                Ver candidaturas
              </Link>
              <Button
                variant="ghost"
                aria-label={`Desvincular revisión de ${linkedFirmDisplay}`}
                onClick={() => onLinkChange(active.id, "")}
              >
                Desvincular
              </Button>
            </div>
          </div>
        ) : trackedApps.length > 0 ? (
          <Field
            id={savedLinkId}
            label="Vincular esta revisión a una candidatura"
            hint="Así podrás abrirla directamente desde tu tabla o tablero de Candidaturas."
          >
            <select
              id={savedLinkId}
              className={styles.select}
              value=""
              onChange={(e) => onLinkChange(active.id, e.target.value)}
            >
              <option value="">Elige una candidatura…</option>
              {trackedApps.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.firm}
                  {app.role ? ` (${app.role})` : ""}, {STAGE_LABELS[app.stage]}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <p className={styles.muted}>
            <Link href={ROUTES.tracker} className={styles.trackerBackLink}>
              Ir a candidaturas
            </Link>
          </p>
        )}
      </div>
      <ReviewResultSlot
        module={reviewResultModule}
        review={active.review}
        industry={industry}
        headingId="cv-saved-title"
      />
      <div className={styles.actions}>
        <Button variant="secondary" onClick={() => void copyReviewMarkdown(exportInput)}>
          Copiar revisión
        </Button>
        <Button
          variant="secondary"
          onClick={() => void downloadReviewMarkdown(exportInput, active.industry)}
        >
          Descargar (.md)
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            resetForgetAll();
            onForget(active.id);
          }}
        >
          Borrar copia guardada
        </Button>
        {savedList.length > 1 ? (
          isConfirmingForgetAll ? (
            <div
              ref={forgetAllConfirmRef}
              tabIndex={-1}
              role="group"
              aria-label="Confirmar borrado de revisiones guardadas"
              className={styles.confirmGroup}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelForgetAll();
                }
              }}
            >
              <p className={styles.muted}>
                ¿Borrar las {savedList.length} revisiones guardadas en este navegador? No se puede
                deshacer.
              </p>
              <div className={styles.actions}>
                <Button
                  variant="danger"
                  onClick={() => {
                    resetForgetAll();
                    onForgetAll();
                  }}
                >
                  Sí, borrar todas
                </Button>
                <Button variant="ghost" onClick={cancelForgetAll}>
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <Button
              ref={forgetAllTriggerRef}
              variant="ghost"
              onClick={() => {
                shouldReturnForgetAllFocusRef.current = false;
                setConfirmingForgetAll(true);
              }}
            >
              Borrar todas
            </Button>
          )
        ) : null}
      </div>
    </section>
  );
}
