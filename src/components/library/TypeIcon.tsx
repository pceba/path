import type { ResourceType } from "../../../content/catalog";
import { Icon, type IconName } from "../icons";

const NAMES: Record<ResourceType, IconName> = {
  guia: "type-guide",
  "web-oficial": "type-web",
  casos: "type-cases",
  libro: "type-book",
  curso: "type-course",
  podcast: "type-podcast",
  newsletter: "type-newsletter",
  comunidad: "type-community",
};

/** Small line icon per resource type (U4 `Icon` set). Decorative. */
export function TypeIcon({ type, className }: { type: ResourceType; className?: string }) {
  return <Icon name={NAMES[type]} className={className} />;
}
