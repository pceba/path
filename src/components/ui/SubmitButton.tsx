"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./Button";

export type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type"> & {
  pendingLabel: ReactNode;
};

/** Submit button that disables itself and shows a pending label while its parent form submits. */
export function SubmitButton({ pendingLabel, children, disabled, ...rest }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} aria-busy={pending} {...rest}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
