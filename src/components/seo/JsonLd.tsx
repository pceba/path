import { serializeJsonLd } from "@/lib/seo/structured-data";

type JsonLdProps = {
  data: unknown;
};

/** Server Component that renders sanitized Schema.org JSON-LD inside a native script tag. */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
