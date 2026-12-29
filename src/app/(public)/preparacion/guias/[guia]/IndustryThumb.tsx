import Image from "next/image";
import { INDUSTRY_NOTES } from "@/components/home/industries/notes";
import type { IndustrySlug } from "../../../../../../content/catalog";
import styles from "./guia.module.css";

/** Small square crop of the industry's photo. Decorative: its name is next to it. */
export function IndustryThumb({ slug }: { slug: IndustrySlug }) {
  const { photo } = INDUSTRY_NOTES[slug];
  return photo ? (
    <Image src={photo.src} alt="" sizes="4.5rem" className={styles.thumb} />
  ) : (
    <span className={styles.thumb} />
  );
}
