"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ label, pending }: { label: string; pending: string }) {
  const { pending: busy } = useFormStatus();
  return (
    <button className="btn-primary w-full" disabled={busy}>
      {busy ? pending : label}
    </button>
  );
}
