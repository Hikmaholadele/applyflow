import type { ComponentProps, ReactNode } from "react";
import { STAGE_LABELS, type Stage } from "@/lib/stages";

const button = "inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-medium disabled:opacity-60";

export const buttonStyles = {
  primary: `${button} bg-accent text-accent-fg hover:bg-accent-hover`,
  secondary: `${button} border border-field bg-surface hover:bg-surface-2`,
  danger: `${button} border border-danger text-danger hover:bg-danger-soft`,
};

export const cardStyles = "rounded-xl border border-border bg-surface";

const control =
  "w-full min-h-10 rounded-lg border border-field bg-surface px-3 py-2 text-base sm:text-sm aria-invalid:border-danger";

interface FieldProps {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  className?: string;
}

const describedBy = ({ name, error, hint }: FieldProps) =>
  [error && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(" ") || undefined;

function Field({ field, required, children }: { field: FieldProps; required?: boolean; children: ReactNode }) {
  const { label, name, error, hint, className } = field;
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && (
        <p id={`${name}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** The field's id is its name, so a form can only contain each name once. */
export function TextField({ label, name, error, hint, className, ...props }: FieldProps & ComponentProps<"input">) {
  const field = { label, name, error, hint, className };
  return (
    <Field field={field} required={props.required}>
      <input
        {...props}
        id={name}
        name={name}
        className={control}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(field)}
      />
    </Field>
  );
}

export function SelectField({ label, name, error, hint, className, ...props }: FieldProps & ComponentProps<"select">) {
  const field = { label, name, error, hint, className };
  return (
    <Field field={field} required={props.required}>
      <select
        {...props}
        id={name}
        name={name}
        className={control}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(field)}
      />
    </Field>
  );
}

export function TextAreaField({
  label,
  name,
  error,
  hint,
  className,
  ...props
}: FieldProps & ComponentProps<"textarea">) {
  const field = { label, name, error, hint, className };
  return (
    <Field field={field} required={props.required}>
      <textarea
        {...props}
        id={name}
        name={name}
        className={control}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(field)}
      />
    </Field>
  );
}

export function FormMessage({ children }: { children?: ReactNode }) {
  // Always present, so that screen readers announce a message that appears later. Takes no room while empty.
  return (
    <div role="alert" className="empty:absolute">
      {children && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{children}</p>}
    </div>
  );
}

const STAGE_DOTS: Record<Stage, string> = {
  preparing: "bg-slate-500",
  applied: "bg-blue-500",
  screening: "bg-cyan-500",
  interviewing: "bg-violet-500",
  offer: "bg-amber-500",
  accepted: "bg-green-600",
  rejected: "bg-red-500",
  withdrawn: "bg-stone-400",
};

export function StageDot({ stage }: { stage: Stage }) {
  return <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${STAGE_DOTS[stage]}`} />;
}

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-0.5 text-sm whitespace-nowrap">
      <StageDot stage={stage} />
      {STAGE_LABELS[stage]}
    </span>
  );
}
