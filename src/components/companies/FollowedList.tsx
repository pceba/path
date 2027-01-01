"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type RefObject } from "react";
import { formatDay } from "@/components/postings/format";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { focusHeadingFallback, useListRemovalFocus } from "@/lib/a11y/focus";
import { unfollowCompany } from "@/lib/saved/companies-actions";
import type { FollowedCompany } from "@/lib/saved/companies-types";
import styles from "./followed-list.module.css";

/**
 * The employers the signed-in student follows, shown on `/cuenta/guardados` with links to each
 * company profile and a «Dejar de seguir» action.
 */
export function FollowedList({
  companies,
  fallbackRef,
}: {
  companies: FollowedCompany[];
  fallbackRef?: RefObject<HTMLElement | null>;
}) {
  const router = useRouter();
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const linkRefs = useRef<Map<string, HTMLAnchorElement>>(new Map());
  const shown = companies.filter((c) => !gone.has(c.ref));
  const shownIds = shown.map((c) => c.ref);

  const { recordRemoval } = useListRemovalFocus(
    shownIds,
    (id) => linkRefs.current.get(id),
    fallbackRef,
    { getFallback: focusHeadingFallback },
  );

  async function remove(company: FollowedCompany) {
    setBusy(company.ref);
    try {
      const r = await unfollowCompany(company.ref);
      if (r.error) return toast(r.error);
      recordRemoval(company.ref);
      setGone((cur) => new Set(cur).add(company.ref));
      toast(`Has dejado de seguir a ${company.data.name}.`);
      router.refresh();
    } catch {
      toast("No hemos podido quitarla. Inténtalo de nuevo.");
    } finally {
      setBusy(null);
    }
  }

  if (shown.length === 0) return null;

  return (
    <ul className={styles.list} aria-label="Empresas seguidas" data-testid="followed-list">
      {shown.map((company) => {
        const followedOn = formatDay(company.created_at);
        return (
          <li key={company.ref} className={styles.item} data-testid="followed-item">
            <div className={styles.main}>
              <p className={styles.name}>
                <Link
                  ref={(el) => {
                    if (el) linkRefs.current.set(company.ref, el);
                    else linkRefs.current.delete(company.ref);
                  }}
                  href={`/empresas/${company.ref}`}
                >
                  {company.data.name}
                </Link>
              </p>
              {company.data.kind ? <p className={styles.kind}>{company.data.kind}</p> : null}
              {followedOn ? <p className={styles.date}>Seguida desde el {followedOn}</p> : null}
            </div>
            <div className={styles.actions}>
              <Button
                variant="ghost"
                disabled={busy === company.ref}
                onClick={() => remove(company)}
              >
                Dejar de seguir
                <span className="sr-only"> a {company.data.name}</span>
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
