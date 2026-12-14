"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { Select } from "@/components/ui/select";
import { countryOptions } from "@/lib/customs/countries";

/** Destination country for the customs declaration view (kept in the URL so the view can be shared and reloaded). */
export function DestinationSelect({ value }: { value: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const options = useMemo(() => [{ value: "none", label: "No destination selected" }, ...countryOptions()], []);
  return (
    <Select
      aria-label="Destination country"
      size="sm"
      className="w-64 max-w-full"
      value={value ?? "none"}
      options={options}
      onValueChange={(v) => {
        const next = new URLSearchParams(params.toString());
        if (v === "none") next.delete("dest");
        else next.set("dest", v);
        router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
      }}
    />
  );
}
