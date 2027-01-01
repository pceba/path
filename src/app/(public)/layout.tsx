import type { ReactNode } from "react";
import { PageTransition } from "@/lib/motion/PageTransition";
import { Shell } from "@/components/ui/Shell";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <Shell>
      <PageTransition>{children}</PageTransition>
    </Shell>
  );
}
