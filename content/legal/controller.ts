/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 *
 * Single source of truth for controller identity and operational retention constants used across
 * legal texts. Keep the placeholder fallbacks until Pablo supplies the final values (D4, D12) via
 * NEXT_PUBLIC_* environment variables or replaces them directly before public launch.
 */

// [pendiente de revisión legal]: confirm required LSSI art. 10 disclosures for a natural person
// pre-revenue vs once sponsorship revenue starts (D4), including contact address rules.
export const CONTROLLER_NAME =
  process.env.NEXT_PUBLIC_CONTROLLER_NAME?.trim() || "{{CONTROLLER_NAME}}";

export const CONTROLLER_ID = process.env.NEXT_PUBLIC_CONTROLLER_ID?.trim() || "{{CONTROLLER_ID}}";

export const CONTROLLER_ADDRESS =
  process.env.NEXT_PUBLIC_CONTROLLER_ADDRESS?.trim() || "{{CONTROLLER_ADDRESS}}";

// [pendiente de revisión legal]: dedicated contact email for users and authorities (D12; DSA arts. 11-12).
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "{{CONTACT_EMAIL}}";

/** Encrypted database backup retention window (days). */
export const BACKUP_RETENTION_DAYS = "30";

export function isPlaceholder(value: string): boolean {
  return value.includes("{{");
}

export function hasUnresolvedPlaceholders(): boolean {
  return [CONTROLLER_NAME, CONTROLLER_ID, CONTROLLER_ADDRESS, CONTACT_EMAIL].some(isPlaceholder);
}
