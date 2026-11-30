import { Icon } from "../icons";

/** Small line icons for the tools (menu, palette, bottom bar). A thin wrapper over the icon set. */
export type ToolIconName =
  "fit" | "diagnostic" | "tracker" | "offers" | "alerts" | "practice" | "calendar" | "type-guide";

/** Decorative: always `aria-hidden` (the label sits next to it). */
export function ToolIcon({ name, className }: { name: ToolIconName; className?: string }) {
  return <Icon name={name} className={className} />;
}
