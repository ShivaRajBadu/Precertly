"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/actions/auth";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

export function Submit({ children, className = "btn-blue", pendingText }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? pendingText ?? "Working…" : children}
    </button>
  );
}

export function ActionForm({
  action, children, className, hidden, showOk = true, okAsCopy = false, okLabel = "Copy this link:", encType,
}: {
  action: Action; children: React.ReactNode; className?: string; hidden?: Record<string, string>;
  showOk?: boolean; okAsCopy?: boolean; okLabel?: string; encType?: "multipart/form-data";
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className} encType={encType}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      {state?.error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}
      {showOk && state?.ok && !okAsCopy && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{state.ok}</p>}
      {state?.ok && okAsCopy && <CopyBox value={state.ok} label={okLabel} />}
    </form>
  );
}

function CopyBox({ value, label }: { value: string; label: string }) {
  return (
    <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-left text-sm text-emerald-900">
      <p className="mb-2 font-semibold">{label}</p>
      <div className="flex gap-2">
        <input readOnly value={value} className="input text-sm" onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn-ghost" onClick={() => navigator.clipboard.writeText(value).catch(() => {})}>Copy</button>
      </div>
    </div>
  );
}
