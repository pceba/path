"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import {
  focusHeadingFallback,
  resolveDismissFallback,
  useDismissFocus,
  useReturnFocus,
} from "@/lib/a11y/focus";
import { useHydrated } from "@/lib/browser/use-hydrated";
import { matchCompany, type CompanyRef } from "@/lib/companies/match";
import { mapWasmError } from "@/lib/cv-wasm-errors";
import type { Industry } from "@/lib/generated/Industry";
import type { Profile } from "@/lib/generated/Profile";
import type { Ranked } from "@/lib/generated/Ranked";
import { SupersededRequestError } from "@/lib/wasm-worker/protocol";
import { INDUSTRY_LABELS, LEVELS, type Posting } from "@/lib/postings/types";
import { explainReasons } from "@/lib/match/reasons";
import type { ResolvedLink } from "@/lib/match/gap-links";
import {
  activeSlot,
  addProfile,
  clearBook,
  loadBook,
  MAX_PROFILES,
  newBook,
  removeProfile,
  renameProfile,
  saveBook,
  switchTo,
  updateActive,
  type ProfileBook,
} from "@/lib/match/profiles";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Checkbox, Field, Fieldset, Input } from "@/components/ui/Form";
import { Notice } from "@/components/ui/Notice";
import { Tag } from "@/components/ui/Tag";
import { toast } from "@/components/ui/Toast";
import { Firm } from "@/components/postings/Firm";
import { SaveButton } from "@/components/postings/SaveButton";
import { useSavedPostings } from "@/components/postings/useSavedPostings";
import { Step, Steps } from "@/components/tool-steps/Steps";
import { TrackedStatus } from "@/components/tracker/TrackedStatus";
import { useTrackedRefs } from "@/components/tracker/useTrackedRefs";
import { postingToTrackedRef, type TrackedRef } from "@/lib/tracker/tracked-refs";
import { CvDrop } from "./CvDrop";
import { cvKind, hasActiveCriteria, parseCv, rankPostings } from "./engine";
import { ProfileSwitcher } from "./ProfileSwitcher";
import { SkillGaps } from "./SkillGaps";
import { addPostingToTracker } from "./tracker";
import {
  clearProfile,
  EMPTY_PROFILE,
  INDUSTRIES,
  loadProfile,
  parseList,
  resolveInitialIndustries,
  saveProfile,
} from "./profile-store";
import styles from "./encaje.module.css";

const MAX_CV_BYTES = 5 * 1024 * 1024;
const PAGE_SIZE = 20;
const LIST_DEBOUNCE_MS = 200;
const STORAGE_DEBOUNCE_MS = 200;

export function formatRankSummary(
  shownCount: number,
  totalCount: number,
  matchedCount: number,
): string {
  if (matchedCount === 0) {
    return shownCount < totalCount
      ? `Ninguna oferta coincide claramente con tu perfil todavía. Mostrando ${shownCount} de ${totalCount} ofertas; añade sectores, puestos, habilidades o ciudades y el orden se afina.`
      : "Ninguna oferta coincide claramente con tu perfil todavía. Añade sectores, puestos, habilidades o ciudades y el orden se afina.";
  }
  const showing =
    shownCount < totalCount
      ? `Mostrando ${shownCount} de ${totalCount} ofertas`
      : totalCount === 1
        ? "Mostrando 1 oferta"
        : `Mostrando las ${totalCount} ofertas`;
  const detail =
    matchedCount === totalCount
      ? matchedCount === 1
        ? "coincide claramente con tu perfil"
        : "todas coinciden claramente con tu perfil"
      : `${matchedCount} ${matchedCount === 1 ? "coincide" : "coinciden"} claramente con tu perfil; las demás van después, sin motivo que mostrar`;
  return `${showing} (${detail}).`;
}

const REMOTE_OPTIONS: { value: Profile["remote"]; label: string }[] = [
  { value: "any", label: "Me da igual" },
  { value: "remote", label: "Prefiero remoto" },
  { value: "onsite", label: "Prefiero presencial" },
];

type ListKey = "roles" | "skills" | "languages" | "locations";

