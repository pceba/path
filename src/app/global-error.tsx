"use client";

/**
 * Last resort when the root layout itself fails: no shell, no tokens, so plain inline styles
 * (AA contrast: #141a17 on #eceee8).
 */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          padding: "4rem 1.25rem",
          background: "#eceee8",
          color: "#141a17",
          fontFamily: "system-ui, sans-serif",
          lineHeight: 1.5,
        }}
      >
        <main style={{ maxWidth: "40rem", margin: "0 auto" }}>
          <h1>Algo ha fallado</h1>
          <p>La web no ha podido cargar. Vuelve a intentarlo en unos segundos.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                font: "inherit",
                padding: "0.75rem 1.5rem",
                minHeight: 44,
                borderRadius: 999,
                border: 0,
                background: "#141a17",
                color: "#eceee8",
                cursor: "pointer",
              }}
            >
              Reintentar
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- hard navigation escape when RootLayout fails */}
            <a
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                boxSizing: "border-box",
                font: "inherit",
                padding: "0.75rem 1.5rem",
                minHeight: 44,
                borderRadius: 999,
                border: "1px solid #141a17",
                background: "#eceee8",
                color: "#141a17",
                textDecoration: "none",
              }}
            >
              Ir al inicio
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
