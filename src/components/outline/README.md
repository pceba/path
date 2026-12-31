# src/components/outline

**Owner:** nav Phase 1, session R. The outline of an unbuilt page.

`OutlinePage` (breadcrumbs, h1 from the naming table, future-tense lead, optional working-alternative
`actions`, an explicit "En construcción" muted mono `Tag` + static `Notice` with `live={false}`,
then `Outline`) and `Outline` (a compact hairline list of planned sections). Unbuilt public stub
pages keep their URL in the route tree, guide visitors to working alternatives above the fold, carry
`robots: { index: false, follow: true }`, and stay out of `sitemap.ts` until real data ships. An
outline makes no factual claim, so it carries no sources; the day a page gets real content, replace
the outline with the content.
