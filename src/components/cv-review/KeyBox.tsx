"use client";

import { useState } from "react";
import { maskKey, PROVIDER_IDS, PROVIDERS, type ProviderId } from "@/lib/byok";
import { removeKey, storeKey, type StoredKey } from "@/lib/byok/use-key";
import { Button, Checkbox, Field, Input, Panel, Segmented, toast } from "@/components/ui";
import styles from "./cv-review.module.css";

/**
 * Provider, key and model for the CV review. Same rules as `/practica`: the key goes into a
 * plain input (no `<form>`, no `name`), to sessionStorage or, if asked, localStorage, and later
 * straight to the provider from `fetch`. It never reaches our server.
 */
export function KeyBox({
  provider,
  onProvider,
  model,
  onModel,
  stored,
  disabled,
}: {
  provider: ProviderId;
  onProvider: (p: ProviderId) => void;
  model: string;
  onModel: (m: string) => void;
  stored: StoredKey;
  disabled: boolean;
}) {
  const info = PROVIDERS[provider];
  const [draft, setDraft] = useState("");
  const [remember, setRemember] = useState(false);

  function save() {
    const key = draft.trim();
    if (!key) return;
    if (storeKey(provider, key, remember)) {
      setDraft("");
      toast(remember ? "Clave guardada en este navegador" : "Clave guardada para esta pestaña");
    } else {
      toast("Tu navegador no deja guardar la clave. Funcionará hasta que recargues.");
    }
  }

  return (
    <Panel title="3. Tu clave de IA">
      <div className={styles.stack}>
        <Segmented
          label="Proveedor"
          value={provider}
          onChange={onProvider}
          options={PROVIDER_IDS.map((id) => ({ value: id, label: PROVIDERS[id].label }))}
        />
        <p className={styles.muted}>{info.blurb}</p>

        {stored ? (
          <div className={styles.keyOk}>
            <p className={styles.keyLine}>
              <span className={styles.dot} aria-hidden="true" />
              Clave guardada <code>{maskKey(stored.key)}</code>
              <span className={styles.muted}>
                {stored.remembered ? " · recordada en este navegador" : " · solo en esta pestaña"}
              </span>
            </p>
            <Button
              variant="secondary"
              disabled={disabled}
              onClick={() => {
                removeKey(provider);
                toast("Clave borrada de este navegador");
              }}
            >
              Borrar clave
            </Button>
          </div>
        ) : (
          <div className={styles.keyForm}>
            <Field
              id="cv-api-key"
              label={`Clave de ${info.label}`}
              hint="Se queda en tu navegador. Path no la ve ni la guarda."
            >
              <Input
                id="cv-api-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="off"
                placeholder={info.keyPlaceholder}
                aria-describedby="cv-api-key-hint"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    save();
                  }
                }}
              />
            </Field>
            <Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)}>
              Recordar en este navegador
            </Checkbox>
            <Button onClick={save} disabled={!draft.trim()}>
              Guardar clave
            </Button>
          </div>
        )}

        <Field id="cv-api-model" label="Modelo" hint="Puedes cambiarlo por otro que tengas activo.">
          <Input
            id="cv-api-model"
            value={model}
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            onChange={(e) => onModel(e.target.value)}
            aria-describedby="cv-api-model-hint"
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
          <strong>Quién paga:</strong> tu proveedor te factura la llamada según el modelo. Una
          revisión es una sola petición con un CV; pon un límite de gasto en la consola y borra la
          clave cuando termines.
        </p>
      </div>
    </Panel>
  );
}
