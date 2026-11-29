/**
 * Web Speech API helpers. Both halves are free and run in the browser: dictation
 * (`SpeechRecognition`) and read-aloud (`speechSynthesis`). Neither ever starts by itself.
 * Browser support varies, so everything here feature-detects and the UI hides what is missing.
 */

/** The small subset of the recognition API we use (TypeScript's DOM lib does not ship it). */
export type RecognitionResultLike = { isFinal: boolean; 0: { transcript: string } };
export type RecognitionEventLike = {
  resultIndex: number;
  results: { length: number; [i: number]: RecognitionResultLike };
};
export type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
export type RecognitionCtor = new () => RecognitionLike;

export const SPEECH_LANG = "es-ES";

type SpeechWindow = {
  SpeechRecognition?: RecognitionCtor;
  webkitSpeechRecognition?: RecognitionCtor;
  speechSynthesis?: unknown;
  SpeechSynthesisUtterance?: unknown;
};

export function getRecognitionCtor(win: object | undefined): RecognitionCtor | null {
  const w = win as SpeechWindow | undefined;
  return w?.SpeechRecognition ?? w?.webkitSpeechRecognition ?? null;
}

export function canReadAloud(win: object | undefined): boolean {
  const w = win as SpeechWindow | undefined;
  return Boolean(w?.speechSynthesis && w.SpeechSynthesisUtterance);
}

/**
 * Adds dictated text to what is already in the box: one space between, none at the start, and a
 * trailing space already present is not doubled. The result is still editable by the user.
 */
export function appendDictation(current: string, dictated: string): string {
  const add = dictated.trim();
  if (!add) return current;
  if (!current.trim()) return add;
  return /\s$/.test(current) ? current + add : `${current} ${add}`;
}

/** Splits the new results of one event into the final text and the still-changing text. */
export function readResults(e: RecognitionEventLike): { final: string; interim: string } {
  let final = "";
  let interim = "";
  for (let i = e.resultIndex; i < e.results.length; i++) {
    const r = e.results[i];
    if (!r) continue;
    if (r.isFinal) final += r[0].transcript;
    else interim += r[0].transcript;
  }
  return { final, interim };
}

/** Plain Spanish for a recognition error code; "" means stay silent (nothing useful to say). */
export function explainSpeechError(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Tu navegador no ha dado permiso al micrófono. Puedes activarlo en los ajustes del sitio o escribir tu respuesta.";
    case "audio-capture":
      return "No encuentro ningún micrófono. Revisa que esté conectado o escribe tu respuesta.";
    case "network":
      return "El reconocimiento de voz de tu navegador necesita conexión. Puedes seguir escribiendo.";
    case "language-not-supported":
      return "Tu navegador no reconoce el español para dictar. Puedes seguir escribiendo.";
    case "no-speech":
    case "aborted":
      return "";
    default:
      return "El dictado se ha parado por un error del navegador. Puedes seguir escribiendo.";
  }
}

/** Reads one reply aloud in Spanish. Replaces anything still being spoken. Never throws. */
export function speak(text: string): void {
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LANG;
    synth.speak(utterance);
  } catch {
    /* No voices or blocked: reading aloud is optional, the text is on screen. */
  }
}

export function stopSpeaking(): void {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* Nothing to stop. */
  }
}
