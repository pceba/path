"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type KeyboardEvent,
} from "react";
import { Icon } from "../icons";
import { currentLink, inPillar, linksOf, resolvePillars } from "../nav/nav-menus";
import { OPEN_PALETTE_EVENT } from "../nav/palette-events";
import { SESSION_SCRIPT, syncSessionAttribute } from "./session-state";
import { Sheet } from "./Sheet";
import { ROUTES, type NavItem } from "./site-data";
import { toast } from "./Toast";
import { useDynamicModule } from "./useDynamicModule";
import { Wordmark } from "./Wordmark";
import styles from "./header.module.css";

/** The four pillars with their links; the seven industries come from the catalog. */
const PILLARS = resolvePillars();

function useIsMac() {
  return useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  );
}

// The palette (18 kB gzip with its catalog) loads on the first open, not with the shell. The
// search buttons warm it on hover/focus so the first tap or Ctrl/⌘K does not wait for the network.
const loadPalette = () => import("../nav/CommandPalette").then((m) => m.CommandPalette);

/** Warms the palette chunk in the background, silently ignoring network failures. */
export function warmPalette(loader: () => Promise<unknown> = loadPalette) {
  void Promise.resolve()
    .then(() => loader())
    .catch(() => {});
}

type PaletteProps = { open: boolean; onClose: () => void };

/**
 * Loads the palette chunk, mounts it closed and opens it a frame later, so the dialog always goes
 * through the same closed -> open transition as before it was lazy (its entrance motion, and
 * focus landing after the bar's own button click rather than during mount).
 */
