"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  canReadAloud,
  explainSpeechError,
  getRecognitionCtor,
  readResults,
  SPEECH_LANG,
  type RecognitionLike,
} from "@/lib/practice/voice";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Form";
import styles from "./practice.module.css";

const never = () => () => {};

/** True only in the browser, only if the API exists. The server and first render say false. */
function useCanDictate(): boolean {
  return useSyncExternalStore(
    never,
    () => getRecognitionCtor(window) !== null,
    () => false,
  );
}

function useCanReadAloud(): boolean {
  return useSyncExternalStore(
    never,
    () => canReadAloud(window),
    () => false,
  );
}

/**
 * Push-to-talk dictation: the mic opens only when the user presses the button and closes when they
 * press it again (or the browser ends it). Recognised text goes to `onFinal`, which puts it in the
 * answer box: it is never sent by itself.
 */
export function useDictation(onFinal: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState("");
  const rec = useRef<RecognitionLike | null>(null);
  const finalRef = useRef(onFinal);
  useEffect(() => {
    finalRef.current = onFinal;
  });
  // Leaving the page closes the mic.
  useEffect(() => () => rec.current?.abort(), []);

  function stop() {
    rec.current?.stop();
  }

  function start() {
    const Ctor = getRecognitionCtor(window);
    if (!Ctor) return;
    setProblem("");
    const r = new Ctor();
    r.lang = SPEECH_LANG;
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      const { final, interim: soFar } = readResults(e);
      if (final) finalRef.current(final);
      setInterim(soFar);
    };
    r.onerror = (e) => setProblem(explainSpeechError(e.error));
    r.onend = () => {
      rec.current = null;
      setListening(false);
      setInterim("");
    };
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      rec.current = null;
      setProblem(explainSpeechError("other"));
    }
  }

  return { listening, interim, problem, toggle: () => (listening ? stop() : start()), stop };
}

type Dictation = ReturnType<typeof useDictation>;

/**
 * Voice controls under the answer box: dictation button and the optional "read replies aloud"
 * switch. Each half hides itself where the browser does not support it, and nothing starts
 * until the user asks.
 */
export function VoiceBar({
  d,
  readAloud,
  onReadAloud,
}: {
  d: Dictation;
  readAloud: boolean;
  onReadAloud: (on: boolean) => void;
}) {
  const canDictate = useCanDictate();
  const canSpeak = useCanReadAloud();
  if (!canDictate && !canSpeak) return null;
  return (
    <div className={styles.voice}>
      <div className={styles.voiceRow}>
        {canDictate ? (
          <Button
            variant="secondary"
            aria-pressed={d.listening}
            onClick={d.toggle}
            data-listening={d.listening || undefined}
          >
            {d.listening ? "Parar de hablar" : "Hablar"}
          </Button>
        ) : null}
        {canSpeak ? (
          <Checkbox checked={readAloud} onChange={(e) => onReadAloud(e.target.checked)}>
            Leer en voz alta las respuestas
          </Checkbox>
        ) : null}
      </div>
      {canDictate ? (
        <>
          <p className={styles.muted} role="status">
            {d.listening
              ? "Escuchando. Habla con calma; el texto aparece arriba y lo puedes corregir antes de enviar."
              : d.problem}
          </p>
          {d.interim ? (
            <p className={styles.interim} aria-hidden="true">
              {d.interim}
            </p>
          ) : null}
          <p className={styles.muted}>
            El dictado lo hace tu navegador. Según cuál uses, el audio puede viajar al servicio de
            voz de su fabricante; Path nunca lo recibe.
          </p>
        </>
      ) : null}
    </div>
  );
}
