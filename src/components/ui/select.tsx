"use client";

import { Select as S } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClass } from "./input";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  name?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md";
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  required?: boolean;
}

/** Themed, keyboard-accessible select (Radix). Type-ahead, arrows, Home/End, Escape and outside-click all work. */
export function Select({ options, placeholder = "Select…", className, size = "md", id, ...props }: SelectProps) {
  return (
    <S.Root value={props.value} defaultValue={props.defaultValue} onValueChange={props.onValueChange} name={props.name} disabled={props.disabled} required={props.required}>
      <S.Trigger
        id={id}
        aria-label={props["aria-label"]}
        aria-invalid={props["aria-invalid"]}
        aria-describedby={props["aria-describedby"]}
        className={cn(
          controlClass,
          "group inline-flex items-center justify-between gap-2 text-left data-[placeholder]:text-muted",
          size === "sm" ? "h-10 px-3 text-sm" : "h-[var(--control-h,2.75rem)] px-3.5 text-[0.9375rem]",
          className,
        )}
      >
        <S.Value placeholder={placeholder} />
        <S.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-muted transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={6}
          className="z-[var(--z-popover)] max-h-[min(22rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[var(--radius-md)] border border-line bg-white p-1 shadow-pop data-[state=open]:animate-pop-in"
        >
          <S.ScrollUpButton className="flex h-6 items-center justify-center text-muted">
            <ChevronDown className="size-4 rotate-180" />
          </S.ScrollUpButton>
          <S.Viewport>
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={o.value}
                disabled={o.disabled}
                className="relative flex min-h-10 cursor-pointer select-none items-center rounded-[var(--radius-sm)] py-2 pl-8 pr-3 text-[0.9375rem] text-ink outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-mist data-[highlighted]:text-ink data-[disabled]:opacity-45"
              >
                <S.ItemIndicator className="absolute left-2 inline-flex items-center">
                  <Check className="size-4 text-brand" aria-hidden />
                </S.ItemIndicator>
                <S.ItemText>{o.label}</S.ItemText>
              </S.Item>
            ))}
          </S.Viewport>
          <S.ScrollDownButton className="flex h-6 items-center justify-center text-muted">
            <ChevronDown className="size-4" />
          </S.ScrollDownButton>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}
