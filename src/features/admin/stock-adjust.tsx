"use client";

import { useState } from "react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { RadioCard, RadioGroup } from "@/components/ui/choice";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { adjustStockAction } from "./catalog-actions";

export function StockAdjustButton({ variantId, sku, current }: { variantId: string; sku: string; current: number }) {
  const { run, pending } = useAdminAction();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"delta" | "set">("delta");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState<"ADJUSTMENT" | "RETURN">("ADJUSTMENT");
  const [note, setNote] = useState("");
  const n = Number.parseInt(amount, 10);
  const valid = Number.isFinite(n) && String(n) === amount.trim() && (mode === "set" ? n >= 0 : n !== 0);
  const result = valid ? (mode === "set" ? n : current + n) : null;

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setAmount(""); setNote(""); } }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">Adjust</Button>
      </DialogTrigger>
      <DialogContent title={`Adjust stock · ${sku}`} description={`Current stock: ${current}`} size="sm">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!valid) return;
            const res = await run(() => adjustStockAction({ variantId, mode, amount: n, reason, note }));
            if (res.ok) setOpen(false);
          }}
        >
          <RadioGroup value={mode} onValueChange={(v) => setMode(v as "delta" | "set")} className="grid grid-cols-2 gap-2" aria-label="Adjustment type">
            <RadioCard value="delta" title="Add / remove" description="e.g. +20 or -3" />
            <RadioCard value="set" title="Set count" description="After a stock take" />
          </RadioGroup>
          <Field label={mode === "set" ? "New stock level" : "Change (use - to remove)"} required>
            <Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
          </Field>
          <Field label="Reason" id="adj-reason">
            <Select id="adj-reason" value={reason} onValueChange={(v) => setReason(v as "ADJUSTMENT" | "RETURN")} options={[{ value: "ADJUSTMENT", label: "Adjustment / stock take" }, { value: "RETURN", label: "Customer return" }]} />
          </Field>
          <Field label="Note (optional)">
            <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. received new batch" />
          </Field>
          <p className="text-sm text-muted" aria-live="polite">
            {result === null ? "Enter a whole number." : result < 0 ? <span className="text-danger">Stock cannot go below zero.</span> : <>New stock will be <strong className="text-ink">{result}</strong>.</>}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={pending} disabled={!valid || (result ?? -1) < 0}>Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
