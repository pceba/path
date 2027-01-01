import type { Metadata } from "next";
import { Suspense } from "react";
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
    "Tu espacio local de estudio en Path: plan de preparación con fecha de entrevista, avance por industria, apuntes guardados y progreso del gimnasio sin cuenta ni cookies.",
};

export default function StudyPage() {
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
          <StudyCockpit />
        </Suspense>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.exercises, NEXT_STEP_ACTIONS.questionBank]} />
    </>
  );
}
