"use client";

import { Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { useDismissFocus, useFocusOnTransition, useReturnFocus } from "@/lib/a11y/focus";
import { downloadBlobFile } from "@/lib/browser/download";
import { PROVIDERS } from "@/lib/byok/providers";
import { ByokError, type ChatMessage, type ProviderId } from "@/lib/byok/types";
import { useStoredKey } from "@/lib/byok/use-key";
import { DEFAULT_DEMO, DEMO_LOADERS } from "@/lib/practice/demo-loader";
import { countUserTurns, hasDraftProgress } from "@/lib/practice/draft";
import { clearSessionDraft, saveSessionDraft, useSessionDraft } from "@/lib/practice/use-draft";
import type { Feedback } from "@/lib/practice/feedback";
import { getModeMeta, START_MESSAGE, type ModeId, type ModeMeta } from "@/lib/practice/mode-meta";
import { loadModeRuntime } from "@/lib/practice/mode-runtime";
import { formatClock } from "@/lib/practice/timer";
import { recordSession, useHistory } from "@/lib/practice/use-history";
import { KeyStep, type KeyStepHandle } from "@/components/byok/KeyStep";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Tag } from "@/components/ui/Tag";
import { toast } from "@/components/ui/Toast";
import { useDynamicModule } from "@/components/ui/useDynamicModule";
import { Steps } from "@/components/tool-steps/Steps";
import { Bubbles } from "./ChatPanel";
import { ModePicker } from "./ModePicker";
import { PracticeModeParamSync } from "./PracticeAppFromParams";
import { RubricDrawer } from "./RubricDrawer";
import { SessionClock, useStopwatch } from "./SessionClock";
import styles from "./practice.module.css";

const loadHistoryPanel = () => import("./HistoryPanel").then((m) => m.HistoryPanel);
const loadFeedbackCards = () => import("./FeedbackCards").then((m) => m.FeedbackCards);
const loadDemoFeedback = () => import("@/lib/practice/demo-feedback").then((m) => m.DEMO_FEEDBACK);
const loadComposer = () => import("./ChatComposer").then((m) => m.Composer);
const loadChat = () => import("@/lib/byok/chat");
const loadFeedback = () => import("@/lib/practice/feedback");
const loadVoice = () => import("@/lib/practice/voice");

/**
 * Dynamically imports the transcript formatter and triggers a `.txt` download.
 * Returns `false` if the chunk import or download fails so the caller can show an alert notice.
 */
export async function downloadPracticeTranscript(
  mode: ModeId,
  modeInfo: Pick<ModeMeta, "title" | "promptVersion">,
  messages: ChatMessage[],
  feedback: Feedback | null,
  loadTranscript = () => import("@/lib/practice/transcript"),
): Promise<boolean> {
  try {
    const { transcriptText } = await loadTranscript();
    const text = transcriptText(modeInfo, messages, feedback);
    downloadBlobFile(`practica-${mode}.txt`, text);
    toast("Transcripción descargada");
    return true;
  } catch {
    return false;
  }
}

type Phase = "setup" | "chat" | "feedback";
type PracticeAction = "chat" | "feedback";

export type PracticeError = { kind: "missing-key" } | { kind: "message"; text: string };

/** Returns true when `KeyStep` controls should be locked (busy request or finished feedback). */
export function isKeyStepDisabled(phase: Phase, busy: boolean): boolean {
  return busy || phase === "feedback";
}

/** Returns true only when URL parameter sync is allowed to update setup mode or question. */
export function shouldApplyUrlSync(phase: Phase, userPickedMode: boolean): boolean {
  return phase === "setup" && !userPickedMode;
}

/** Formats the Spanish missing-key alert for `provider`. */
export function formatMissingKeyMessage(provider: ProviderId): string {
  return `No hay ninguna clave de ${PROVIDERS[provider].label} guardada en este navegador. Guarda tu clave para continuar.`;
}

/** Resolves the active alert message and whether it is a recoverable missing-key error. */
export function resolvePracticeError(
  errorState: PracticeError | null,
  hasStoredKey: boolean,
  provider: ProviderId,
): { activeError: string | null; isMissingKeyError: boolean } {
  if (!errorState) return { activeError: null, isMissingKeyError: false };
  if (errorState.kind === "missing-key") {
    if (hasStoredKey) return { activeError: null, isMissingKeyError: false };
    return { activeError: formatMissingKeyMessage(provider), isMissingKeyError: true };
  }
  return { activeError: errorState.text, isMissingKeyError: false };
}