export function PaletteHost({
  open,
  onClose,
  loader = loadPalette,
}: PaletteProps & { loader?: () => Promise<ComponentType<PaletteProps>> }) {
  const { value: Palette, status, retry } = useDynamicModule(loader);
  const [armed, setArmed] = useState(false);
  const prevStatusRef = useRef(status);
  const prevOpenRef = useRef(open);

  useEffect(() => {
    if (!Palette) return;
    let live = true;
    const frame = requestAnimationFrame(() => {
      if (live) setArmed(true);
    });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [Palette]);

  useEffect(() => {
    const prevStatus = prevStatusRef.current;
    const prevOpen = prevOpenRef.current;
    prevStatusRef.current = status;
    prevOpenRef.current = open;

    if (status === "error" && prevStatus !== "error" && open) {
      toast("No se pudo cargar la búsqueda. Inténtalo de nuevo.");
      onClose();
    } else if (open && !prevOpen && status === "error") {
      retry();
    }
  }, [status, open, onClose, retry]);

  return Palette ? <Palette open={open && armed} onClose={onClose} /> : null;
}

const SearchIcon = () => <Icon name="search" className={styles.searchIcon} />;

/**
 * Sticky site header. Desktop: the four pillars as menus (disclosure pattern: a button with
 * aria-expanded that reveals a panel: a photo tile with the pillar's starting page and the list of
 * links, each with a line saying what it is and no icon), a search
 * button that opens the command palette (Ctrl/⌘K), Empezar (the primary ink button) and Entrar or
 * Mi cuenta depending on the session. Menus open on click or keyboard only (Enter, Space or
 * ArrowDown) and close on Escape, on a click outside or when focus leaves: hovering must never
 * open them, or a click meant to open one would close it again (audit F9).
 * Phone (< 48rem): menu button that opens a full-screen modal sheet (search lives in BottomBar).
 * Tablet (48rem–61.99rem): search icon plus the menu button.
 */
export function Header() {
  const path = usePathname() ?? "/";
  const mac = useIsMac();
  const [open, setOpen] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [prevPath, setPrevPath] = useState(path);
  if (path !== prevPath) {
    setPrevPath(path);
    if (menuOpen) setMenuOpen(false);
  }
  const [palette, setPalette] = useState(false);
  const [paletteUsed, setPaletteUsed] = useState(false);
  if (palette && !paletteUsed) setPaletteUsed(true);
  const nav = useRef<HTMLElement>(null);

  const closeSheet = () => setMenuOpen(false);
  const closeMenus = () => setOpen(null);
  const closePalette = useCallback(() => setPalette(false), []);

  // The session hint (Entrar or Mi cuenta) is set before paint by an inline script; this keeps it
  // right after soft navigations such as signing out.
  useEffect(syncSessionAttribute, [path]);

  // Ctrl/⌘K toggles the palette from anywhere.
  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        setOpen(null);
        setMenuOpen(false);
      }
    }
    // The phone bottom bar opens the same palette through a window event.
    function onRequest() {
      setPalette(true);
      setOpen(null);
      setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onRequest);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onRequest);
    };
  }, []);

  // While a menu is open: Escape closes it (focus goes back to its button when it was inside) and
  // so does a press anywhere outside the menus.
  useEffect(() => {
    if (!open) return;
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key !== "Escape") return;
      const trigger = nav.current?.querySelector<HTMLElement>(`[data-menu-trigger="${open}"]`);
      const inside = nav.current?.contains(document.activeElement);
      setOpen(null);
      if (inside) trigger?.focus();
    }
    function onDown(e: PointerEvent) {
      if (!nav.current?.contains(e.target as Node)) setOpen(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  function openPalette() {
    closeSheet();
    setOpen(null);
    setPalette(true);
  }

  function onMenuKeyDown(e: KeyboardEvent<HTMLLIElement>, id: string) {
    const root = e.currentTarget;
    const items = [...root.querySelectorAll<HTMLElement>("[data-menu-item]")];
    const trigger = root.querySelector<HTMLElement>("[data-menu-trigger]");
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (open !== id) {
        setOpen(id);
        // The panel mounts on the next render; focus its first link then.
        requestAnimationFrame(() => root.querySelector<HTMLElement>("[data-menu-item]")?.focus());
      } else {
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[Math.min(i + 1, items.length - 1)]?.focus();
      }
    } else if (e.key === "ArrowUp" && open === id) {
      e.preventDefault();
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (i <= 0) trigger?.focus();
      else items[i - 1]?.focus();
    }
  }

  const desktopMenus = PILLARS.map((pillar) => {
    const isOpen = open === pillar.id;
    const current = currentLink(pillar, path);
    const renderLink = (l: NavItem, className: string | undefined = styles.item) => (
      <Link
        key={`${l.href}|${l.label}`}
        href={l.href}
        data-menu-item
        className={className}
        aria-current={current === l ? "page" : undefined}
        onClick={closeMenus}
      >
        <span className={styles.itemTitle}>{l.label}</span>
        <span className={styles.itemLine}>{l.text}</span>
      </Link>
    );
    return (
      <li
        key={pillar.id}
        onKeyDown={(e) => onMenuKeyDown(e, pillar.id)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setOpen((o) => (o === pillar.id ? null : o));
          }
        }}
      >
        <button
          type="button"
          data-menu-trigger={pillar.id}
          className={styles.trigger}
          aria-expanded={isOpen}
          aria-controls={`panel-${pillar.id}`}
          data-current={inPillar(pillar, path) ? "" : undefined}
          onClick={() => setOpen(isOpen ? null : pillar.id)}
        >
          {pillar.label}
          <Icon name="chevron-down" className={styles.chevron} />
        </button>
        {isOpen ? (
          <div id={`panel-${pillar.id}`} className={styles.panel}>
            {renderLink(pillar.lead, `${styles.feature} ${styles[pillar.id]}`)}
            <div className={styles.panelGrid}>{pillar.items.map((l) => renderLink(l))}</div>
          </div>
        ) : null}
      </li>
    );
  });

  return (
    <header className={styles.header}>
      <script dangerouslySetInnerHTML={{ __html: SESSION_SCRIPT }} />
      <div className={styles.inner}>
        <Link href={ROUTES.home} className={styles.brand} aria-label="Path, inicio">
          <Wordmark />
        </Link>

        <nav ref={nav} aria-label="Principal" className={styles.desktopNav}>
          <ul className={styles.list}>{desktopMenus}</ul>
        </nav>

        <div className={styles.tools}>
          <button
            type="button"
            className={styles.searchPill}
            onClick={openPalette}
            onPointerEnter={() => warmPalette()}
            onFocus={() => warmPalette()}
            aria-keyshortcuts="Control+K Meta+K"
          >
            <SearchIcon />
            <span className={styles.searchLabel}>Buscar</span>
            <kbd className={styles.kbd} aria-hidden="true">
              {mac ? "⌘K" : "Ctrl K"}
            </kbd>
          </button>
          <button
            type="button"
            className={styles.searchIconButton}
            onClick={openPalette}
            onPointerEnter={() => warmPalette()}
            onFocus={() => warmPalette()}
            aria-label="Buscar"
          >
            <SearchIcon />
          </button>
          <Link href={ROUTES.start} className={styles.cta}>
            Empezar
          </Link>
          <Link href={ROUTES.signIn} className={`${styles.quiet} ${styles.authOut}`}>
            Entrar
          </Link>
          <Link href={ROUTES.account} className={`${styles.quiet} ${styles.authIn}`}>
            Mi cuenta
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-controls="menu-movil"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Icon name="menu" />
            <span>Menú</span>
          </button>
        </div>
      </div>

      <Sheet
        id="menu-movil"
        open={menuOpen}
        onClose={closeSheet}
        title="Menú principal"
        hideTitle
        placement="fullscreen"
      >
        <div className={styles.sheetHead}>
          <Link
            href={ROUTES.home}
            className={styles.brand}
            aria-label="Path, inicio"
            onClick={closeSheet}
          >
            <Wordmark />
          </Link>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Cerrar menú"
            onClick={closeSheet}
          >
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Principal (móvil)" className={styles.sheetNav}>
          {PILLARS.map((pillar) => {
            const current = currentLink(pillar, path);
            return (
              <section
                key={pillar.id}
                className={styles.sheetGroup}
                aria-labelledby={`m-${pillar.id}`}
              >
                <h2 id={`m-${pillar.id}`} className={styles.sheetLabel}>
                  {pillar.label}
                </h2>
                <ul className={styles.sheetList}>
                  {linksOf(pillar).map((l) => (
                    <li key={`${l.href}|${l.label}`}>
                      <Link
                        href={l.href}
                        className={styles.sheetLink}
                        aria-current={current === l ? "page" : undefined}
                        onClick={closeSheet}
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </nav>
        <div className={styles.sheetFoot}>
          <Link href={ROUTES.start} className={styles.sheetCta} onClick={closeSheet}>
            Empezar
          </Link>
          <Link
            href={ROUTES.signIn}
            className={`${styles.sheetSecondary} ${styles.authOut}`}
            onClick={closeSheet}
          >
            Entrar
          </Link>
          <Link
            href={ROUTES.account}
            className={`${styles.sheetSecondary} ${styles.authIn}`}
            onClick={closeSheet}
          >
            Mi cuenta
          </Link>
        </div>
      </Sheet>

      {paletteUsed ? <PaletteHost open={palette} onClose={closePalette} /> : null}
    </header>
  );
}
