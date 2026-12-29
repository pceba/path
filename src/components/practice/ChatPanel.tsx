"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { ChatMessage } from "@/lib/byok";
import { START_MESSAGE } from "@/lib/practice/modes";
import { appendDictation } from "@/lib/practice/voice";
import { Button, usePageAction } from "@/components/ui";
import styles from "./practice.module.css";
import { useDictation, VoiceBar } from "./Voice";

/** AI Act art. 50 transparency notice kept directly above the conversation log. */
const AI_DISCLOSURE =
  "Estás hablando con una IA: responde el modelo de tu proveedor con tu clave. Puede equivocarse; contrasta lo importante.";

const AI_LABEL_STYLE: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "var(--space-2)",
  margin: 0,
  padding: "var(--space-2) var(--space-3)",
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius-md)",
  color: "var(--color-text-muted)",
  fontSize: "var(--text-xs)",
  lineHeight: 1.5,
};

const AI_DOT_STYLE: CSSProperties = {
  flexShrink: 0,
  width: "var(--space-2)",
  height: "var(--space-2)",
  marginTop: "var(--space-1-5)",
  borderRadius: "var(--radius-full)",
  background: "var(--color-accent)",
};

/** The conversation. The `[INICIO]` marker that opens every session is never shown. */
export function Bubbles({ messages, streaming }: { messages: ChatMessage[]; streaming?: string }) {
  const log = useRef<HTMLDivElement>(null);
  // Follow the conversation inside its own box: scrollIntoView would also move the whole page.
  useEffect(() => {
    const box = log.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages.length, streaming]);

  const shown = messages.filter((m) => m.content !== START_MESSAGE);
  return (
    <>
      <p style={AI_LABEL_STYLE}>
        <span aria-hidden="true" style={AI_DOT_STYLE} />
        <span>{AI_DISCLOSURE}</span>
      </p>
      <div
        ref={log}
        role="log"
        aria-live="polite"
        aria-label="Conversación"
        className={styles.log}
        tabIndex={0}
      >
        {shown.map((m, i) => (
          <div
            key={i}
            className={`${styles.bubble} ${m.role === "user" ? styles.me : styles.them}`}
          >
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
      </div>
    </>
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