/** Serializable question selected from the question bank (`?pregunta=<id>`). */
export type SelectedQuestion = {
  id: string;
  topic: string;
  text: string;
  mode: ModeId;
};

/**
 * Appends a Spanish interviewer instruction so the session opens with the chosen bank question
 * while keeping `START_MESSAGE` (`[INICIO]`) unchanged.
 */
export function buildPracticeSystemPrompt(
  baseSystem: string,
  selectedQuestion: SelectedQuestion | null,
): string {
  if (!selectedQuestion) return baseSystem;
  return `${baseSystem}\n\nPregunta seleccionada del banco (tema: ${selectedQuestion.topic}):\n«${selectedQuestion.text}»\nCuando recibas ${START_MESSAGE}, empieza la entrevista planteando exactamente esta pregunta y lleva el resto de la sesión a partir de ella.`;
}

/** Clears the selected bank question when the user switches to a different practice mode. */
export function resolveSelectedQuestionOnModeChange(
  currentMode: ModeId,
  nextMode: ModeId,
  selectedQuestion: SelectedQuestion | null,
): SelectedQuestion | null {
  return nextMode !== currentMode ? null : selectedQuestion;
}

/**
 * The practice workspace. Active sessions keep a tab-scoped draft in `sessionStorage` (without API
 * keys) so an accidental reload can be recovered, and clear it on reset, completion, or tab close.
 * Only scores and compact feedback takeaways are kept in `localStorage` (`HistoryPanel`) — never
 * raw conversation transcripts. The only thing that leaves the tab is the request to the provider
 * the user chose.
 */
