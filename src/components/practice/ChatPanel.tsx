"use client";

import { useEffect, useRef } from "react";
import { AiDisclosure } from "@/components/byok/AiDisclosure";
import type { ChatMessage } from "@/lib/byok/types";
import { START_MESSAGE } from "@/lib/practice/mode-meta";
import styles from "./practice.module.css";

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
