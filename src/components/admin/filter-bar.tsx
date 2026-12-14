"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, type SelectOption } from "@/components/ui/select";

type FilterField =
  | { kind: "select"; name: string; label: string; options: SelectOption[] }
  | { kind: "date"; name: string; label: string };

/** URL-driven filters for admin lists. Search is submitted (no request per keystroke); selects apply immediately. */
export function FilterBar({ fields = [], searchPlaceholder = "Search…" }: { fields?: FilterField[]; searchPlaceholder?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  const apply = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "" || v === "all") next.delete(k);
      else next.set(k, v);
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    apply({ q: q.trim() || null });
  };
  const active = [...params.keys()].some((k) => k !== "page");

  return (
    <div className="mb-4 flex flex-col gap-2 rounded-[var(--radius-lg)] border border-line bg-white p-3 lg:flex-row lg:items-start">
      <form onSubmit={onSubmit} role="search" className="flex min-w-0 flex-1 gap-2 lg:min-w-72">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder} aria-label="Search" type="search" leading={<Search className="size-4" />} className="h-10" />
        <Button type="submit" variant="secondary" className="h-10 shrink-0">
          Search
        </Button>
      </form>
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:justify-end">
        {fields.map((f) =>
          f.kind === "select" ? (
            <Select key={f.name} size="sm" aria-label={f.label} className="h-10 sm:w-44" value={params.get(f.name) ?? "all"} onValueChange={(v) => apply({ [f.name]: v })} options={[{ value: "all", label: `All ${f.label.toLowerCase()}` }, ...f.options]} />
          ) : (
            <label key={f.name} className="flex flex-col text-xs font-medium text-muted">
              {f.label}
              <Input type="date" className="h-10 sm:w-40" value={params.get(f.name) ?? ""} onChange={(e) => apply({ [f.name]: e.target.value || null })} />
            </label>
          ),
        )}
        {active && (
          <Button variant="ghost" className="h-10" onClick={() => { setQ(""); router.push(pathname); }}>
            <X className="size-4" /> Clear
          </Button>
        )}
      </div>
    </div>
  );
}
