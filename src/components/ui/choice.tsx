"use client";

import { Accordion as A, Checkbox as C, RadioGroup as R, Slider as SL, Switch as SW, Tabs as TB } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Checkbox({ className, ...props }: ComponentProps<typeof C.Root>) {
  return (
    <C.Root
      className={cn(
        "peer inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] border border-line-strong bg-white shadow-xs transition-colors hover:border-brand data-[state=checked]:border-brand data-[state=checked]:bg-brand disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <C.Indicator className="text-white">
        <Check className="size-3.5" strokeWidth={3} />
      </C.Indicator>
    </C.Root>
  );
}

export function CheckboxField({ label, description, id, ...props }: ComponentProps<typeof C.Root> & { label: ReactNode; description?: ReactNode; id: string }) {
  return (
    <div className="flex items-start gap-3">
      <Checkbox id={id} className="mt-0.5" {...props} />
      <label htmlFor={id} className="cursor-pointer text-sm leading-snug text-ink">
        {label}
        {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
      </label>
    </div>
  );
}

export const RadioGroup = R.Root;

/** Card-style radio option (delivery and payment choices). */
export function RadioCard({ value, title, description, disabled, aside }: { value: string; title: ReactNode; description?: ReactNode; disabled?: boolean; aside?: ReactNode }) {
  return (
    <R.Item
      value={value}
      disabled={disabled}
      className="group flex w-full items-start gap-3 rounded-[var(--radius-md)] border border-line-strong bg-white p-4 text-left transition-[border-color,box-shadow,background-color] hover:border-ink/35 data-[state=checked]:border-brand data-[state=checked]:bg-brand-soft/40 data-[state=checked]:shadow-[0_0_0_3px_rgb(31_79_224/0.12)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-line-strong bg-white group-data-[state=checked]:border-brand">
        <R.Indicator className="size-2.5 rounded-full bg-brand" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
      </span>
      {aside && <span className="shrink-0 text-sm font-semibold text-ink">{aside}</span>}
    </R.Item>
  );
}

export function Switch({ className, ...props }: ComponentProps<typeof SW.Root>) {
  return (
    <SW.Root
      className={cn(
        "inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-line-strong transition-colors data-[state=checked]:bg-brand disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SW.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-xs transition-transform data-[state=checked]:translate-x-[1.375rem]" />
    </SW.Root>
  );
}

export function RangeSlider({ className, labels, ...props }: ComponentProps<typeof SL.Root> & { labels: [string, string] }) {
  return (
    <SL.Root className={cn("relative flex h-6 w-full touch-none select-none items-center", className)} {...props}>
      <SL.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-cloud">
        <SL.Range className="absolute h-full rounded-full bg-brand" />
      </SL.Track>
      {labels.map((label) => (
        <SL.Thumb
          key={label}
          aria-label={label}
          className="block size-5 rounded-full border-2 border-brand bg-white shadow-xs transition-shadow hover:shadow-[0_0_0_6px_rgb(31_79_224/0.12)] focus-visible:shadow-[0_0_0_6px_rgb(31_79_224/0.2)] focus-visible:outline-none"
        />
      ))}
    </SL.Root>
  );
}

export const Tabs = TB.Root;

export function TabsList({ className, ...props }: ComponentProps<typeof TB.List>) {
  return <TB.List className={cn("flex gap-1 overflow-x-auto border-b border-line scrollbar-none", className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TB.Trigger>) {
  return (
    <TB.Trigger
      className={cn(
        "relative h-11 shrink-0 whitespace-nowrap px-4 text-sm font-semibold text-muted transition-colors hover:text-ink data-[state=active]:text-ink after:absolute after:inset-x-3 after:bottom-[-1px] after:h-0.5 after:rounded-full after:bg-transparent after:transition-colors data-[state=active]:after:bg-brand",
        className,
      )}
      {...props}
    />
  );
}

export const TabsContent = TB.Content;

export function Accordion({ items, className }: { items: { id: string; title: ReactNode; content: ReactNode }[]; className?: string }) {
  return (
    <A.Root type="multiple" className={cn("divide-y divide-line border-y border-line", className)}>
      {items.map((item) => (
        <A.Item key={item.id} value={item.id}>
          <A.Header>
            <A.Trigger className="group flex w-full items-center justify-between gap-4 py-4 text-left font-semibold text-ink">
              {item.title}
              <ChevronDown className="size-4 shrink-0 text-muted transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
            </A.Trigger>
          </A.Header>
          <A.Content className="overflow-hidden pb-4 text-sm leading-relaxed text-ink-soft data-[state=open]:animate-slide-down">{item.content}</A.Content>
        </A.Item>
      ))}
    </A.Root>
  );
}
