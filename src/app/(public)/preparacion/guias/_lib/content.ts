import fs from "node:fs";
import path from "node:path";
import type { MDXComponents } from "mdx/types";
import type { ComponentType } from "react";
import type { Source } from "@/components/ui";
import type { PrepSlug } from "../../../../../../content/catalog";

/**
 * Loads cross-industry preparation guide content by convention (`content/preparacion/<slug>.mdx`
 * and `content/preparacion/<slug>.meta.ts`). Server-only: pages using it are prerendered at build
 * time, so file reads never run on a live request.
 */

export type PrepMdxModule = {
  default: ComponentType<{ components?: MDXComponents }>;
  /** Extra source numbers cited by custom components, not by inline `<Cite>`. */
  cites?: number[];
};

export type PrepMeta = {
  meta: { reviewer: string | null; reviewed_at: string | null; next_review: string | null };
  sources: Source[];
};

export async function loadPrepGuide(slug: PrepSlug): Promise<PrepMdxModule> {
  return import(`../../../../../../content/preparacion/${slug}.mdx`);
}

export async function loadPrepMeta(slug: PrepSlug): Promise<PrepMeta> {
  return import(`../../../../../../content/preparacion/${slug}.meta.ts`);
}

/** Raw MDX source of a preparation guide, for the table of contents and reading time. */
export function readPrepGuideSource(slug: PrepSlug): string {
  const file = path.join(process.cwd(), "content", "preparacion", `${slug}.mdx`);
  return fs.readFileSync(file, "utf8");
}

/** Source numbers cited on a preparation guide: inline `<Cite n={k} />` plus `mod.cites`. */
export function citedOnPrep(slug: PrepSlug, mod?: PrepMdxModule): number[] {
  const text = readPrepGuideSource(slug);
  const inline = [...text.matchAll(/<Cite\s+n=\{(\d+)\}/g)].map((m) => Number(m[1]));
  return [...new Set([...inline, ...(mod?.cites ?? [])])].sort((a, b) => a - b);
}
