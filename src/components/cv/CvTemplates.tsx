"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Button, Tag, toast } from "@/components/ui";
import { CV_TEMPLATES, type CvTemplate } from "../../../content/preparacion/cv-templates";
import styles from "./cv-templates.module.css";

/** Copies plain text via Clipboard API with a safe textarea fallback. */
async function copyPlainText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand when clipboard permissions are restricted.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/** Triggers a UTF-8 plain-text file download in the browser. */
function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CvTemplates({ templates = CV_TEMPLATES }: { templates?: readonly CvTemplate[] }) {
  const baseId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const active = templates[activeIndex] ?? templates[0];
  if (!active) return null;

  function onTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = templates.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = activeIndex === last ? 0 : activeIndex + 1;
    else if (event.key === "ArrowLeft") next = activeIndex === 0 ? last : activeIndex - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;

    event.preventDefault();
    setActiveIndex(next);
    setCopiedId(null);
    tabRefs.current[next]?.focus();
  }

  async function handleCopy(template: CvTemplate) {
    const ok = await copyPlainText(template.content);
    if (ok) {
      setCopiedId(template.id);
      toast(`Plantilla copiada (${template.tabLabel})`);
    } else {
      toast("No se pudo copiar automáticamente. Selecciona el texto en el recuadro.");
    }
  }

  function handleDownload(template: CvTemplate) {
    downloadTextFile(template.filename, template.content);
    toast(`Descargando ${template.filename}`);
  }

  const activeTabId = `${baseId}-tab-${active.id}`;
  const activePanelId = `${baseId}-panel-${active.id}`;

  return (
    <div className={styles.workshop}>
      <div
        role="tablist"
        aria-label="Tipo de plantilla"
        className={styles.tablist}
        onKeyDown={onTabKeyDown}
      >
        {templates.map((template, index) => {
          const selected = index === activeIndex;
          return (
            <button
              key={template.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${template.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${template.id}`}
              tabIndex={selected ? 0 : -1}
              className={styles.tab}
              onClick={() => {
                setActiveIndex(index);
                setCopiedId(null);
              }}
            >
              {template.tabLabel}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={activePanelId}
        aria-labelledby={activeTabId}
        className={styles.panel}
      >
        <div className={styles.panelHead}>
          <div className={styles.meta}>
            <div className={styles.titleRow}>
              <h3 className={styles.title}>{active.title}</h3>
              <Tag tone="accent" variant="outline">
                {active.badge}
              </Tag>
            </div>
            <p className={styles.note}>{active.whenToUse}</p>
          </div>

          <div className={styles.actions}>
            <Button variant="primary" onClick={() => void handleCopy(active)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect
                  x="9"
                  y="9"
                  width="11"
                  height="11"
                  rx="2"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path
                  d="M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              {copiedId === active.id ? "Plantilla copiada" : "Copiar plantilla"}
            </Button>

            <Button variant="secondary" onClick={() => handleDownload(active)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 4v11m0 0-4-4m4 4 4-4M4 19h16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Descargar .txt
            </Button>
          </div>
        </div>

        <div className={styles.sheet}>
          <div className={styles.sheetBar}>
            <span className={styles.filename}>{active.filename}</span>
            <span className={styles.sheetHint}>Texto plano apto para ATS</span>
          </div>
          <pre
            className={styles.preview}
            tabIndex={0}
            lang={active.lang}
            data-testid="cv-template-preview"
          >
            <code>{active.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
