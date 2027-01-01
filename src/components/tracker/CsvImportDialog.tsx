"use client";

import { useId, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { Tag } from "@/components/ui/Tag";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import {
  autoMapHeaders,
  buildImportPreview,
  CSV_FIELDS,
  formatImportSummary,
  MAX_CSV_BYTES,
  parseCsv,
  sanitizeCell,
  type ColumnMapping,
  type DraftField,
  type ParsedCsv,
  type PreviewRow,
} from "@/lib/tracker/csv-import";
import {
  MAX_IMPORT,
  STAGE_LABELS,
  type Application,
  type ApplicationDraft,
  type Stage,
} from "@/lib/tracker/types";
import styles from "./tracker.module.css";

const PREVIEW_LIMIT = 50;

function sampleForColumn(rows: readonly string[][], col: number): string {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const val = sanitizeCell(rows[i]?.[col] ?? "", false);
    if (val) return val;
  }
  return "";
}

function stageLabel(stage: string): string {
  return STAGE_LABELS[stage as Stage] ?? stage;
}

function rowDetailText(row: PreviewRow): string {
  if (row.status === "invalid") {
    return Object.values(row.errors).filter(Boolean).join(" ");
  }
  if (row.status === "duplicate") {
    return row.duplicateReason === "url"
      ? "Mismo enlace que una candidatura existente"
      : "Misma empresa y puesto";
  }
  if (row.status === "overflow") {
    return `Supera el límite de ${MAX_IMPORT} candidaturas por lote`;
  }
  if (row.duplicateReason) {
    return "Duplicada (se importará al estar desactivado el filtro)";
  }
  return "Lista para importar";
}

export interface CsvImportResult {
  error: string | null;
  count: number;
}

