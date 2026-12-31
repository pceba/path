"use client";

import { useId, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Form";
import { useReturnFocus } from "@/lib/a11y/focus";
import { MAX_NAME, MAX_PROFILES, activeSlot, type ProfileBook } from "@/lib/match/profiles";
import styles from "./encaje.module.css";

function RenameProfileForm({
  inputId,
  initialName,
  nameInputRef,
  onSave,
  onCancel,
}: {
  inputId: string;
  initialName: string;
  nameInputRef: RefObject<HTMLInputElement | null>;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initialName);

  return (
    <form
      className={styles.inlineForm}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
      }}
    >
      <label htmlFor={inputId} className={styles.inlineLabel}>
        Nombre del perfil
      </label>
      <Input
        id={inputId}
        ref={nameInputRef}
        value={draft}
        maxLength={MAX_NAME}
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className={styles.actions}>
        <Button type="submit" variant="primary">
          Guardar nombre
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

/**
 * Up to three named profiles, one active. Switching is a chip group (a "choose one" with names
 * the person wrote); rename and delete are inline, no browser prompt. `message` is a polite
 * live region that says what just changed.
 */
export function ProfileSwitcher({
  book,
  message,
  onSwitch,
  onAdd,
  onRename,
  onRemove,
}: {
  book: ProfileBook;
  message: string;
  onSwitch: (id: string) => void;
  onAdd: () => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
}) {
  const active = activeSlot(book);
  const [mode, setMode] = useState<"idle" | "rename" | "remove">("idle");
  const [renameOpener, setRenameOpener] = useState<"rename" | "duplicate">("rename");
  const nameInput = useRef<HTMLInputElement>(null);
  const removeConfirmRef = useRef<HTMLDivElement>(null);
  const renameTriggerRef = useRef<HTMLButtonElement>(null);
  const duplicateTriggerRef = useRef<HTMLButtonElement>(null);
  const removeTriggerRef = useRef<HTMLButtonElement>(null);
  const activeChipRef = useRef<HTMLButtonElement>(null);
  const inputId = useId();
  const full = book.profiles.length >= MAX_PROFILES;

  useReturnFocus(
    mode === "rename",
    renameOpener === "duplicate" ? duplicateTriggerRef : renameTriggerRef,
    activeChipRef,
    {
      initialFocusRef: nameInput,
      onOpenFocus: (el) => {
        el.focus();
        (el as HTMLInputElement).select();
      },
    },
  );
  useReturnFocus(mode === "remove", removeTriggerRef, activeChipRef, {
    initialFocusRef: removeConfirmRef,
  });

  return (
    <section className={styles.versions} aria-labelledby={`${inputId}-title`}>
      <h3 id={`${inputId}-title`} className={styles.subTitle}>
        Tus perfiles
      </h3>
      <p className={styles.help}>
        Guarda hasta {MAX_PROFILES} versiones, por ejemplo una por sector. El perfil activo es el
        que ordena las ofertas.
      </p>
      <div role="group" aria-label="Perfil activo" className={styles.chips}>
        {book.profiles.map((p) => (
          <Chip
            key={p.id}
            ref={p.id === book.activeId ? activeChipRef : undefined}
            pressed={p.id === book.activeId}
            onClick={() => {
              setMode("idle");
              onSwitch(p.id);
            }}
          >
            {p.name}
          </Chip>
        ))}
      </div>

      {mode === "rename" ? (
        <RenameProfileForm
          key={`${active.id}:${active.name}`}
          inputId={inputId}
          initialName={active.name}
          nameInputRef={nameInput}
          onSave={(name) => {
            onRename(active.id, name);
            setMode("idle");
          }}
          onCancel={() => setMode("idle")}
        />
      ) : mode === "remove" ? (
        <div
          ref={removeConfirmRef}
          tabIndex={-1}
          className={styles.inlineForm}
          role="group"
          aria-label="Confirmar eliminación"
        >
          <p className={styles.help}>
            ¿Eliminar «{active.name}»? Se borra de este navegador y no se puede deshacer.
          </p>
          <div className={styles.actions}>
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                setMode("idle");
                onRemove(active.id);
              }}
            >
              Sí, eliminar «{active.name}»
            </Button>
            <Button type="button" variant="ghost" onClick={() => setMode("idle")}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          <Button
            ref={renameTriggerRef}
            type="button"
            variant="secondary"
            onClick={() => {
              setRenameOpener("rename");
              setMode("rename");
            }}
          >
            Renombrar
          </Button>
          <Button
            ref={duplicateTriggerRef}
            type="button"
            variant="secondary"
            disabled={full}
            onClick={() => {
              onAdd();
              setRenameOpener("duplicate");
              setMode("rename");
            }}
          >
            Duplicar como perfil nuevo
          </Button>
          {book.profiles.length > 1 ? (
            <Button
              ref={removeTriggerRef}
              type="button"
              variant="ghost"
              onClick={() => setMode("remove")}
            >
              Eliminar este perfil
            </Button>
          ) : null}
        </div>
      )}
      {full ? <p className={styles.meta}>Ya tienes {MAX_PROFILES} perfiles, el máximo.</p> : null}
      <p className="sr-only" role="status" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
