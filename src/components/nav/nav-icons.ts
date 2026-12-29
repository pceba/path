import type { IconName } from "../icons";
import { ROUTES } from "../ui/site-data";

/**
 * One icon per destination, shared by the header menus, the phone sheet and the overview cards.
 * Keyed by href so the navigation data stays plain text; a page without an entry gets the route.
 */
const NAV_ICONS: Record<string, IconName> = {
  [ROUTES.industries]: "map",
  [ROUTES.diagnostic]: "diagnostic",
  "/industrias/consultoria": "briefcase",
  "/industrias/inteligencia-artificial": "network",
  "/industrias/data-science": "chart",
  "/industrias/private-equity": "layers",
  "/industrias/banca-de-inversion": "bank",
  "/industrias/big-law": "scale",
  "/industrias/emprendimiento": "rocket",
  [ROUTES.prep]: "type-guide",
  [ROUTES.study]: "study",
  [ROUTES.cvBlock]: "cv",
  [ROUTES.cvReview]: "cv",
  [ROUTES.exercises]: "gym",
  [ROUTES.questionBank]: "question",
  [ROUTES.practiceAi]: "practice",
  [ROUTES.resources]: "type-book",
  [ROUTES.offers]: "offers",
  [ROUTES.companies]: "building",
  [ROUTES.fit]: "fit",
  [ROUTES.events]: "flag",
  [ROUTES.calendar]: "calendar",
  [ROUTES.tracker]: "tracker",
  [ROUTES.alerts]: "alerts",
  [ROUTES.semanal]: "mail",
  [ROUTES.community]: "users",
  [ROUTES.communityQuestions]: "question",
  [ROUTES.peerPractice]: "practice",
  [ROUTES.associations]: "users",
  [ROUTES.universities]: "cap",
  [ROUTES.contribute]: "pen",
};

export const navIcon = (href: string): IconName => NAV_ICONS[href] ?? "route";
export const industryIcon = (slug: string): IconName => navIcon(`/industrias/${slug}`);
