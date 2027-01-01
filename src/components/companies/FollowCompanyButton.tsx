"use client";

import type { MouseEvent } from "react";
import { Icon } from "@/components/icons";
import { useFollowedCompanies, type FollowableCompany } from "./useFollowedCompanies";
import styles from "./follow-company-button.module.css";

export interface FollowCompanyButtonProps {
  company: FollowableCompany;
  /** `"profile"` for the `/empresas/[slug]` header bar; `"card"` for `CompanyCard` tiles. */
  variant?: "profile" | "card";
  /** Optional controlled state passed by a parent list (`CompanyDirectory`) to avoid repeated hook work. */
  following?: boolean;
  busy?: boolean;
  onToggle?: (company: FollowableCompany) => void;
}

/**
 * One-click follow toggle («Seguir empresa» / «Siguiendo»). Uses `aria-pressed` with firm context
 * for screen readers and stops event propagation on cards so clicking never triggers card navigation.
 */
export function FollowCompanyButton({
  company,
  variant = "profile",
  following: controlledFollowing,
  busy: controlledBusy,
  onToggle,
}: FollowCompanyButtonProps) {
  const hook = useFollowedCompanies();
  const isControlled = controlledFollowing !== undefined && onToggle !== undefined;
  const following = isControlled ? controlledFollowing : hook.slugs.has(company.slug);
  const busy = isControlled ? Boolean(controlledBusy) : hook.busy === company.slug;

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    e.preventDefault();
    if (isControlled) onToggle(company);
    else void hook.toggle(company);
  }

  const cls = [styles.button, variant === "card" ? styles.card : "", following ? styles.active : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      className={cls}
      aria-pressed={following}
      aria-label={`Seguir empresa: ${company.name}`}
      disabled={busy}
      onClick={handleClick}
    >
      {following ? <Icon name="check" size={variant === "card" ? 14 : 16} /> : null}
      <span aria-hidden="true">{following ? "Siguiendo" : "Seguir empresa"}</span>
    </button>
  );
}