export default function CsvImportDialog({
  open,
  onClose,
  existingItems,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  existingItems: readonly Application[];
  onImport: (drafts: ApplicationDraft[], summaryMessage: string) => Promise<CsvImportResult>;
}) {
  const fileInputId = useId();
  const skipDupId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedCsv | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const preview = useMemo(() => {
    if (!parsed) return null;
    return buildImportPreview(parsed, mapping, existingItems, { skipDuplicates });
  }, [parsed, mapping, existingItems, skipDuplicates]);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setSubmitError(null);
    if (!file) return;

    if (file.size === 0) {
      setParsed(null);
      setFileName(null);
      setFileError("El archivo está vacío. Elige un CSV con al menos una fila de candidaturas.");
      return;
    }

    if (file.size > MAX_CSV_BYTES) {
      setParsed(null);
      setFileName(null);
      setFileError(
        "El archivo supera el límite de 1 MB. Divide la hoja en archivos más pequeños antes de importarla.",
      );
      return;
    }

    let text: string;
    try {
      text = await file.text();
    } catch {
      setParsed(null);
      setFileName(null);
      setFileError("No hemos podido leer este archivo. Comprueba que sea un CSV válido.");
      return;
    }

    const result = parseCsv(text);
    if (result.headers.length === 0 || result.rows.length === 0) {
      setParsed(null);
      setFileName(null);
      setFileError(
        "No hemos encontrado filas de datos en este CSV. Asegúrate de incluir una fila de cabeceras y al menos una candidatura.",
      );
      return;
    }

    setFileError(null);
    setFileName(file.name);
    setParsed(result);
    setMapping(autoMapHeaders(result.headers));
  }

  function resetFile() {
    setParsed(null);
    setFileName(null);
    setMapping([]);
    setFileError(null);
    setSubmitError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleMappingChange(colIndex: number, nextField: DraftField | "") {
    setMapping((prev) =>
      prev.map((current, idx) => {
        if (idx === colIndex) return nextField;
        if (nextField !== "" && current === nextField) return "";
        return current;
      }),
    );
  }

  async function handleConfirm() {
    if (!preview || preview.toImport.length === 0 || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    const skippedDuplicates = skipDuplicates ? preview.duplicateCount : 0;
    try {
      const summaryMessage = formatImportSummary({
        imported: preview.toImport.length,
        skippedDuplicates,
        invalid: preview.invalidCount,
        overflow: preview.overflowCount,
      });
      const result = await onImport(preview.toImport, summaryMessage);
      if (result.error) {
        setSubmitError(result.error);
        return;
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  const shownRows = preview ? preview.rows.slice(0, PREVIEW_LIMIT) : [];

  return (
    <Dialog open={open} onClose={onClose} title="Importar candidaturas desde CSV" wide>
      <div className={styles.csvRoot}>
        <p className={styles.csvIntro}>
          Sube un archivo CSV de Path, Excel, Google Sheets, Simplify, Teal o Huntr. El archivo se
          procesa solo en tu navegador y puedes revisar las columnas antes de guardar.
        </p>

        {fileError ? <Notice tone="alert">{fileError}</Notice> : null}
        {submitError ? <Notice tone="alert">{submitError}</Notice> : null}

        {!parsed ? (
          <div className={styles.csvPicker}>
            <label htmlFor={fileInputId} className={styles.csvFileLabel}>
              Seleccionar archivo CSV
              <input
                ref={fileInputRef}
                id={fileInputId}
                type="file"
                accept=".csv,text/csv"
                className={styles.csvFileInput}
                onChange={(e) => void handleFileChange(e)}
              />
            </label>
            <p className={styles.csvHint}>
              Máximo 1 MB y {MAX_IMPORT} candidaturas por lote. Acepta delimitador por coma o punto
              y coma.
            </p>
          </div>
        ) : (
          <>
            <div className={styles.csvFileBar}>
              <div className={styles.csvFileMeta}>
                <span className={styles.csvFileName}>{fileName}</span>
                <span className={styles.csvFileStats}>
                  {parsed.rows.length} {parsed.rows.length === 1 ? "fila" : "filas"} detectadas,
                  delimitador: {parsed.delimiter === ";" ? "punto y coma (;)" : "coma (,)"}
                </span>
              </div>
              <Button variant="secondary" onClick={resetFile} disabled={submitting}>
                Cambiar archivo
              </Button>
            </div>

            {preview && (preview.overflowCount > 0 || parsed.rows.length > MAX_IMPORT) ? (
              <Notice tone="alert">
                El archivo tiene {parsed.rows.length} filas y supera el límite de {MAX_IMPORT}{" "}
                candidaturas por lote. Se importarán como máximo las primeras {MAX_IMPORT}{" "}
                candidaturas válidas.
              </Notice>
            ) : null}

            <section className={styles.csvSection} aria-labelledby="csv-mapping-heading">
              <h3 id="csv-mapping-heading" className={styles.csvSectionTitle}>
                1. Revisa el mapeo de columnas
              </h3>
              {preview && !preview.hasFirmColumn ? (
                <Notice tone="alert">
                  Asigna una columna al campo Empresa para poder importar tus candidaturas.
                </Notice>
              ) : null}
              <div className={styles.csvMappingGrid}>
                {parsed.headers.map((header, idx) => {
                  const sample = sampleForColumn(parsed.rows, idx);
                  const colLabel = header || `Columna ${idx + 1}`;
                  return (
                    <label key={`${idx}-${header}`} className={styles.csvMappingCard}>
                      <span className={styles.csvMappingHeader}>{colLabel}</span>
                      <select
                        className={styles.select}
                        aria-label={`Campo para la columna ${colLabel}`}
                        value={mapping[idx] ?? ""}
                        onChange={(e) =>
                          handleMappingChange(idx, e.target.value as DraftField | "")
                        }
                        disabled={submitting}
                      >
                        <option value="">Ignorar columna</option>
                        {CSV_FIELDS.map((field) => (
                          <option key={field.key} value={field.key}>
                            {field.required ? `${field.label} (obligatorio)` : field.label}
                          </option>
                        ))}
                      </select>
                      {sample ? (
                        <p className={styles.csvMappingSample} title={sample}>
                          Ejemplo: {sample}
                        </p>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            </section>

            {preview ? (
              <section className={styles.csvSection} aria-labelledby="csv-preview-heading">
                <h3 id="csv-preview-heading" className={styles.csvSectionTitle}>
                  2. Vista previa y duplicados
                </h3>

                <div className={styles.csvControlsRow}>
                  <label htmlFor={skipDupId} className={styles.csvCheckboxLabel}>
                    <input
                      id={skipDupId}
                      type="checkbox"
                      className={styles.csvCheckbox}
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      disabled={submitting}
                    />
                    <span>Omitir duplicados (por enlace exacto o empresa y puesto)</span>
                  </label>

                  <div className={styles.csvSummaryTags}>
                    <Tag tone="success">
                      {preview.readyCount}{" "}
                      {preview.readyCount === 1 ? "lista para importar" : "listas para importar"}
                    </Tag>
                    {preview.duplicateCount > 0 ? (
                      <Tag tone="warning">
                        {preview.duplicateCount}{" "}
                        {preview.duplicateCount === 1 ? "duplicada" : "duplicadas"}
                      </Tag>
                    ) : null}
                    {preview.invalidCount > 0 ? (
                      <Tag tone="danger">
                        {preview.invalidCount}{" "}
                        {preview.invalidCount === 1 ? "con errores" : "con errores"}
                      </Tag>
                    ) : null}
                    {preview.overflowCount > 0 ? (
                      <Tag tone="muted">
                        {preview.overflowCount} fuera del límite de {MAX_IMPORT}
                      </Tag>
                    ) : null}
                  </div>
                </div>

                <div className={styles.csvPreviewWrap} tabIndex={0}>
                  <table
                    className={styles.csvPreviewTable}
                    aria-label="Vista previa de candidaturas a importar"
                  >
                    <thead>
                      <tr>
                        <th scope="col">Fila</th>
                        <th scope="col">Estado</th>
                        <th scope="col">Empresa</th>
                        <th scope="col">Puesto</th>
                        <th scope="col">Fase</th>
                        <th scope="col">Sector</th>
                        <th scope="col">Fecha envío</th>
                        <th scope="col">Detalle</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownRows.map((row) => {
                        const rowClass =
                          row.status === "invalid"
                            ? styles.csvRowInvalid
                            : row.status === "duplicate" || row.status === "overflow"
                              ? styles.csvRowMuted
                              : undefined;
                        return (
                          <tr key={row.rowNumber} className={rowClass}>
                            <td>{row.rowNumber}</td>
                            <td>
                              {row.status === "ready" ? (
                                <Tag tone="success">Lista</Tag>
                              ) : row.status === "duplicate" ? (
                                <Tag tone="warning">Duplicada</Tag>
                              ) : row.status === "overflow" ? (
                                <Tag tone="muted">Límite</Tag>
                              ) : (
                                <Tag tone="danger">Error</Tag>
                              )}
                            </td>
                            <td className={styles.csvRowFirm}>{row.firmDisplay}</td>
                            <td>{row.roleDisplay ?? "-"}</td>
                            <td>{stageLabel(row.stageDisplay)}</td>
                            <td>
                              {row.industryDisplay ? INDUSTRY_LABELS[row.industryDisplay] : "-"}
                            </td>
                            <td>{row.appliedOnDisplay ?? "-"}</td>
                            <td
                              className={
                                row.status === "invalid" ? styles.csvRowError : styles.csvRowDetail
                              }
                            >
                              {rowDetailText(row)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {preview.rows.length > PREVIEW_LIMIT ? (
                  <p className={styles.csvHint}>
                    Mostrando las primeras {PREVIEW_LIMIT} de {preview.rows.length} filas.
                  </p>
                ) : null}
              </section>
            ) : null}
          </>
        )}

        <div className={styles.csvFooter}>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            onClick={() => void handleConfirm()}
            disabled={!preview || preview.readyCount === 0 || submitting}
            aria-busy={submitting}
          >
            {submitting
              ? "Importando…"
              : preview && preview.readyCount > 0
                ? preview.readyCount === 1
                  ? "Importar 1 candidatura"
                  : `Importar ${preview.readyCount} candidaturas`
                : "Importar candidaturas"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
