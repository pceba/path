"use client";

import { useImperativeHandle, useRef, useState, type ReactNode, type RefObject } from "react";
import { focusElement, isFocusableElement, useFocusOnTransition } from "@/lib/a11y/focus";
import { maskKey, PROVIDER_IDS, PROVIDERS, type ProviderId } from "@/lib/byok";
import { removeKey, storeKey, type StoredKey } from "@/lib/byok/use-key";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input } from "@/components/ui/Form";
import { Segmented } from "@/components/ui/Segmented";
import { toast } from "@/components/ui/Toast";
import { Step } from "@/components/tool-steps/Steps";
import styles from "./key-step.module.css";

/** Short names for the narrow layout; the full name always appears in the key field label. */
const SHORT_LABEL: Record<ProviderId, string> = {
  gemini: "Gemini",
  anthropic: "Claude",
  openai: "OpenAI",
};

export type KeyStepHandle = {
  /** Scrolls `KeyStep` into view and focuses the key input or active provider selector. */
  focusKeyEntry: () => void;
};

/**
 * The "Tu clave de IA" step of every tool that calls a model: provider, key and model name.
 * The key goes into a plain input (no `<form>`, no `name`), so it can never be submitted or end up
 * in a URL: it is kept in sessionStorage (or localStorage if the user asks) and later sent straight
 * to the provider from `fetch`. It never reaches our server.
 */
export function KeyStep({
  n,
  size = "split",
  idPrefix = "",
  provider,
  onProvider,
  model,
  onModel,
  stored,
  disabled = false,
  cost,
  focusRef,
}: {
  n: number;
  /** `stack` is the narrow column: head above, short provider names. */
  size?: "split" | "stack";
  idPrefix?: string;
  provider: ProviderId;
  onProvider: (p: ProviderId) => void;
  model: string;
  onModel: (m: string) => void;
  stored: StoredKey;
  disabled?: boolean;
  /** Who pays and how much, in the words of the tool. */
  cost: ReactNode;
  /** Optional imperative handle so callers can scroll to and focus key entry during recovery. */
  focusRef?: RefObject<KeyStepHandle | null>;
}) {
  const info = PROVIDERS[provider];
  const keyId = `${idPrefix}api-key`;
  const modelId = `${idPrefix}api-model`;
  const [draft, setDraft] = useState("");
  const [remember, setRemember] = useState(false);
  const deleteBtnRef = useRef<HTMLButtonElement>(null);
  const keyInputRef = useRef<HTMLInputElement>(null);
  const segWrapRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef(false);

  useImperativeHandle(
    focusRef,
    () => ({
      focusKeyEntry() {
        const input = keyInputRef.current;
        if (input && isFocusableElement(input)) {
          input.scrollIntoView?.({ block: "center" });
          focusElement(input);
          return;
        }
        const radio = segWrapRef.current?.querySelector<HTMLElement>(
          '[role="radio"][aria-checked="true"], [role="radio"]',
        );
        if (radio && isFocusableElement(radio)) {
          radio.scrollIntoView?.({ block: "center" });
          focusElement(radio);
        }
      },
    }),
    [],
  );

  useFocusOnTransition(Boolean(stored), stored ? deleteBtnRef : keyInputRef, {
    shouldFocus: () => {
      if (!pendingFocusRef.current) return false;
      pendingFocusRef.current = false;
      return true;
    },
  });

  function save() {
    if (disabled) return;
    const key = draft.trim();
    if (!key) return;
    pendingFocusRef.current = true;
    const persisted = storeKey(provider, key, remember);
    setDraft("");
    if (persisted) {
      toast(remember ? "Clave guardada en este navegador" : "Clave guardada para esta pestaña");
    } else {
      toast("Tu navegador no deja guardar la clave. Funcionará hasta que recargues.");
    }
  }

  return (
    <Step
      n={n}
      size={size}
      title="Tu clave de IA"
      note="Elige proveedor, pega tu clave de API y ajusta el modelo si quieres."
    >
      <div className={styles.segWrap} ref={segWrapRef}>
        <Segmented
          label="Proveedor"
          options={PROVIDER_IDS.map((id) => ({
            value: id,
            label: size === "stack" ? SHORT_LABEL[id] : PROVIDERS[id].label,
          }))}
          value={provider}
          onChange={onProvider}
          disabled={disabled}
        />
      </div>
      <p className={styles.muted}>{info.blurb}</p>

      {stored ? (
        <div className={styles.key}>
          <p className={styles.keyLine}>
            <span className={styles.dot} aria-hidden="true" />
            Clave guardada <code>{maskKey(stored.key)}</code>
            <span className={styles.muted}>
              {stored.storage === "local"
                ? ", recordada en este navegador"
                : stored.storage === "memory"
                  ? ", solo hasta que recargues"
                  : ", solo en esta pestaña"}
            </span>
          </p>
          <Button
            ref={deleteBtnRef}
            variant="secondary"
            disabled={disabled}
            onClick={() => {
              pendingFocusRef.current = true;
              removeKey(provider);
              toast("Clave borrada de este navegador");
            }}
          >
            Borrar clave
          </Button>
        </div>
      ) : (
        <div className={styles.key}>
          <Field
            id={keyId}
            label={`Clave de ${info.label}`}
            hint="Pégala desde la consola de tu proveedor y pulsa Guardar clave para activarla."
          >
            <Input
              ref={keyInputRef}
              id={keyId}
              type="password"
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="off"
              placeholder={info.keyPlaceholder}
              aria-describedby={`${keyId}-hint`}
              value={draft}
              disabled={disabled}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  save();
                }
              }}
            />
          </Field>
          <Checkbox
            checked={remember}
            disabled={disabled}
            onChange={(e) => setRemember(e.target.checked)}
          >
            Recordar en este navegador
          </Checkbox>
          <Button onClick={save} disabled={disabled || !draft.trim()}>
            Guardar clave
          </Button>
        </div>
      )}

      <Field id={modelId} label="Modelo" hint="Puedes cambiarlo por otro que tengas activo.">
        <Input
          id={modelId}
          value={model}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          onChange={(e) => onModel(e.target.value)}
          aria-describedby={`${modelId}-hint`}
        />
      </Field>

      <details className={styles.how}>
        <summary>¿Cómo consigo una clave de {info.label}?</summary>
        <ol>
          {info.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p>
          <a href={info.consoleUrl} target="_blank" rel="noopener noreferrer">
            Abrir la consola de {info.label} ↗
          </a>
        </p>
      </details>

      <p className={styles.cost}>
        <strong>Quién paga:</strong> {cost}
      </p>
    </Step>
  );
}
