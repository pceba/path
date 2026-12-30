"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import styles from "./logo-wall.module.css";

/**
 * Client wrapper for the logo wall header actions and rows container. Holds only the pause/resume
 * toggle state so `LogoWall` stays a Server Component and loads SVG assets at build time.
 */
export function LogoWallMarquee({
  header,
  allLink,
  children,
}: {
  header: ReactNode;
  allLink: ReactNode;
  children: ReactNode;
}) {
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div className={styles.head}>
        {header}
        <div className={styles.actions}>
          <span className={styles.pauseWrap}>
            <Button
              variant="secondary"
              aria-pressed={paused}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? "Reanudar movimiento" : "Pausar movimiento"}
            </Button>
          </span>
          {allLink}
        </div>
      </div>
      <div className={styles.rows} data-paused={paused ? "true" : "false"}>
        {children}
      </div>
    </>
  );
}
