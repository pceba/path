import type { ReactNode } from "react";
import { PageTransition } from "@/lib/motion/PageTransition";
import { Shell } from "@/components/ui/Shell";
import { NextStepBand } from "@/components/next-step/NextStepBand";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <Shell>
      <PageTransition>{children}</PageTransition>
      <NextStepBand />
    </Shell>
  );
}