const LIST_KEYS: readonly ListKey[] = ["roles", "skills", "languages", "locations"];

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function mergePendingDrafts(
  base: Profile,
  pending: Partial<Record<ListKey, string>>,
): { profile: Profile; changed: boolean } {
  let next = base;
  let changed = false;
  for (const key of LIST_KEYS) {
    const raw = pending[key];
    if (raw === undefined) continue;
    const parsed = parseList(raw);
    if (!sameList(parsed, next[key])) {
      next = { ...next, [key]: parsed };
      changed = true;
    }
  }
  return { profile: next, changed };
}

const LIST_FIELDS: { key: ListKey; label: string; hint: string }[] = [
  {
    key: "roles",
    label: "Puestos que buscas",
    hint: "Separados por comas: analista, data scientist…",
  },
  { key: "skills", label: "Habilidades", hint: "Separadas por comas. Puedes añadir o quitar." },
  { key: "languages", label: "Idiomas", hint: "Separados por comas." },
  { key: "locations", label: "Ciudades", hint: "Separadas por comas." },
];

/**
 * CV -> profile -> ordered postings, all in the browser. The CV is read by the Rust engine
 * compiled to WebAssembly; nothing is uploaded. Only the structured profile is kept, in
 * `localStorage`.
 */
export function Encaje({
  postings,
  loadError = false,
  signedIn = false,
  savedRefs = [],
  trackedRefs = [],
  companies = [],
  gapLinks = {},
  initialIndustry,
  initialIndustries = [],
}: {
  postings: Posting[];
  /** True when the backend postings query failed (Steps 1-3 stay usable; Step 4 shows retry). */
  loadError?: boolean;
  /** Routes tracker and save writes to the account and adjusts the closing note; everything works without an account. */
  signedIn?: boolean;
  /** Signed in: posting links already saved in the account (hydrated on the server). */
  savedRefs?: string[];
  /** Signed in: compact tracker refs hydrated on the server. */
  trackedRefs?: TrackedRef[];
  /** Firms with a profile: matched company names link to `/empresas/[slug]`. */
  companies?: readonly CompanyRef[];
  /** Resolved "where to start" links of the skill gaps (built on the server from the catalogue). */
  gapLinks?: Record<string, ResolvedLink>;
  /** Engine industry pre-selected from `?industria=` when no saved profile exists yet. */
  initialIndustry?: Industry;
  /** Engine industries saved during onboarding, used when `?industria=` and local storage are absent. */
  initialIndustries?: readonly Industry[];
}) {
  const [retrying, setRetrying] = useState(false);
  const hydrated = useHydrated();
  const saves = useSavedPostings({ signedIn, initialRefs: savedRefs });
  const tracked = useTrackedRefs({ signedIn, initialRefs: trackedRefs });
  const seededIndustries = useMemo(
    () => resolveInitialIndustries(initialIndustry, initialIndustries),
    [initialIndustry, initialIndustries],
  );
  const defaultProfile = useMemo<Profile>(
    () =>
      seededIndustries.length > 0
        ? { ...EMPTY_PROFILE, industries: seededIndustries }
        : EMPTY_PROFILE,
    [seededIndustries],
  );
  // Read the saved profile only after hydration (localStorage does not exist on the server).
  // The working profile (`carrera-web.profile.v1`) is the truth; the book of named profiles only
  // remembers the slots. With no working profile saved, a leftover book is stale (the person
  // cleared their data) and is dropped, so nothing deleted comes back.
  const initialStored = useMemo(() => {
    if (!hydrated) {
      return { profile: defaultProfile, book: newBook(defaultProfile), hasSavedProfile: false };
    }
    const saved = loadProfile();
    if (!saved) {
      return { profile: defaultProfile, book: newBook(defaultProfile), hasSavedProfile: false };
    }
    const stored = loadBook();
    return {
      profile: saved,
      book: stored ? updateActive(stored, saved) : newBook(saved),
      hasSavedProfile: true,
    };
  }, [hydrated, defaultProfile]);
  const [profileOverride, setProfileOverride] = useState<Profile | null>(null);
  const [bookOverride, setBookOverride] = useState<ProfileBook | null>(null);
  const [dismissedIncoming, setDismissedIncoming] = useState(false);
  const profile = profileOverride ?? initialStored.profile;
  const savedBook = bookOverride ?? initialStored.book;
  const [bookMessage, setBookMessage] = useState("");
  const [status, setStatus] = useState<{ tone: "status" | "alert"; text: string } | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [readingCv, setReadingCv] = useState(false);
  const [ranked, setRanked] = useState<Ranked[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [ranking, setRanking] = useState(false);
  const [rankAttempt, setRankAttempt] = useState(0);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [addingIds, setAddingIds] = useState<ReadonlySet<string>>(() => new Set());
  const [confirmingForget, setConfirmingForget] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const industriesGroupRef = useRef<HTMLDivElement>(null);
  const forgetTriggerRef = useRef<HTMLButtonElement>(null);
  const forgetConfirmRef = useRef<HTMLDivElement>(null);
  const shouldReturnForgetFocusRef = useRef(false);
  const fileId = useId();
  const persistRef = useRef(false);
  const skipNextSaveRef = useRef(false);
  const dirtyStorageRef = useRef(false);
  const storageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRawDraftsRef = useRef<Partial<Record<ListKey, string>>>({});
  const latestRef = useRef<{ profile: Profile; book: ProfileBook }>({
    profile,
    book: savedBook,
  });

  // The active slot always mirrors the working profile; it is derived, not synced by an effect.
  const book = useMemo(() => updateActive(savedBook, profile), [savedBook, profile]);

  useEffect(() => {
    latestRef.current = { profile, book };
  }, [profile, book]);

  useReturnFocus(confirmingForget, forgetTriggerRef, undefined, {
    initialFocusRef: forgetConfirmRef,
    shouldReturnFocus: () => shouldReturnForgetFocusRef.current,
    getFallback: focusHeadingFallback,
  });

  const cancelStorageTimer = useCallback(() => {
    if (storageTimerRef.current !== null) {
      clearTimeout(storageTimerRef.current);
      storageTimerRef.current = null;
    }
  }, []);

  const persistNow = useCallback(
    (nextProfile: Profile, nextBook: ProfileBook) => {
      cancelStorageTimer();
      dirtyStorageRef.current = false;
      skipNextSaveRef.current = true;
      pendingRawDraftsRef.current = {};
      latestRef.current = { profile: nextProfile, book: nextBook };
      saveProfile(nextProfile);
      saveBook(nextBook);
    },
    [cancelStorageTimer],
  );

  const flushPendingStorage = useCallback(() => {
    cancelStorageTimer();
    const { profile: mergedProfile, changed } = mergePendingDrafts(
      latestRef.current.profile,
      pendingRawDraftsRef.current,
    );
    pendingRawDraftsRef.current = {};
    if (!dirtyStorageRef.current && !changed) return;
    dirtyStorageRef.current = false;
    const mergedBook = changed
      ? updateActive(latestRef.current.book, mergedProfile)
      : latestRef.current.book;
    latestRef.current = { profile: mergedProfile, book: mergedBook };
    saveProfile(mergedProfile);
    saveBook(mergedBook);
  }, [cancelStorageTimer]);

  const prepareOffersHandoff = useCallback(() => {
    flushPendingStorage();
    if (hasActiveCriteria(latestRef.current.profile) && !loadProfile()) {
      saveProfile(latestRef.current.profile);
      saveBook(latestRef.current.book);
    }
  }, [flushPendingStorage]);

  useEffect(() => {
    if (!hydrated || !persistRef.current) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    dirtyStorageRef.current = true;
    cancelStorageTimer();
    storageTimerRef.current = setTimeout(() => {
      storageTimerRef.current = null;
      if (!dirtyStorageRef.current) return;
      dirtyStorageRef.current = false;
      saveProfile(latestRef.current.profile);
      saveBook(latestRef.current.book);
    }, STORAGE_DEBOUNCE_MS);
  }, [profile, book, hydrated, cancelStorageTimer]);

  useEffect(() => {
    window.addEventListener("pagehide", flushPendingStorage);
    return () => {
      window.removeEventListener("pagehide", flushPendingStorage);
      flushPendingStorage();
    };
  }, [flushPendingStorage]);

  // Re-rank whenever the profile changes or the user retries. The `cancelled` flag drops stale runs.
  useEffect(() => {
    if (!hydrated || loadError) return;
    let cancelled = false;
    const needsEngine = postings.length > 0 && hasActiveCriteria(profile);
    void (async () => {
      if (needsEngine) {
        setRanking(true);
        setEngineError(null);
      }
      try {
        const result = await rankPostings(profile, postings);
        if (!cancelled) {
          setRanked(result);
          setEngineError(null);
          setRanking(false);
        }
      } catch (error) {
        if (cancelled || error instanceof SupersededRequestError) return;
        setEngineError(mapWasmError(error, "rank"));
        setRanking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile, postings, hydrated, loadError, rankAttempt]);

  const update = useCallback((patch: Partial<Profile>) => {
    shouldReturnForgetFocusRef.current = false;
    setConfirmingForget(false);
    persistRef.current = true;
    dirtyStorageRef.current = true;
    const nextProfile = { ...latestRef.current.profile, ...patch };
    const nextBook = updateActive(latestRef.current.book, nextProfile);
    latestRef.current = { profile: nextProfile, book: nextBook };
    setVisibleCount(PAGE_SIZE);
    setProfileOverride(nextProfile);
  }, []);

  async function onFile(file: File | undefined) {
    if (!file || readingCv) return;
    shouldReturnForgetFocusRef.current = false;
    setConfirmingForget(false);
    const kind = cvKind(file.name);
    if (!kind) {
      setStatus({ tone: "alert", text: "Solo leemos archivos PDF, DOCX o TXT." });
      return;
    }
    if (file.size > MAX_CV_BYTES) {
      setStatus({ tone: "alert", text: "El archivo pesa más de 5 MB." });
      return;
    }
    setFileName(file.name);
    setReadingCv(true);
    setStatus(null);
    try {
      const detected = await parseCv(new Uint8Array(await file.arrayBuffer()), kind);
      // Detected lists replace the old ones only when something was found; roles and the remote
      // preference are never detected, so they are kept.
      persistRef.current = true;
      setVisibleCount(PAGE_SIZE);
      setProfileOverride((prev) => {
        const p = prev ?? initialStored.profile;
        return {
          ...p,
          industries: detected.industries.length ? detected.industries : p.industries,
          skills: detected.skills.length ? detected.skills : p.skills,
          languages: detected.languages.length ? detected.languages : p.languages,
          locations: detected.locations.length ? detected.locations : p.locations,
          education: detected.education.length ? detected.education : p.education,
        };
      });
      const found = detected.skills.length + detected.languages.length + detected.locations.length;
      setStatus({
        tone: "status",
        text: found
          ? "Hemos leído tu CV. Revisa lo detectado y corrígelo."
          : "No hemos detectado nada en el CV. Si es un PDF escaneado, prueba con un DOCX o TXT, o rellena los campos a mano.",
      });
    } catch (error) {
      setStatus({
        tone: "alert",
        text: mapWasmError(error, "cv"),
      });
    } finally {
      setReadingCv(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function toggleIndustry(industry: Industry, on: boolean) {
    // The array order is the preference order, so a newly ticked industry goes last.
    update({
      industries: on
        ? [...profile.industries, industry]
        : profile.industries.filter((i) => i !== industry),
    });
  }

  function forget() {
    const many = book.profiles.length > 1;
    shouldReturnForgetFocusRef.current = true;
    setConfirmingForget(false);
    cancelStorageTimer();
    dirtyStorageRef.current = false;
    pendingRawDraftsRef.current = {};
    clearProfile();
    clearBook();
    setVisibleCount(PAGE_SIZE);
    setProfileOverride(EMPTY_PROFILE);
    setBookOverride(newBook());
    setDismissedIncoming(true);
    setFileName(null);
    setStatus({
      tone: "status",
      text: many ? "Hemos borrado tus perfiles." : "Hemos borrado tu perfil.",
    });
  }

  // Profile versions. The book keeps the latest edits of the active slot, so a switch only has
  // to move the pointer and load that slot's profile into the working one.
  function switchProfile(id: string) {
    shouldReturnForgetFocusRef.current = false;
    setConfirmingForget(false);
    const { profile: mergedProfile } = mergePendingDrafts(profile, pendingRawDraftsRef.current);
    const currentBook = updateActive(book, mergedProfile);
    const next = switchTo(currentBook, id);
    const nextProfile = activeSlot(next).profile;
    persistRef.current = true;
    setVisibleCount(PAGE_SIZE);
    setBookOverride(next);
    setProfileOverride(nextProfile);
    persistNow(nextProfile, next);
    setBookMessage(`Perfil activo: ${activeSlot(next).name}.`);
  }

  function addVersion() {
    shouldReturnForgetFocusRef.current = false;
    setConfirmingForget(false);
    const { profile: mergedProfile } = mergePendingDrafts(profile, pendingRawDraftsRef.current);
    const currentBook = updateActive(book, mergedProfile);
    const next = addProfile(
      currentBook,
      `Perfil ${currentBook.profiles.length + 1}`,
      mergedProfile,
    );
    if (!next) {
      setBookMessage(`Ya tienes ${MAX_PROFILES} perfiles, el máximo.`);
      return;
    }
    persistRef.current = true;
    setProfileOverride(mergedProfile);
    setBookOverride(next);
    persistNow(mergedProfile, next);
    setBookMessage(`Perfil nuevo creado y activo: ${activeSlot(next).name}. Ponle nombre.`);
  }

  function renameVersion(id: string, name: string) {
    shouldReturnForgetFocusRef.current = false;
    setConfirmingForget(false);
    const { profile: mergedProfile } = mergePendingDrafts(profile, pendingRawDraftsRef.current);
    const currentBook = updateActive(book, mergedProfile);
    const next = renameProfile(currentBook, id, name);
    persistRef.current = true;
    setProfileOverride(mergedProfile);
    setBookOverride(next);
    persistNow(mergedProfile, next);
    setBookMessage(`Perfil renombrado: ${activeSlot(next).name}.`);
  }

  function removeVersion(id: string) {
    shouldReturnForgetFocusRef.current = false;
    setConfirmingForget(false);
    const gone = book.profiles.find((p) => p.id === id)?.name ?? "";
    const next = removeProfile(book, id);
    const nextProfile = activeSlot(next).profile;
    persistRef.current = true;
    setVisibleCount(PAGE_SIZE);
    setBookOverride(next);
    setProfileOverride(nextProfile);
    persistNow(nextProfile, next);
    setBookMessage(`Perfil «${gone}» eliminado. Perfil activo: ${activeSlot(next).name}.`);
  }

  async function handleAddToTracker(posting: Posting) {
    if (addingIds.has(posting.id)) return;
    setAddingIds((prev) => {
      const next = new Set(prev);
      next.add(posting.id);
      return next;
    });
    try {
      const r = await addPostingToTracker(posting, tracked.isAccount);
      if (r.status === "added" || r.status === "exists") {
        if (r.storage === "remote") {
          tracked.markTracked(postingToTrackedRef(posting));
        } else if (tracked.isAccount) {
          tracked.markLapsed();
        }
      }
      toast(
        r.status === "added"
          ? `${posting.company} añadida a tus candidaturas.`
          : r.status === "exists"
            ? `${posting.company} ya estaba en tus candidaturas.`
            : r.message,
      );
    } finally {
      setAddingIds((prev) => {
        if (!prev.has(posting.id)) return prev;
        const next = new Set(prev);
        next.delete(posting.id);
        return next;
      });
    }
  }

  const showIncomingPrompt =
    hydrated &&
    initialIndustry !== undefined &&
    initialStored.hasSavedProfile &&
    !dismissedIncoming &&
    !profile.industries.includes(initialIndustry);

  const { markDismissed: markIncomingPromptDismissed } = useDismissFocus(
    showIncomingPrompt,
    undefined,
    {
      getFallback: () =>
        resolveDismissFallback({
          root: industriesGroupRef.current,
          selectors: ['input[type="checkbox"]:not([disabled])'],
          includeHeadingFallback: true,
        }),
    },
  );

  const shown = ranked.slice(0, visibleCount);
  const matchedTotal = ranked.filter((r) => r.reasons.length > 0).length;
  // The one thing to do first: the top posting, but only when something in the profile backs it.
  const bestId = shown[0] && shown[0].reasons.length > 0 ? shown[0].index : null;

  return (
    <Steps label="Pasos de Tu encaje">
      <Step
        n={1}
        title="Sube tu CV (opcional)"
        note="Con el CV rellenamos el perfil por ti. Sin él, lo escribes tú en el paso 2."
      >
        <p className={styles.privacy}>
          <strong>Tu CV no sale de tu navegador.</strong> Lo leemos aquí mismo, en tu dispositivo, y
          no se envía ni se guarda en ningún servidor. Solo guardamos los datos del perfil que ves
          abajo, y puedes borrarlos cuando quieras.
        </p>
        <CvDrop
          id={fileId}
          accept=".pdf,.docx,.txt"
          fileName={fileName}
          inputRef={fileInput}
          disabled={readingCv}
          onFile={(file) => void onFile(file)}
        />
        {readingCv ? (
          <p className={styles.help} role="status">
            Leyendo tu CV…
          </p>
        ) : status ? (
          <Notice tone={status.tone}>{status.text}</Notice>
        ) : null}
      </Step>

      <Step
        n={2}
        title="Revisa tu perfil"
        note="Lo detectado es una sugerencia. Corrígelo: es lo que usamos para ordenar las ofertas."
      >
        <ProfileSwitcher
          book={book}
          message={bookMessage}
          onSwitch={switchProfile}
          onAdd={addVersion}
          onRename={renameVersion}
          onRemove={removeVersion}
        />
        {showIncomingPrompt ? (
          <div className={styles.incomingPrompt} role="region" aria-label="Sector del enlace">
            <p className={styles.incomingText}>
              Llegas desde <strong>{INDUSTRY_LABELS[initialIndustry]}</strong>, pero tu perfil
              guardado no incluye este sector. Hemos mantenido tu perfil sin cambios.
            </p>
            <div className={styles.incomingActions}>
              <Button
                variant="primary"
                onClick={() => {
                  markIncomingPromptDismissed();
                  update({ industries: [...profile.industries, initialIndustry] });
                }}
              >
                Añadir {INDUSTRY_LABELS[initialIndustry]}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  markIncomingPromptDismissed();
                  update({ industries: [initialIndustry] });
                }}
              >
                Usar solo {INDUSTRY_LABELS[initialIndustry]}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  markIncomingPromptDismissed();
                  setDismissedIncoming(true);
                }}
              >
                Mantener mi perfil
              </Button>
            </div>
          </div>
        ) : null}
        <Fieldset legend="Sectores que te interesan">
          <p className={styles.help}>Marca los que quieras; el primero que marques pesa más.</p>
          <div className={styles.checks} ref={industriesGroupRef}>
            {INDUSTRIES.map((industry) => (
              <Checkbox
                key={industry}
                checked={profile.industries.includes(industry)}
                onChange={(e) => toggleIndustry(industry, e.target.checked)}
              >
                {INDUSTRY_LABELS[industry]}
              </Checkbox>
            ))}
          </div>
        </Fieldset>

        <div className={styles.fields}>
          {LIST_FIELDS.map(({ key, label, hint }) => (
            <ListField
              key={key}
              fieldKey={key}
              id={`encaje-${key}`}
              label={label}
              hint={hint}
              values={profile[key]}
              pendingDraftsRef={pendingRawDraftsRef}
              onChange={(values) => update({ [key]: values })}
            />
          ))}
        </div>

        <Fieldset legend="Trabajo en remoto">
          <div className={styles.checks}>
            {REMOTE_OPTIONS.map((option) => (
              <label key={option.value} className={styles.radio}>
                <input
                  type="radio"
                  name="remote"
                  value={option.value}
                  checked={profile.remote === option.value}
                  onChange={() => update({ remote: option.value })}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </Fieldset>

        {profile.education.length ? (
          <p className={styles.help}>
            Estudios detectados: {profile.education.join(", ")}. No cambian el orden de las ofertas.
          </p>
        ) : null}

        {confirmingForget ? (
          <div
            ref={forgetConfirmRef}
            tabIndex={-1}
            className={styles.inlineForm}
            role="group"
            aria-label="Confirmar borrado de perfil"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                shouldReturnForgetFocusRef.current = true;
                setConfirmingForget(false);
              }
            }}
          >
            <p className={styles.help}>
              {book.profiles.length > 1
                ? `¿Borrar tus ${book.profiles.length} perfiles? No se puede deshacer.`
                : "¿Borrar tu perfil? No se puede deshacer."}
            </p>
            <div className={styles.actions}>
              <Button type="button" variant="danger" onClick={forget}>
                {book.profiles.length > 1
                  ? `Sí, borrar mis ${book.profiles.length} perfiles`
                  : "Sí, borrar mi perfil"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  shouldReturnForgetFocusRef.current = true;
                  setConfirmingForget(false);
                }}
              >
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <div className={styles.actions}>
            <Button
              ref={forgetTriggerRef}
              type="button"
              variant="secondary"
              onClick={() => setConfirmingForget(true)}
            >
              {book.profiles.length > 1
                ? `Borrar mis ${book.profiles.length} perfiles`
                : "Borrar mi perfil"}
            </Button>
          </div>
        )}
      </Step>

      <Step
        n={3}
        title="Qué suele pedirse"
        titleId="encaje-gaps"
        note="Para decidir qué practicar primero, sector a sector."
      >
        <SkillGaps industries={profile.industries} profile={profile} links={gapLinks} />
      </Step>

      <Step
        n={4}
        title="Ofertas, ordenadas para ti"
        titleId="encaje-orden"
        note="Las que conviene mirar primero, con el motivo de cada una."
      >
        <p className={styles.help}>
          Es un orden orientativo, no un veredicto: las ofertas solo traen el título, la empresa y
          el lugar, así que no podemos saber si encajas de verdad. Úsalo para decidir por dónde
          empezar a mirar.
        </p>
        {loadError ? (
          <Notice tone="alert">
            <span className={styles.alertInner}>
              <span>
                No hemos podido cargar las ofertas ahora mismo. Tu perfil y los pasos anteriores
                siguen funcionando; inténtalo de nuevo en unos segundos.
              </span>
              <Button
                variant="secondary"
                disabled={retrying}
                onClick={() => {
                  setRetrying(true);
                  window.location.reload();
                }}
              >
                {retrying ? "Reintentando…" : "Reintentar"}
              </Button>
            </span>
          </Notice>
        ) : engineError ? (
          <Notice tone="alert">
            <span className={styles.alertInner}>
              <span>{engineError}</span>
              <Button
                type="button"
                variant="secondary"
                disabled={ranking}
                onClick={() => setRankAttempt((n) => n + 1)}
              >
                {ranking ? "Reintentando…" : "Reintentar"}
              </Button>
            </span>
          </Notice>
        ) : null}
        {!loadError && !engineError && ranking ? (
          <p className={styles.help} role="status">
            Ordenando las ofertas…
          </p>
        ) : null}
        {!loadError && !engineError && postings.length === 0 ? (
          <p className={styles.help}>Ahora mismo no hay ofertas publicadas.</p>
        ) : null}
        {ranked.length > 0 ? (
          <p className={styles.lede} role="status">
            {formatRankSummary(shown.length, ranked.length, matchedTotal)}
          </p>
        ) : null}
        <ol className={styles.list}>
          {shown.map((item) => {
            const posting = postings[item.index];
            if (!posting) return null;
            const featured = item.index === bestId;
            const company = matchCompany(posting.company, companies);
            const trackedStage = tracked.getPostingStage(posting.source_url);
            return (
              <li key={posting.id} className={featured ? styles.rowBest : styles.row}>
                {featured ? <p className={styles.kicker}>Empieza por esta</p> : null}
                <p className={styles.company}>
                  <Firm name={posting.company} company={company} />
                </p>
                <h3 className={styles.postTitle}>
                  <a href={posting.source_url} target="_blank" rel="noopener noreferrer">
                    {posting.title}
                  </a>
                </h3>
                <p className={styles.place}>
                  {posting.city ?? posting.location ?? "Sin ubicación"}
                  {posting.remote ? ", remoto" : ""}
                </p>
                <div className={styles.tags}>
                  <Tag tone="muted">{INDUSTRY_LABELS[posting.industry]}</Tag>
                  <Tag tone="muted">{LEVELS[posting.level]}</Tag>
                </div>
                {item.reasons.length ? (
                  <ul className={styles.reasons} aria-label="Por qué aparece aquí">
                    {explainReasons(item.reasons).map((reason) => (
                      <li key={reason.title}>
                        <strong>{reason.title}</strong>
                        {reason.detail ? (
                          <span className={styles.reasonDetail}> {reason.detail}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className={styles.rowAction}>
                  <SaveButton
                    posting={posting}
                    saved={saves.refs.has(posting.source_url)}
                    busy={saves.busy === posting.source_url}
                    onToggle={saves.toggle}
                  />
                  {trackedStage ? (
                    <TrackedStatus
                      stage={trackedStage}
                      contextLabel={`${posting.title}, ${posting.company}`}
                    />
                  ) : (
                    <Button
                      variant={featured ? "primary" : "secondary"}
                      disabled={addingIds.has(posting.id)}
                      onClick={() => void handleAddToTracker(posting)}
                    >
                      Añadir a candidaturas
                      <span className="sr-only">
                        {" "}
                        ({posting.title}, {posting.company})
                      </span>
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {ranked.length > 0 ? (
          <div className={styles.listFooter}>
            {shown.length < ranked.length ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
              >
                Mostrar más ofertas
              </Button>
            ) : null}
            <ButtonLink
              href="/ofertas?orden=encaje"
              variant="secondary"
              arrow
              onClick={prepareOffersHandoff}
            >
              Ver todas en Ofertas
            </ButtonLink>
          </div>
        ) : null}
        <p className={styles.meta}>
          {signedIn ? (
            <>
              Desde tu cuenta puedes <Link href="/cuenta/alertas">activar alertas</Link> y{" "}
              <Link href="/candidaturas">sincronizar tus candidaturas</Link>.
            </>
          ) : (
            <>
              <Link href="/entrar?modo=crear">Crea una cuenta</Link> gratis para activar alertas de
              ofertas y sincronizar tus candidaturas.
            </>
          )}
        </p>
      </Step>
    </Steps>
  );
}

/**
 * A comma-separated text field backed by a string list. The draft text is local state so that
 * typing "SQL, " keeps the trailing comma and space; parsed emissions are debounced and skipped
 * when the list did not change, and flushed immediately on blur.
 */
function ListField({
  fieldKey,
  id,
  label,
  hint,
  values,
  pendingDraftsRef,
  onChange,
}: {
  fieldKey: ListKey;
  id: string;
  label: string;
  hint: string;
  values: string[];
  pendingDraftsRef: RefObject<Partial<Record<ListKey, string>>>;
  onChange: (values: string[]) => void;
}) {
  const [draft, setDraft] = useState(values.join(", "));
  const lastEmitted = useRef(values);
  const draftRef = useRef(draft);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const cancelTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const emitDraft = useCallback(
    (text: string) => {
      delete pendingDraftsRef.current[fieldKey];
      const next = parseList(text);
      if (sameList(next, lastEmitted.current)) return;
      lastEmitted.current = next;
      onChangeRef.current(next);
    },
    [fieldKey, pendingDraftsRef],
  );

  // Follow outside changes (CV detected, profile loaded or cleared) but not our own edits.
  useEffect(() => {
    if (values !== lastEmitted.current) {
      cancelTimer();
      delete pendingDraftsRef.current[fieldKey];
      lastEmitted.current = values;
      const joined = values.join(", ");
      draftRef.current = joined;
      setDraft(joined);
    }
  }, [values, cancelTimer, fieldKey, pendingDraftsRef]);

  useEffect(() => cancelTimer, [cancelTimer]);

  return (
    <Field id={id} label={label} hint={hint}>
      <Input
        id={id}
        value={draft}
        aria-describedby={`${id}-hint`}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          draftRef.current = text;
          pendingDraftsRef.current[fieldKey] = text;
          cancelTimer();
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            emitDraft(draftRef.current);
          }, LIST_DEBOUNCE_MS);
        }}
        onBlur={() => {
          if (timerRef.current !== null || pendingDraftsRef.current[fieldKey] !== undefined) {
            cancelTimer();
            emitDraft(draftRef.current);
          }
        }}
      />
    </Field>
  );
}
