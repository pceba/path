import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Newsreader, Source_Sans_3 } from "next/font/google";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site";
import "@/styles/tokens.css";
import "@/styles/globals.css";

// next/font downloads these at build time and serves them from our own domain:
// visitors never hit Google, so there is no third-party request and nothing to consent to.
// v7 type pair: Newsreader (display, optical sizing) + Source Sans 3 (variable weight, real
// 400-700 for body, UI and strong emphasis). Code blocks use the system monospace stack.
const display = Newsreader({
  subsets: ["latin"],
  // The opsz axis needs the variable file; one file covers the 400 and 500 weights we use.
  weight: "variable",
  axes: ["opsz"],
  style: "normal",
  variable: "--font-display-face",
  display: "swap",
});
// Italic is rare (an emphasised word in a headline): separate family, never preloaded.
const displayItalic = Newsreader({
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
  style: "italic",
  variable: "--font-display-italic-face",
  preload: false,
  display: "swap",
});
const sans = Source_Sans_3({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-sans-face",
  display: "swap",
});

export const metadata: Metadata = {
  // Absolute URLs for OG images and canonical links resolve against the production domain.
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
  // Keep every deployment (pathcareers.app and vercel.app previews) out of search engines until the
  // public launch. Set NEXT_PUBLIC_INDEXABLE=true in the production environment to allow indexing.
  // Added to the iOS home screen it opens as an app; "default" keeps the status bar opaque, so no
  // content ever sits under it (no top safe-area handling needed).
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
  robots:
    process.env.NEXT_PUBLIC_INDEXABLE === "true"
      ? { index: true, follow: true }
      : { index: false, follow: false },
};

// Light only (v8): no dark mode, no theme toggle.
// `viewportFit: "cover"` lets the page run under notches and the home indicator; the shell pads
// itself with env(safe-area-inset-*) (globals.css, BottomBar, Sheet). The browser chrome colour
// matches --color-bg (tokens.css), and so does the manifest's title bar colour.
export const viewport: Viewport = {
  colorScheme: "light",
  viewportFit: "cover",
  themeColor: "#eceee8",
};

// Shared root layout. Navigation/footer shell lives in (public)/layout.tsx and (account)/layout.tsx.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang={SITE.locale}
      // A pre-hydration script sets data-session (see session-state.ts); the server cannot know it.
      suppressHydrationWarning
      className={`${sans.variable} ${display.variable} ${displayItalic.variable}`}
    >
      <body>
        {children}
        {process.env.VERCEL === "1" ? <Analytics /> : null}
      </body>
    </html>
  );
}
