"use client";

import { useSearchParams } from "next/navigation";
import { Notice } from "@/components/ui/Notice";

const STATUS_MESSAGES: Record<string, { tone: "status" | "alert"; text: string }> = {
  confirmado: {
    tone: "status",
    text: "Suscripción confirmada. Recibirás Path Semanal los domingos por la tarde cuando arranque la temporada.",
  },
  baja: {
    tone: "status",
    text: "Baja completada. Si estabas en la lista, hemos borrado tu correo y tus preferencias de forma permanente.",
  },
  "enlace-no-valido": {
    tone: "alert",
    text: "Ese enlace ya no es válido o ha caducado. Si quieres suscribirte, vuelve a enviar el formulario.",
  },
};

/**
 * Displays the `?estado=` status banner on `/semanal` inside a `<Suspense fallback={null}>`
 * boundary so the page remains statically prerendered.
 */
export function SemanalStatusNotice({ className }: { className?: string }) {
  const searchParams = useSearchParams();
  const estado = searchParams.get("estado");
  const statusBanner =
    estado !== null && Object.hasOwn(STATUS_MESSAGES, estado) ? STATUS_MESSAGES[estado] : undefined;

  if (!statusBanner) return null;

  return (
    <div className={className}>
      <Notice tone={statusBanner.tone}>{statusBanner.text}</Notice>
    </div>
  );
}
