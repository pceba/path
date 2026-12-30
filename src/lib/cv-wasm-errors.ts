/**
 * Maps raw Rust `cw-cv` / `cw-wasm` error strings, Web Worker errors, and browser WebAssembly
 * module-load/network errors into direct Spanish (`tú`) messages with actionable next steps.
 */

export type WasmErrorContext = "cv" | "rank";

/**
 * Error whose message has already been mapped to user-facing Spanish copy.
 * Catch boundaries can pass any error through `mapWasmError` without double-mapping it.
 */
export class WasmUserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WasmUserError";
  }
}

const MESSAGES = {
  unknownKind:
    "Solo leemos archivos PDF, DOCX o TXT. Prueba con uno de esos formatos o pega el texto.",
  notWordDocument:
    "Este archivo no es un documento Word (.docx) válido. Si lo has renombrado o guardado como .doc, expórtalo como DOCX o PDF, o pega el texto.",
  encryptedPdf:
    "Este PDF está protegido con contraseña o cifrado y no podemos leerlo. Quita la contraseña, guárdalo como DOCX o TXT, o pega el texto.",
  unreadablePdf:
    "No hemos podido leer este PDF porque está dañado o usa un formato no compatible. Prueba a guardarlo de nuevo, usar un DOCX o TXT, o pegar el texto.",
  encryptedDocx:
    "Este archivo DOCX está protegido con contraseña y no podemos leerlo. Quita la contraseña, guárdalo como PDF o TXT, o pega el texto.",
  unreadableDocx:
    "No hemos podido leer este archivo DOCX porque parece dañado o incompleto. Vuelve a guardarlo desde Word o Google Docs, prueba con un PDF o TXT, o pega el texto.",
  unreadableTxt:
    "No hemos podido leer este archivo de texto. Comprueba que no esté dañado o pega el contenido directamente.",
  loadCv:
    "No hemos podido cargar el lector de CV en tu navegador. Comprueba tu conexión y vuelve a intentarlo.",
  loadRank:
    "No hemos podido cargar el motor de ordenación en tu navegador. Comprueba tu conexión y pulsa «Reintentar».",
  fallbackCv:
    "No hemos podido leer el archivo. Prueba con otro formato (PDF, DOCX o TXT) o pega el texto.",
  fallbackRank:
    "No hemos podido ordenar las ofertas ahora mismo. Pulsa «Reintentar» o recarga la página.",
} as const;

const ENCRYPTION_RE = /encrypt|decrypt|password|cifrad|contraseñ/i;

const WASM_LOAD_OR_WORKER_RE =
  /failed to fetch|networkerror|load failed|dynamically imported module|importing a module script failed|webassembly|compileerror|linkerror|runtimeerror|magic word|mime type|wasm worker|failed to post to wasm worker|worker script|worker failed|wasm engine call failed|offline|err_internet_disconnected|http error|status (?:404|5\d\d)|invalid profile|invalid postings/i;

function extractRawMessage(error: unknown): string {
  if (typeof error === "string") return error.trim();
  if (error instanceof Error) return error.message.trim();
  return "";
}

function isNetworkOrLoadError(error: unknown, raw: string): boolean {
  if (WASM_LOAD_OR_WORKER_RE.test(raw)) return true;
  if (error instanceof TypeError && /fetch|import|load|network|module/i.test(raw)) return true;
  if (
    typeof WebAssembly !== "undefined" &&
    (error instanceof WebAssembly.CompileError ||
      error instanceof WebAssembly.LinkError ||
      error instanceof WebAssembly.RuntimeError)
  ) {
    return true;
  }
  return false;
}

/**
 * Converts any thrown value from the CV/ranking WebAssembly pipeline into direct Spanish (`tú`)
 * copy with concrete recovery guidance.
 */
export function mapWasmError(error: unknown, context: WasmErrorContext = "cv"): string {
  if (error instanceof WasmUserError) return error.message;

  const raw = extractRawMessage(error);
  const lower = raw.toLowerCase();

  if (lower.includes("unknown cv file kind")) {
    return MESSAGES.unknownKind;
  }

  if (lower.includes("not a word document") || lower.includes("word/document.xml")) {
    return MESSAGES.notWordDocument;
  }

  if (lower.includes("could not read the pdf file") || lower.includes("lopdf")) {
    return ENCRYPTION_RE.test(raw) ? MESSAGES.encryptedPdf : MESSAGES.unreadablePdf;
  }

  if (
    lower.includes("could not read the docx file") ||
    lower.includes("invalid zip archive") ||
    lower.includes("unsupported zip archive") ||
    lower.includes("quick_xml")
  ) {
    return ENCRYPTION_RE.test(raw) ? MESSAGES.encryptedDocx : MESSAGES.unreadableDocx;
  }

  if (lower.includes("could not read the txt file")) {
    return MESSAGES.unreadableTxt;
  }

  if (isNetworkOrLoadError(error, raw)) {
    return context === "rank" ? MESSAGES.loadRank : MESSAGES.loadCv;
  }

  return context === "rank" ? MESSAGES.fallbackRank : MESSAGES.fallbackCv;
}
