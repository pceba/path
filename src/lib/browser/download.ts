/** Triggers a client-side file download from an in-memory Blob. */
export function downloadBlobFile(
  filename: string,
  content: string,
  mimeType = "text/plain;charset=utf-8",
): void {
  if (typeof window === "undefined" || typeof document === "undefined" || !document.body) return;

  let link: HTMLAnchorElement | null = null;
  let appended = false;
  let url: string | null = null;

  try {
    const blob = new Blob([content], { type: mimeType });
    url = URL.createObjectURL(blob);
    link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    appended = true;
    link.click();
  } catch {
    // Ignore environments where Blob/URL download is restricted.
  } finally {
    if (appended && link) {
      try {
        document.body.removeChild(link);
      } catch {
        // Ignore cleanup errors if the anchor was already detached.
      }
    }
    if (url !== null) {
      const objectUrl = url;
      try {
        window.setTimeout(() => {
          try {
            URL.revokeObjectURL(objectUrl);
          } catch {
            // Ignore revocation errors in restricted environments.
          }
        }, 1000);
      } catch {
        // Ignore timer scheduling errors.
      }
    }
  }
}
