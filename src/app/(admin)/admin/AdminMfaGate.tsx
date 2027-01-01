"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type SubmitEvent } from "react";
import { Field, Input } from "@/components/ui/Form";
import { announce } from "@/components/ui/LiveRegion";
import { Notice } from "@/components/ui/Notice";
import { useReturnFocus } from "@/lib/a11y/focus";
import { formatManualSecret, normalizeTotpCode, type AdminMfaGateMode } from "@/lib/admin/mfa";
import styles from "./admin.module.css";

export interface AdminMfaGateProps {
  initialMode: AdminMfaGateMode;
  initialFactorId: string | null;
}

interface EnrollResponse {
  ok?: boolean;
  mode?: AdminMfaGateMode;
  factorId?: string;
  qrCode?: string;
  secret?: string;
  error?: string;
}

interface VerifyResponse {
  ok?: boolean;
  error?: string;
}

export function AdminMfaGate({ initialMode, initialFactorId }: AdminMfaGateProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AdminMfaGateMode>(initialMode);
  const [factorId, setFactorId] = useState<string | null>(initialFactorId);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [loadingSetup, setLoadingSetup] = useState<boolean>(initialMode === "enroll");
  const [code, setCode] = useState<string>("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: "status" | "alert";
  } | null>(null);

  const enrollStartedRef = useRef<boolean>(false);
  const setupRequestedByUserRef = useRef<boolean>(false);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const loadingStatusRef = useRef<HTMLParagraphElement>(null);
  const retryBtnRef = useRef<HTMLButtonElement>(null);

  useReturnFocus(loadingSetup, codeInputRef, retryBtnRef, {
    initialFocusRef: loadingStatusRef,
    preventScroll: true,
    shouldReturnFocus: () => {
      if (!setupRequestedByUserRef.current) return false;
      setupRequestedByUserRef.current = false;
      return true;
    },
  });

  const startEnrollment = useCallback(async () => {
    setLoadingSetup(true);
    setFeedback(null);
    setCodeError(null);
    try {
      const res = await fetch("/api/admin/mfa/enroll", {
        method: "POST",
        headers: { "content-type": "application/json" },
      });
      const body = (await res.json()) as EnrollResponse;
      if (!res.ok || !body.ok) {
        setFeedback({
          tone: "alert",
          message:
            body.error ??
            "No hemos podido preparar el código de configuración ahora mismo. Inténtalo de nuevo.",
        });
        return;
      }

      if (body.mode === "verify" && body.factorId) {
        setMode("verify");
        setFactorId(body.factorId);
        setQrCode(null);
        setSecret(null);
        return;
      }

      if (body.factorId && body.qrCode && body.secret) {
        setMode("enroll");
        setFactorId(body.factorId);
        setQrCode(body.qrCode);
        setSecret(body.secret);
        return;
      }

      setFeedback({
        tone: "alert",
        message: "La respuesta de configuración llegó incompleta. Inténtalo de nuevo.",
      });
    } catch {
      setFeedback({
        tone: "alert",
        message: "Error de red al preparar la verificación en dos pasos. Inténtalo de nuevo.",
      });
    } finally {
      setLoadingSetup(false);
    }
  }, []);

  useEffect(() => {
    if (initialMode !== "enroll" || enrollStartedRef.current) return;
    enrollStartedRef.current = true;
    void startEnrollment();
  }, [initialMode, startEnrollment]);

  async function handleCopySecret() {
    if (!secret) return;
    setFeedback(null);
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("clipboard_unavailable");
      }
      await navigator.clipboard.writeText(secret);
      setFeedback({
        tone: "status",
        message: "Clave manual copiada al portapapeles.",
      });
    } catch {
      setFeedback({
        tone: "alert",
        message: "No hemos podido copiarla automáticamente. Selecciona y copia la clave a mano.",
      });
    }
  }

  async function handleVerify(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setCodeError(null);

    const normalized = normalizeTotpCode(code);
    if (!normalized) {
      setCodeError("Introduce un código de 6 dígitos de tu aplicación de autenticación.");
      codeInputRef.current?.focus();
      return;
    }

    if (!factorId) {
      setFeedback({
        tone: "alert",
        message: "La configuración de verificación aún no está lista. Inténtalo de nuevo.",
      });
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch("/api/admin/mfa/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ factorId, code: normalized }),
      });
      const body = (await res.json()) as VerifyResponse;
      if (!res.ok || !body.ok) {
        setCodeError(
          body.error ??
            "El código no es válido o ya ha caducado. Comprueba los 6 dígitos e inténtalo de nuevo.",
        );
        codeInputRef.current?.focus();
        return;
      }

      router.refresh();
    } catch {
      setFeedback({
        tone: "alert",
        message: "Error de red al comprobar el código. Inténtalo de nuevo.",
      });
      codeInputRef.current?.focus();
    } finally {
      setVerifying(false);
    }
  }

  const isEnrolling = mode === "enroll";

  return (
    <div className={styles.mfaGate}>
      <p className={styles.details}>
        {isEnrolling
          ? "Para entrar en el panel interno necesitas activar la verificación en dos pasos con una aplicación de autenticación (como Google Authenticator, Authy o 1Password)."
          : "Para entrar en el panel interno, introduce el código de 6 dígitos de tu aplicación de autenticación."}
      </p>

      {feedback ? (
        <div className={styles.mfaNoticeWrap}>
          <Notice tone={feedback.tone}>{feedback.message}</Notice>
        </div>
      ) : null}

      {isEnrolling ? (
        loadingSetup ? (
          <p ref={loadingStatusRef} tabIndex={-1} className={styles.meta} role="status">
            Preparando el código QR y la clave manual…
          </p>
        ) : qrCode && secret ? (
          <div className={styles.mfaSetup}>
            <ol className={styles.mfaSteps}>
              <li>
                Abre tu aplicación de autenticación y escanea este código QR o introduce la clave
                manual.
              </li>
              <li>Escribe abajo el código de 6 dígitos que genera la aplicación.</li>
            </ol>

            <div className={styles.mfaQrWrap}>
              <Image
                src={qrCode}
                alt="Código QR para activar la verificación en dos pasos en tu aplicación de autenticación"
                width={200}
                height={200}
                unoptimized
                className={styles.mfaQrImage}
              />
            </div>

            <div
              className={styles.mfaSecretBlock}
              role="group"
              aria-labelledby="admin-totp-secret-label"
            >
              <p className={styles.mfaSecretLabel} id="admin-totp-secret-label">
                Clave manual de configuración
              </p>
              <div className={styles.mfaSecretRow}>
                <code className={styles.mfaSecretCode}>{formatManualSecret(secret)}</code>
                <button type="button" className={styles.btn} onClick={handleCopySecret}>
                  Copiar clave
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.actions}>
            <button
              ref={retryBtnRef}
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              onClick={() => {
                setupRequestedByUserRef.current = true;
                announce("Preparando el código QR y la clave manual…", "polite");
                void startEnrollment();
              }}
            >
              Reintentar configuración
            </button>
          </div>
        )
      ) : null}

      {!isEnrolling || (qrCode && secret && !loadingSetup) ? (
        <form onSubmit={handleVerify} className={styles.mfaForm} noValidate>
          <Field
            id="admin-totp-code"
            label="Código de verificación"
            hint="Introduce los 6 dígitos que muestra tu aplicación de autenticación."
            error={codeError}
          >
            <Input
              ref={codeInputRef}
              id="admin-totp-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                if (codeError) setCodeError(null);
              }}
              disabled={verifying}
              required
            />
          </Field>

          <div className={styles.actions}>
            <button
              type="submit"
              className={`${styles.btn} ${styles.btnPrimary}`}
              disabled={verifying}
            >
              {verifying
                ? "Comprobando…"
                : isEnrolling
                  ? "Activar y entrar al panel"
                  : "Verificar y entrar"}
            </button>
            {isEnrolling ? (
              <button
                type="button"
                className={styles.btn}
                disabled={verifying || loadingSetup}
                onClick={() => {
                  setupRequestedByUserRef.current = true;
                  announce("Preparando el código QR y la clave manual…", "polite");
                  setCode("");
                  void startEnrollment();
                }}
              >
                Generar otro código QR
              </button>
            ) : null}
          </div>
        </form>
      ) : null}
    </div>
  );
}
