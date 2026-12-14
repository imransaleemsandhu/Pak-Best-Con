"use client";

import { TimeChart } from "@/components/admin/charts";
import { formatPrice, MINOR_PER_MAJOR } from "@/lib/money";

/** Compact rupee axis labels: Rs 0 / Rs 500 / Rs 12K / Rs 1.5M (one style per axis). */
export function compactRupees(minor: number): string {
  const major = minor / MINOR_PER_MAJOR;
  if (major === 0) return "Rs 0";
  if (major >= 1_000_000) return `Rs ${(major / 1_000_000).toLocaleString("en-GB", { maximumFractionDigits: 1 })}M`;
  if (major >= 10_000) return `Rs ${(major / 1_000).toLocaleString("en-GB", { maximumFractionDigits: 1 })}K`;
  return `Rs ${major.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;
}

export function RevenueTrend({ data }: { data: { day: string; paidRevenueMinor: number }[] }) {
  return <TimeChart kind="area" name="Paid revenue" data={data.map((d) => ({ x: d.day, y: d.paidRevenueMinor }))} format={formatPrice} formatAxis={compactRupees} empty="No payments recorded in this period." />;
}

export function OrdersTrend({ data }: { data: { day: string; orders: number }[] }) {
  const n = (v: number) => v.toLocaleString("en-PK");
  return <TimeChart kind="columns" name="Orders placed" height={180} integer data={data.map((d) => ({ x: d.day, y: d.orders }))} format={(v) => `${n(v)} order${v === 1 ? "" : "s"}`} formatAxis={n} empty="No orders placed in this period." />;
}
