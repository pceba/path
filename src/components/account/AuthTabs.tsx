import Link from "next/link";
import { buildEntrarHref } from "@/lib/supabase/auth-redirect";
import styles from "./account-ui.module.css";

/**
 * Entrar / Crear cuenta as two real links (the mode lives in `?modo=crear`), so it works without
 * JavaScript and the back button does what people expect.
 */
export function AuthTabs({ mode, next }: { mode: "entrar" | "crear"; next?: string }) {
  const href = (m: "entrar" | "crear") => buildEntrarHref({ mode: m, next });
  return (
    <nav aria-label="Entrar o crear cuenta" className={styles.tabs}>
      {(["entrar", "crear"] as const).map((m) => (
        <Link
          key={m}
          href={href(m)}
          className={styles.tab}
          aria-current={mode === m ? "page" : undefined}
        >
          {m === "entrar" ? "Entrar" : "Crear cuenta"}
        </Link>
      ))}
    </nav>
  );
}
