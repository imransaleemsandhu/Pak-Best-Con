"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface QuantityInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: "sm" | "md";
  label?: string;
  className?: string;
}

/** Themed stepper replacing the native number spinner. Typing is allowed; the value is clamped on blur. */
export function QuantityInput({ value, onChange, min = 1, max = 999, disabled, size = "md", label = "Quantity", className }: QuantityInputProps) {
  const [draft, setDraft] = useState(String(value));
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(String(value));
  }
  const commit = (raw: string) => {
    const n = Number.parseInt(raw, 10);
    const next = Number.isFinite(n) ? Math.min(Math.max(n, min), max) : value;
    setDraft(String(next));
    if (next !== value) onChange(next);
  };
  const h = size === "sm" ? "h-9" : "h-11";
  const btn = cn("flex w-9 items-center justify-center text-ink transition-colors hover:bg-cloud disabled:text-muted/40 disabled:hover:bg-transparent", h);
  return (
    <div className={cn("inline-flex items-stretch overflow-hidden rounded-[var(--radius-sm)] border border-line-strong bg-white", disabled && "opacity-60", className)} role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={disabled || value <= min} aria-label={`Decrease ${label.toLowerCase()}`}>
        <Minus className="size-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ""))}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && commit((e.target as HTMLInputElement).value)}
        className={cn("w-12 border-x border-line bg-transparent text-center text-[0.9375rem] font-semibold text-ink tabular focus-visible:bg-brand-soft/50 focus-visible:outline-none", h)}
      />
      <button type="button" className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max} aria-label={`Increase ${label.toLowerCase()}`}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}
