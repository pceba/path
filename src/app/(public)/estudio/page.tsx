import type { Metadata } from "next";
import { getImageProps } from "next/image";
import { Suspense, type ReactNode } from "react";
import { INDUSTRY_META, type IndustrySlug } from "../../../../content/catalog-meta";
import { INDUSTRY_NOTES } from "@/components/home/industries/notes";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { StudyCockpit, StudyCockpitSkeleton } from "@/components/study/StudyCockpit";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import styles from "@/components/study/study-cockpit.module.css";

export const metadata: Metadata = {
  title: "Mi estudio",
  description:
    "Tu espacio local de estudio en Path: plan de preparación con fecha de entrevista, avance por industria, apuntes guardados y progreso del gimnasio.",
};

function buildIndustryPhotos(): Partial<Record<IndustrySlug, ReactNode>> {
  const photos: Partial<Record<IndustrySlug, ReactNode>> = {};
  for (const { slug } of INDUSTRY_META) {
    const { photo } = INDUSTRY_NOTES[slug];
    if (!photo) continue;
    const { props } = getImageProps({
      src: photo.src,
      alt: "",
      sizes: "(min-width: 68rem) 24rem, (min-width: 44rem) 50vw, 100vw",
      className: styles.industryPhoto,
    });
    photos[slug] = (
      // eslint-disable-next-line @next/next/no-img-element -- responsive image props generated on the server via next/image getImageProps
      <img {...props} alt="" />
    );
  }
  return photos;
}

export default function StudyPage() {
  const industryPhotos = buildIndustryPhotos();

  return (
    <>
      <Page wide>
        <PageHeader
          trail={[{ href: ROUTES.prep, label: "Preparación" }]}
          title="Mi estudio"
          lead="Reúne tu avance en las siete guías, organiza un plan para tu próxima entrevista y descarga tus apuntes cuando quieras."
        >
          <p className={styles.privacyNote}>
            Todo se guarda únicamente en este navegador. Sin cuenta, sin cookies y sin enviarlo a
            ningún servidor.
          </p>
        </PageHeader>

        <Suspense fallback={<StudyCockpitSkeleton />}>
          <StudyCockpit industryPhotos={industryPhotos} />
        </Suspense>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.exercises, NEXT_STEP_ACTIONS.questionBank]} />
    </>
  );
}
