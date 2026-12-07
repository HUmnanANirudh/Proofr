import * as React from "react";
import { cn } from "@/lib/utils";

const control =
  "block w-full rounded-lg border border-border bg-background px-3 text-sm placeholder:text-muted/70";

export const Input = ({ className, ...p }: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input className={cn(control, "h-11", className)} {...p} />
);
export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(control, "py-2 leading-relaxed", className)} {...p} />
));
Textarea.displayName = "Textarea";
export const Select = ({ className, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={cn(control, "h-11 w-auto", className)} {...p} />
);

/** A label wrapping its control, with an optional hint line. */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5 text-sm font-semibold">
      <span>{label}</span>
      {children}
      {hint && <span className="block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}
