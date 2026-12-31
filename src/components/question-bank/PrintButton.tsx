"use client";

import { Button } from "@/components/ui/Button";

/** Opens the browser's print dialog. The print CSS in `question-bank.module.css` does the layout. */
export function PrintButton({ label }: { label: string }) {
  return (
    <Button variant="secondary" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