/** `initialMode` and `initialQuestion` come from `?modo=` / `?pregunta=` on the page. */
export function PracticeApp({
  initialMode,
  initialQuestion,
  syncFromUrl = false,
}: {
  initialMode?: ModeId;
  initialQuestion?: SelectedQuestion;
  /** When true, reads `?pregunta=`/`?modo=`/`?industria=` inside an internal `<Suspense>` boundary without remounting. */
  syncFromUrl?: boolean;
} = {}) {
  const [provider, setProvider] = useState<ProviderId>("gemini");
  const [models, setModels] = useState<Record<ProviderId, string>>({
    gemini: PROVIDERS.gemini.defaultModel,
    anthropic: PROVIDERS.anthropic.defaultModel,
    openai: PROVIDERS.openai.defaultModel,
  });
  const [mode, setMode] = useState<ModeId>(initialQuestion?.mode ?? initialMode ?? "consultoria");
  const [selectedQuestion, setSelectedQuestion] = useState<SelectedQuestion | null>(
    initialQuestion ?? null,
  );
  const userPickedMode = useRef(false);
  const phaseRef = useRef<Phase>("setup");
  const [phase, setPhase] = useState<Phase>("setup");
  const updatePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);
  const handleUrlMode = useCallback((resolved: ModeId) => {
    if (shouldApplyUrlSync(phaseRef.current, userPickedMode.current)) setMode(resolved);
  }, []);
  const handleUrlQuestion = useCallback((question: SelectedQuestion) => {
    if (shouldApplyUrlSync(phaseRef.current, userPickedMode.current)) {
      setMode(question.mode);
      setSelectedQuestion(question);
    }
  }, []);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<PracticeAction | null>(null);
  const [failedAction, setFailedAction] = useState<PracticeAction | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [errorState, setErrorState] = useState<PracticeError | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [rawFeedback, setRawFeedback] = useState<string | null>(null);
  const [readAloud, setReadAloud] = useState(false);
  const [showSampleFeedback, setShowSampleFeedback] = useState(false);
  const [saved, setSaved] = useState<"yes" | "no" | null>(null);
  const [notes, setNotes] = useState("");
  const [rubricOpen, setRubricOpen] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const readAloudRef = useRef(false);
  const notesRef = useRef("");
  const voiceModuleRef = useRef<typeof import("@/lib/practice/voice") | null>(null);
  const mountedRef = useRef(true);
  const sessionRef = useRef(0);
  const keyStepRef = useRef<KeyStepHandle | null>(null);
  const stageBodyRef = useRef<HTMLDivElement>(null);
  const resetTriggerRef = useRef<HTMLButtonElement>(null);
  const resetConfirmGroupRef = useRef<HTMLDivElement>(null);
  const rubricDrawerId = useId();
  const clock = useStopwatch();
  const history = useHistory();
  const pendingDraft = useSessionDraft();

  useFocusOnTransition(phase, stageBodyRef, { preventScroll: true });
  useReturnFocus(confirmingReset, resetTriggerRef, stageBodyRef, {
    initialFocusRef: resetConfirmGroupRef,
    preventScroll: true,
  });

  const showDraftBanner = phase === "setup" && Boolean(pendingDraft);
  const { markDismissed: markDraftDismissed } = useDismissFocus(showDraftBanner, stageBodyRef);

  const showSelectedQuestionBanner = phase === "setup" && Boolean(selectedQuestion);
  const { markDismissed: markSelectedQuestionDismissed } = useDismissFocus(
    showSelectedQuestionBanner,
    stageBodyRef,
  );

  const stored = useStoredKey(provider);
  const hasStoredKey = Boolean(stored);
  const [prevHasStoredKey, setPrevHasStoredKey] = useState(hasStoredKey);
  if (hasStoredKey !== prevHasStoredKey) {
    setPrevHasStoredKey(hasStoredKey);
    if (hasStoredKey && errorState?.kind === "missing-key") {
      setErrorState(null);
      setFailedAction(null);
    }
  }
  const { activeError, isMissingKeyError } = resolvePracticeError(
    errorState,
    hasStoredKey,
    provider,
  );
  const model = models[provider].trim() || PROVIDERS[provider].defaultModel;
  const modeInfo = getModeMeta(mode);

  // Lazy-load the browser history panel right after mount so First Load JS stays lean.
  const historyPanel = useDynamicModule(loadHistoryPanel);
  // Lazy-load FeedbackCards only when showing a sample preview or finished feedback.
  const feedbackCards = useDynamicModule(loadFeedbackCards, {
    enabled: showSampleFeedback || phase === "feedback",
  });
  // Lazy-load sample feedback data only when requested before adding a BYOK key.
  const sampleFeedback = useDynamicModule(loadDemoFeedback, {
    enabled: showSampleFeedback,
  });
  // Lazy-load non-default demo transcripts only when that mode is selected in setup.
  const demoTranscript = useDynamicModule(DEMO_LOADERS[mode], {
    enabled: phase === "setup" && mode !== "consultoria",
  });
  // Lazy-load Composer (and its Voice controls) only when a practice session starts.
  const composer = useDynamicModule(loadComposer, {
    enabled: phase === "chat",
  });

  function stopSpeech() {
    voiceModuleRef.current?.stopSpeaking();
  }

  const userTurns = countUserTurns(messages);
  const lastIsUser = messages.at(-1)?.role === "user";
  const shouldWarnUnload =
    (phase === "chat" && userTurns >= 1) || (phase === "feedback" && !downloaded);

  // Warn before reloading or leaving an active session or unsaved feedback view.
  useEffect(() => {
    if (!shouldWarnUnload) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [shouldWarnUnload]);

  // Leaving the page cancels any reply in flight and any speech that was started.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abort.current?.abort();
      voiceModuleRef.current?.stopSpeaking();
    };
  }, []);

  function persistDraft(
    draftMode: ModeId,
    draftMessages: ChatMessage[],
    draftSeconds = clock.read(),
    draftNotes = notesRef.current,
    draftProvider: ProviderId = provider,
  ) {
    if (!hasDraftProgress(draftMessages, draftNotes)) {
      clearSessionDraft();
      return;
    }
    saveSessionDraft({
      mode: draftMode,
      provider: draftProvider,
      messages: draftMessages,
      seconds: draftSeconds,
      notes: draftNotes,
    });
  }

  function handleProviderChange(nextProvider: ProviderId) {
    setProvider(nextProvider);
    if (phase === "chat") {
      persistDraft(mode, messages, clock.read(), notesRef.current, nextProvider);
    }
  }

  function handleNotesChange(next: string) {
    notesRef.current = next;
    setNotes(next);
    if (phase === "chat") {
      persistDraft(mode, messages, clock.read(), next);
    }
  }

  function resumeDraft() {
    if (!pendingDraft) return;
    sessionRef.current += 1;
    userPickedMode.current = true;
    setSelectedQuestion(null);
    if (pendingDraft.provider) {
      setProvider(pendingDraft.provider);
    }
    setMode(pendingDraft.mode);
    setMessages(pendingDraft.messages);
    notesRef.current = pendingDraft.notes;
    setNotes(pendingDraft.notes);
    setFeedback(null);
    setRawFeedback(null);
    setSaved(null);
    setErrorState(null);
    setPendingAction(null);
    setFailedAction(null);
    setConfirmingReset(false);
    setDownloaded(false);
    stopSpeech();
    clock.restore(pendingDraft.seconds);
    updatePhase("chat");
    toast("Sesión recuperada");
  }

  function discardDraft() {
    markDraftDismissed();
    clearSessionDraft();
    toast("Borrador descartado");
  }

  function changeReadAloud(on: boolean) {
    readAloudRef.current = on;
    setReadAloud(on);
    if (!on) stopSpeech();
  }

  function describe(e: unknown): string {
    if (e instanceof ByokError) return e.message;
    return "No nos ha llegado respuesta del proveedor. Revisa tu conexión y vuelve a enviar.";
  }

  /** Asks the model for the next reply to `history` and appends it. */
  async function run(thread: ChatMessage[]) {
    if (!stored) {
      setErrorState({ kind: "missing-key" });
      setFailedAction("chat");
      return;
    }
    const sessionId = sessionRef.current;
    setErrorState(null);
    setFailedAction(null);
    setPendingAction("chat");
    setBusy(true);
    setStreaming("");
    const controller = new AbortController();
    abort.current = controller;
    let partial = "";
    try {
      let modeRuntime: Awaited<ReturnType<typeof loadModeRuntime>>;
      let streamChat: Awaited<ReturnType<typeof loadChat>>["streamChat"];
      try {
        const [runtime, chat] = await Promise.all([loadModeRuntime(mode), loadChat()]);
        modeRuntime = runtime;
        streamChat = chat.streamChat;
      } catch {
        if (!controller.signal.aborted) {
          setErrorState({
            kind: "message",
            text: "No se ha podido cargar el guion de esta sesión. Revisa tu conexión e inténtalo de nuevo.",
          });
          setFailedAction("chat");
        }
        return;
      }
      if (controller.signal.aborted) return;

      const system = buildPracticeSystemPrompt(modeRuntime.system, selectedQuestion);
      const reply = await streamChat(
        { provider, key: stored.key, model, system, messages: thread },
        {
          signal: controller.signal,
          onText: (t) => {
            partial = t;
            setStreaming(t);
          },
        },
      );
      const updated: ChatMessage[] = [...thread, { role: "assistant", content: reply }];
      setMessages(updated);
      persistDraft(mode, updated);
      if (readAloudRef.current) {
        void (voiceModuleRef.current ? Promise.resolve(voiceModuleRef.current) : loadVoice())
          .then((voice) => {
            voiceModuleRef.current = voice;
            if (mountedRef.current && readAloudRef.current && sessionRef.current === sessionId) {
              voice.speak(reply);
            }
          })
          .catch(() => {
            /* Read-aloud is optional; keep the reply visible if the voice chunk fails. */
          });
      }
    } catch (e) {
      if (controller.signal.aborted) {
        // The user pressed "Detener": keep what had arrived so far.
        if (partial.trim()) {
          const updated: ChatMessage[] = [...thread, { role: "assistant", content: partial }];
          setMessages(updated);
          persistDraft(mode, updated);
        }
      } else {
        setErrorState({ kind: "message", text: describe(e) });
        setFailedAction("chat");
      }
    } finally {
      setStreaming("");
      setPendingAction(null);
      setBusy(false);
      abort.current = null;
    }
  }

  function start() {
    sessionRef.current += 1;
    clearSessionDraft();
    notesRef.current = "";
    setNotes("");
    setRubricOpen(false);
    setDownloaded(false);
    const first: ChatMessage[] = [{ role: "user", content: START_MESSAGE }];
    setMessages(first);
    setFeedback(null);
    setRawFeedback(null);
    setSaved(null);
    setConfirmingReset(false);
    stopSpeech();
    clock.start();
    updatePhase("chat");
    void run(first);
  }

  function send(text: string): boolean {
    if (!stored) {
      setErrorState({ kind: "missing-key" });
      setFailedAction(null);
      return false;
    }
    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    stopSpeech();
    setMessages(next);
    persistDraft(mode, next);
    void run(next);
    return true;
  }

  async function finish() {
    if (!stored) {
      setErrorState({ kind: "missing-key" });
      setFailedAction("feedback");
      return;
    }
    setErrorState(null);
    setFailedAction(null);
    setConfirmingReset(false);
    setPendingAction("feedback");
    setBusy(true);
    const controller = new AbortController();
    abort.current = controller;
    try {
      let modeRuntime: Awaited<ReturnType<typeof loadModeRuntime>>;
      let feedbackMod: Awaited<ReturnType<typeof loadFeedback>>;
      let streamChat: Awaited<ReturnType<typeof loadChat>>["streamChat"];
      try {
        const [runtime, fb, chat] = await Promise.all([
          loadModeRuntime(mode),
          loadFeedback(),
          loadChat(),
        ]);
        modeRuntime = runtime;
        feedbackMod = fb;
        streamChat = chat.streamChat;
      } catch {
        if (!controller.signal.aborted) {
          setErrorState({
            kind: "message",
            text: "No se ha podido cargar el módulo de feedback. Revisa tu conexión e inténtalo de nuevo.",
          });
          setFailedAction("feedback");
        }
        return;
      }
      if (controller.signal.aborted) return;

      const req = feedbackMod.feedbackRequest(modeRuntime, messages);
      const text = await streamChat(
        { provider, key: stored.key, model, maxTokens: 1500, ...req },
        { signal: controller.signal },
      );
      const parsed = feedbackMod.parseFeedback(text, modeRuntime);
      setFeedback(parsed);
      setRawFeedback(parsed ? null : text);
      stopSpeech();
      clock.stop();
      clearSessionDraft();
      // Only scores and compact feedback takeaways are kept (never the conversation).
      const recorded = parsed ? recordSession(mode, parsed, clock.read(), userTurns) : null;
      setSaved(recorded === null ? null : recorded ? "yes" : "no");
      updatePhase("feedback");
    } catch (e) {
      if (!controller.signal.aborted) {
        setErrorState({ kind: "message", text: describe(e) });
        setFailedAction("feedback");
      }
    } finally {
      setPendingAction(null);
      setBusy(false);
      abort.current = null;
    }
  }

  function reset() {
    sessionRef.current += 1;
    abort.current?.abort();
    stopSpeech();
    clock.reset();
    clearSessionDraft();
    notesRef.current = "";
    setNotes("");
    setRubricOpen(false);
    setDownloaded(false);
    setSaved(null);
    updatePhase("setup");
    setMessages([]);
    setFeedback(null);
    setRawFeedback(null);
    setErrorState(null);
    setPendingAction(null);
    setFailedAction(null);
    setConfirmingReset(false);
  }

  async function download() {
    setErrorState(null);
    setFailedAction(null);
    const ok = await downloadPracticeTranscript(mode, modeInfo, messages, feedback);
    if (ok) {
      setDownloaded(true);
    } else {
      setErrorState({
        kind: "message",
        text: "No se ha podido preparar la transcripción. Revisa tu conexión e inténtalo de nuevo.",
      });
    }
  }

  function handleModeChange(nextMode: ModeId) {
    userPickedMode.current = true;
    setMode(nextMode);
    setSelectedQuestion((current) => resolveSelectedQuestionOnModeChange(mode, nextMode, current));
  }

  return (
    <>
      <div className={styles.layout}>
        <Steps label="Antes de empezar">
          <KeyStep
            n={1}
            size="stack"
            provider={provider}
            onProvider={handleProviderChange}
            model={models[provider]}
            onModel={(m) => setModels((s) => ({ ...s, [provider]: m }))}
            stored={stored}
            disabled={isKeyStepDisabled(phase, busy)}
            focusRef={keyStepRef}
            cost={
              <>
                las llamadas las factura tu proveedor a ti, según el modelo y el uso. Una sesión son
                pocas respuestas cortas, pero pon un límite de gasto en la consola y borra la clave
                cuando termines.
              </>
            }
          />
          <ModePicker value={mode} onChange={handleModeChange} locked={phase !== "setup"} />
          {syncFromUrl ? (
            <Suspense fallback={null}>
              <PracticeModeParamSync
                onResolve={handleUrlMode}
                onResolveQuestion={handleUrlQuestion}
              />
            </Suspense>
          ) : null}
        </Steps>

        <div className={styles.stage}>
          <div
            className={styles.stageBody}
            ref={stageBodyRef}
            tabIndex={-1}
            role="region"
            aria-label={
              phase === "setup"
                ? "Preparación de la práctica"
                : phase === "chat"
                  ? "Sesión de práctica"
                  : "Feedback de la sesión"
            }
          >
            {phase === "setup" ? (
              <>
                {pendingDraft ? (
                  <div
                    className={styles.recoveryBanner}
                    role="region"
                    aria-label="Recuperar sesión anterior"
                  >
                    <div className={styles.recoveryHead}>
                      <Tag tone="accent" variant="mono">
                        Borrador guardado
                      </Tag>
                      <p className={styles.recoveryTitle}>Tienes una sesión sin terminar</p>
                    </div>
                    <p className={styles.muted}>
                      Modo «{getModeMeta(pendingDraft.mode).title}»,{" "}
                      {formatClock(pendingDraft.seconds)}, {countUserTurns(pendingDraft.messages)}{" "}
                      {countUserTurns(pendingDraft.messages) === 1 ? "respuesta" : "respuestas"}
                      {pendingDraft.notes.trim() ? ", con notas" : ""}. Puedes retomarla donde la
                      dejaste (el cronómetro empezará en pausa) o descartarla.
                    </p>
                    <div className={styles.recoveryActions}>
                      <Button onClick={resumeDraft}>Retomar sesión</Button>
                      <Button variant="ghost" onClick={discardDraft}>
                        Descartar borrador
                      </Button>
                    </div>
                  </div>
                ) : null}
                {selectedQuestion ? (
                  <section
                    className={styles.selectedQuestion}
                    aria-labelledby="selected-question-topic"
                    data-testid="selected-question-banner"
                  >
                    <div className={styles.selectedQuestionHead}>
                      <Tag tone="accent" variant="mono">
                        Pregunta elegida
                      </Tag>
                      <p className={styles.muted}>
                        La IA abrirá la sesión con esta pregunta del banco.
                      </p>
                    </div>
                    <h2 id="selected-question-topic" className={styles.selectedQuestionTopic}>
                      {selectedQuestion.topic}
                    </h2>
                    <p className={styles.selectedQuestionText}>{selectedQuestion.text}</p>
                    <div className={styles.selectedQuestionActions}>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          markSelectedQuestionDismissed();
                          setSelectedQuestion(null);
                        }}
                        data-testid="clear-selected-question"
                      >
                        Practicar en modo libre
                      </Button>
                    </div>
                  </section>
                ) : null}
                <div className={styles.demoHead}>
                  <Tag variant="mono">Ejemplo</Tag>
                  <p className={styles.muted}>
                    Así suena una sesión de «{modeInfo.title}». Datos inventados.
                  </p>
                </div>
                {mode === "consultoria" ? (
                  <Bubbles messages={DEFAULT_DEMO} />
                ) : demoTranscript.value ? (
                  <Bubbles messages={demoTranscript.value} />
                ) : demoTranscript.status === "error" ? (
                  <div className={styles.errorBox}>
                    <Notice tone="alert">
                      No se ha podido cargar el ejemplo de este modo. Revisa tu conexión e inténtalo
                      de nuevo.
                    </Notice>
                    <Button variant="secondary" onClick={demoTranscript.retry}>
                      Reintentar
                    </Button>
                  </div>
                ) : (
                  <p className={styles.muted} role="status">
                    Cargando ejemplo...
                  </p>
                )}
                <div className={styles.startRow}>
                  <div className={styles.startActions}>
                    <Button size="lg" onClick={start} disabled={!stored}>
                      Empezar la práctica
                    </Button>
                    <Button
                      variant="secondary"
                      aria-expanded={showSampleFeedback}
                      data-testid="toggle-sample-feedback"
                      onClick={() => setShowSampleFeedback((prev) => !prev)}
                    >
                      {showSampleFeedback
                        ? "Ocultar ejemplo de feedback"
                        : "Ver ejemplo de feedback"}
                    </Button>
                  </div>
                  {!stored ? (
                    <p className={styles.muted}>
                      Guarda una clave de {PROVIDERS[provider].label} para empezar.
                    </p>
                  ) : (
                    <p className={styles.muted}>
                      Usaré {PROVIDERS[provider].label} con el modelo <code>{model}</code>.
                    </p>
                  )}
                </div>
                {showSampleFeedback ? (
                  <div className={styles.sampleFeedback} data-testid="sample-feedback-preview">
                    <div className={styles.demoHead}>
                      <Tag tone="accent" variant="mono">
                        Ejemplo de feedback
                      </Tag>
                      <p className={styles.muted}>
                        Vista previa con datos ficticios de cómo se evalúa «{modeInfo.title}» al
                        terminar.
                      </p>
                    </div>
                    {sampleFeedback.value && feedbackCards.value ? (
                      <feedbackCards.value feedback={sampleFeedback.value[mode]} />
                    ) : sampleFeedback.status === "error" || feedbackCards.status === "error" ? (
                      <div className={styles.errorBox}>
                        <Notice tone="alert">
                          No se ha podido cargar el ejemplo de feedback. Revisa tu conexión e
                          inténtalo de nuevo.
                        </Notice>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            if (sampleFeedback.status === "error") sampleFeedback.retry();
                            if (feedbackCards.status === "error") feedbackCards.retry();
                          }}
                        >
                          Reintentar
                        </Button>
                      </div>
                    ) : (
                      <p className={styles.muted} role="status">
                        Cargando ejemplo de feedback...
                      </p>
                    )}
                  </div>
                ) : null}
              </>
            ) : null}

            {phase === "chat" ? (
              <>
                <div className={styles.chatHeader}>
                  <SessionClock
                    clock={clock}
                    onPause={(pausedAt) => {
                      persistDraft(mode, messages, pausedAt);
                    }}
                  />
                  <Button
                    variant="secondary"
                    aria-expanded={rubricOpen}
                    aria-controls={rubricDrawerId}
                    onClick={() => setRubricOpen((prev) => !prev)}
                  >
                    {rubricOpen ? "Ocultar rúbrica y notas" : "Rúbrica y notas"}
                  </Button>
                </div>
                <div className={rubricOpen ? styles.chatWorkspaceOpen : styles.chatWorkspace}>
                  <div className={styles.chatMain}>
                    <Bubbles messages={messages} streaming={streaming} />
                    {pendingAction && !streaming ? (
                      <p className={styles.muted} role="status">
                        {pendingAction === "feedback"
                          ? "Generando feedback…"
                          : "El entrevistador está pensando…"}
                      </p>
                    ) : null}
                    {activeError ? (
                      <div className={styles.errorBox}>
                        <Notice tone="alert">{activeError}</Notice>
                        {isMissingKeyError ||
                        failedAction === "feedback" ||
                        (failedAction === "chat" && lastIsUser) ? (
                          <div className={styles.errorActions}>
                            {isMissingKeyError ? (
                              <Button
                                variant="secondary"
                                onClick={() => keyStepRef.current?.focusKeyEntry()}
                                disabled={busy}
                              >
                                Ir a tu clave de IA
                              </Button>
                            ) : null}
                            {failedAction === "feedback" ? (
                              <Button
                                variant="secondary"
                                onClick={() => void finish()}
                                disabled={busy}
                              >
                                Reintentar
                              </Button>
                            ) : failedAction === "chat" && lastIsUser ? (
                              <Button
                                variant="secondary"
                                onClick={() => void run(messages)}
                                disabled={busy}
                              >
                                Reintentar
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                    {composer.value ? (
                      <composer.value
                        busy={busy}
                        onSend={send}
                        onStop={() => abort.current?.abort()}
                        readAloud={readAloud}
                        onReadAloud={changeReadAloud}
                      />
                    ) : composer.status === "error" ? (
                      <div className={styles.errorBox}>
                        <Notice tone="alert">
                          No se ha podido cargar el editor de respuesta. Revisa tu conexión e
                          inténtalo de nuevo.
                        </Notice>
                        <Button variant="secondary" onClick={composer.retry}>
                          Reintentar
                        </Button>
                      </div>
                    ) : (
                      <p className={styles.muted} role="status">
                        Cargando editor de respuesta...
                      </p>
                    )}
                  </div>
                  {rubricOpen ? (
                    <RubricDrawer
                      id={rubricDrawerId}
                      modeInfo={modeInfo}
                      notes={notes}
                      onNotesChange={handleNotesChange}
                    />
                  ) : null}
                </div>
                <div className={styles.toolbar}>
                  {confirmingReset ? (
                    <div
                      ref={resetConfirmGroupRef}
                      tabIndex={-1}
                      role="group"
                      aria-label="Confirmar reinicio"
                      className={styles.confirm}
                    >
                      <p className={styles.muted}>
                        ¿Empezar de nuevo? Se perderá la conversación actual.
                      </p>
                      <Button variant="danger" onClick={reset}>
                        Sí, empezar de nuevo
                      </Button>
                      <Button variant="ghost" onClick={() => setConfirmingReset(false)}>
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Button
                        variant="secondary"
                        onClick={() => void finish()}
                        disabled={busy || userTurns < 1}
                      >
                        Terminar y pedir feedback
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => void download()}
                        disabled={userTurns < 1}
                      >
                        Descargar transcripción
                      </Button>
                      <Button
                        ref={resetTriggerRef}
                        variant="ghost"
                        onClick={() => setConfirmingReset(true)}
                      >
                        Empezar de nuevo
                      </Button>
                    </>
                  )}
                </div>
              </>
            ) : null}

            {phase === "feedback" ? (
              <>
                {feedback ? (
                  feedbackCards.value ? (
                    <feedbackCards.value feedback={feedback} />
                  ) : feedbackCards.status === "error" ? (
                    <div className={styles.errorBox}>
                      <Notice tone="alert">
                        No se ha podido cargar la vista de feedback. Revisa tu conexión e inténtalo
                        de nuevo.
                      </Notice>
                      <Button variant="secondary" onClick={feedbackCards.retry}>
                        Reintentar
                      </Button>
                    </div>
                  ) : (
                    <p className={styles.muted} role="status">
                      Cargando feedback...
                    </p>
                  )
                ) : (
                  <div className={styles.rawFeedback}>
                    <Notice tone="alert">
                      No hemos podido convertir la respuesta en tarjetas. Aquí tienes el texto tal
                      cual.
                    </Notice>
                    <p className={styles.said}>{rawFeedback}</p>
                  </div>
                )}
                {saved === "yes" ? (
                  <p className={styles.muted} role="status">
                    Puntuaciones guardadas (sin la conversación). Las ves y las borras en «Tu
                    progreso», más abajo.
                  </p>
                ) : saved === "no" ? (
                  <p className={styles.muted} role="status">
                    Tu navegador no deja guardar el historial; esta sesión no quedará registrada.
                  </p>
                ) : null}
                <div className={styles.toolbar}>
                  <Button onClick={() => void download()}>Descargar transcripción</Button>
                  <Button variant="secondary" onClick={reset}>
                    Nueva sesión
                  </Button>
                </div>
              </>
            ) : null}
            {phase !== "chat" && activeError ? <Notice tone="alert">{activeError}</Notice> : null}
          </div>
        </div>
      </div>
      <div className={styles.below}>
        {historyPanel.value ? (
          <historyPanel.value history={history} />
        ) : historyPanel.status === "error" ? (
          <div className={styles.errorBox}>
            <Notice tone="alert">
              No se ha podido cargar tu historial de sesiones. Revisa tu conexión e inténtalo de
              nuevo.
            </Notice>
            <Button variant="secondary" onClick={historyPanel.retry}>
              Reintentar
            </Button>
          </div>
        ) : null}
      </div>
    </>
  );
}
