"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AiDisclosure } from "@/components/byok/AiDisclosure";
import { useFocusOnTransition } from "@/lib/a11y/focus";
import type { ChatMessage } from "@/lib/byok";
import { START_MESSAGE } from "@/lib/practice/modes";
import { appendDictation } from "@/lib/practice/voice";
import { Button, usePageAction } from "@/components/ui";
import styles from "./practice.module.css";
import { useDictation, VoiceBar } from "./Voice";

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
      <AiDisclosure />
      <div
        ref={log}
        role="log"
        aria-live="polite"
        aria-busy={Boolean(streaming)}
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
  onSend: (text: string) => boolean | void;
  onStop: () => void;
  readAloud: boolean;
  onReadAloud: (on: boolean) => void;
}) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const stopBtnRef = useRef<HTMLButtonElement>(null);
  const dictation = useDictation((t) => setText((cur) => appendDictation(cur, t)));

  useFocusOnTransition(busy, busy ? stopBtnRef : textareaRef);

  function send() {
    const value = text.trim();
    if (!value || busy) return;
    // The mic closes with the send: dictation never keeps listening into the next turn.
    dictation.stop();
    if (onSend(value) !== false) setText("");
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
        ref={textareaRef}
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
          <Button ref={stopBtnRef} variant="secondary" onClick={onStop}>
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
