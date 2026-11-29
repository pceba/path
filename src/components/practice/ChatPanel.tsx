"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ChatMessage } from "@/lib/byok";
import { START_MESSAGE } from "@/lib/practice/modes";
import { appendDictation } from "@/lib/practice/voice";
import { Button, usePageAction } from "@/components/ui";
import styles from "./practice.module.css";
import { useDictation, VoiceBar } from "./Voice";

/** The conversation. The `[INICIO]` marker that opens every session is never shown. */
export function Bubbles({ messages, streaming }: { messages: ChatMessage[]; streaming?: string }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, streaming]);

  const shown = messages.filter((m) => m.content !== START_MESSAGE);
  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="Conversación"
      className={styles.log}
      tabIndex={0}
    >
      {shown.map((m, i) => (
        <div key={i} className={`${styles.bubble} ${m.role === "user" ? styles.me : styles.them}`}>
          <p className={styles.who}>{m.role === "user" ? "Tú" : "Entrevistador"}</p>
          <p className={styles.said}>{m.content}</p>
        </div>
      ))}
      {streaming ? (
        <div className={`${styles.bubble} ${styles.them}`}>
          <p className={styles.who}>Entrevistador</p>
          <p className={styles.said}>{streaming}</p>
        </div>
      ) : null}
      <div ref={end} />
    </div>
  );
}

export function Composer({
  busy,
  onSend,
  onStop,
  readAloud,
  onReadAloud,
}: {
  busy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  readAloud: boolean;
  onReadAloud: (on: boolean) => void;
}) {
  const [text, setText] = useState("");
  const dictation = useDictation((t) => setText((cur) => appendDictation(cur, t)));

  function send() {
    const value = text.trim();
    if (!value || busy) return;
    // The mic closes with the send: dictation never keeps listening into the next turn.
    dictation.stop();
    setText("");
    onSend(value);
  }
  // On phones send/stop is the page's sticky action (PageActionSlot in the page).
  usePageAction(
    "primary",
    busy
      ? { label: "Detener", onAction: onStop, variant: "secondary" }
      : { label: "Enviar", onAction: send, disabled: !text.trim() },
  );
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends; Shift+Enter adds a line. IME composition (accents, dead keys) must not send.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className={styles.composer}>
      <label htmlFor="respuesta" className={styles.composerLabel}>
        Tu respuesta
      </label>
      <textarea
        id="respuesta"
        className={styles.textarea}
        rows={3}
        value={text}
        disabled={busy}
        placeholder="Escribe y pulsa Intro para enviar (Mayús + Intro para una línea nueva)"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <VoiceBar d={dictation} readAloud={readAloud} onReadAloud={onReadAloud} />
      <div className={styles.composerActions}>
        {busy ? (
          <Button variant="secondary" onClick={onStop}>
            Detener
          </Button>
        ) : (
          <Button onClick={send} disabled={!text.trim()}>
            Enviar
          </Button>
        )}
      </div>
    </div>
  );
}
