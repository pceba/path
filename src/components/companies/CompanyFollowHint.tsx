"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { useFollowedCompanies } from "./useFollowedCompanies";
import styles from "./follow-company-button.module.css";

/**
 * Quiet confirmation line shown below the profile header actions when the student follows this
 * employer, linking straight to `/cuenta/alertas` (or sign-in when signed out).
 */
export function CompanyFollowHint({ slug }: { slug: string }) {
  const followed = useFollowedCompanies();
  if (!followed.slugs.has(slug)) return null;

  return (
    <p className={styles.hint}>
      <Icon name="alerts" size={14} />
      {followed.isAccount ? (
        <span>
          Incluida en tus avisos semanales por email.{" "}
          <Link href="/cuenta/alertas">Gestionar alertas</Link>
        </span>
      ) : (
        <span>
          Guardada en este navegador.{" "}
          <Link href="/entrar?next=/cuenta/alertas">Inicia sesión para recibir avisos</Link>
        </span>
      )}
    </p>
  );
}
