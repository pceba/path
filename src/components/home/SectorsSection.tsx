import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { industryHref } from "../../../content/catalog";
import { INDUSTRY_NOTES } from "./industries/notes";
import { HOME_INDUSTRIES } from "./sectors";
import styles from "./sectors.module.css";

/**
 * "¿En qué quieres trabajar?": one photo strip per industry, in the brand green, each a link to its
 * guide. One strip is open at a time and shows its photo in colour. Opening is pure CSS (hover,
 * keyboard focus, and the first strip by default), so this is a server component. The green is
 * a blend over the normal photo: a new industry needs no extra file. The closed name is a
 * visual copy: a screen reader always gets the title, the line and what the link does.
 */
export function SectorsSection() {
  return (
    <section className={styles.section} aria-labelledby="industrias-titulo">
      <header className={styles.head}>
        <h2 id="industrias-titulo" className={styles.title}>
          ¿En qué quieres trabajar?
        </h2>
        <p className={styles.lead}>
          Cada sector, contado por dentro: qué se hace, quién contrata en España y cómo se entra.
        </p>
      </header>
      <ul className={styles.strips}>
        {HOME_INDUSTRIES.map((i) => {
          const { photo } = INDUSTRY_NOTES[i.slug];
          return (
            <li key={i.slug} className={styles.strip}>
              <Link href={industryHref(i.slug)} className={styles.link}>
                <span className={styles.photo}>
                  {photo ? (
                    <Image src={photo.src} alt="" sizes="(min-width: 56rem) 45vw, 100vw" />
                  ) : null}
                </span>
                <span className={styles.name} aria-hidden="true">
                  {i.title}
                </span>
                <span className={styles.open}>
                  <span className={styles.openName}>{i.title}</span>
                  <span>{i.line}</span>
                  <span className={styles.go}>
                    Abrir la guía
                    <Icon name="arrow-right" size={18} />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
