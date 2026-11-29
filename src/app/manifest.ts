import type { MetadataRoute } from "next";
import { ROUTES } from "@/components/ui/site-data";
import { SITE } from "@/lib/site";

/**
 * Installable-app manifest: opens like an app (standalone, no browser chrome) with the identity
 * colours. No service worker on purpose (offline is a later decision), so the install prompt is
 * the browser's own "Add to home screen" and nothing is cached by us.
 *
 * `theme_color` is the dark ink the standalone title bar uses; the in-page `<meta name="theme-color">`
 * from the root layout still follows the light and dark pages. The maskable icon is the existing
 * `public/icon-maskable.svg` (full-bleed square, safe zone inside the central 80 %).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE.name,
    short_name: SITE.name,
    description: SITE.description,
    lang: SITE.locale,
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    categories: ["education", "business", "productivity"],
    background_color: "#eceee8",
    theme_color: "#0e1211",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Encaje", url: ROUTES.fit, description: "Ordena las industrias según tu perfil" },
      { name: "Candidaturas", url: ROUTES.tracker, description: "Tu tablero de solicitudes" },
      { name: "Ofertas", url: ROUTES.offers, description: "Prácticas y puestos junior" },
    ],
  };
}
