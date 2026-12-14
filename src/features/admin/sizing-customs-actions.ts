"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/guards";
import { AppError, parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { LIMITS, rateLimitLocal } from "@/lib/rate-limit";
import { classificationSearchSchema, customsInputSchema, hsCheckSchema } from "@/lib/validation/customs";
import { sizeChartInputSchema } from "@/lib/validation/sizing";
import { approveCustoms, checkAgainstOfficialTariff, findClassificationCandidates, markCustomsNotApplicable, saveCustoms, type ClassificationSuggestion, type OfficialCheck } from "@/services/admin/customs";
import { approveSizeChart, createSizeChart, deleteSizeChart, setSizeChartArchived, updateSizeChart } from "@/services/admin/size-charts";

const id = z.string().min(1).max(40);

// ───────────── Size charts ─────────────

export async function saveSizeChartAction(input: unknown, chartId?: string): Promise<ActionResult<{ id: string; status: string }>> {
  return runAction(async () => {
    const user = await requireStaff("sizecharts:write");
    const data = parseOrThrow(sizeChartInputSchema, input);
    const result = chartId ? { id: chartId, ...(await updateSizeChart(parseOrThrow(id, chartId), data, user.id)) } : { id: await createSizeChart(data, user.id), status: "DRAFT" };
    revalidatePath("/", "layout");
    return result;
  }, "Size chart saved.");
}

export async function approveSizeChartAction(chartId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("sizecharts:approve");
    await approveSizeChart(parseOrThrow(id, chartId), user.id);
    revalidatePath("/", "layout");
    return null;
  }, "Size chart approved — conversions are now shown to shoppers.");
}

export async function archiveSizeChartAction(chartId: string, archived: boolean): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("sizecharts:write");
    await setSizeChartArchived(parseOrThrow(id, chartId), Boolean(archived), user.id);
    revalidatePath("/admin/size-charts");
    return null;
  }, archived ? "Size chart archived." : "Size chart restored as a draft.");
}

export async function deleteSizeChartAction(chartId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("sizecharts:write");
    await deleteSizeChart(parseOrThrow(id, chartId), user.id);
    revalidatePath("/admin/size-charts");
    return null;
  }, "Size chart deleted.");
}

// ───────────── Customs classification ─────────────

export async function saveCustomsAction(productId: string, input: unknown): Promise<ActionResult<{ status: string }>> {
  return runAction(async () => {
    const user = await requireStaff("customs:write");
    const result = await saveCustoms(parseOrThrow(id, productId), parseOrThrow(customsInputSchema, input), user.id);
    revalidatePath(`/admin/products/${productId}`);
    return result;
  }, "Customs information saved.");
}

export async function approveCustomsAction(productId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("customs:approve");
    await approveCustoms(parseOrThrow(id, productId), user.id);
    revalidatePath(`/admin/products/${productId}`);
    return null;
  }, "Classification verified.");
}

export async function markCustomsNotApplicableAction(productId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("customs:approve");
    await markCustomsNotApplicable(parseOrThrow(id, productId), user.id);
    revalidatePath(`/admin/products/${productId}`);
    return null;
  }, "Marked as not needing a customs classification.");
}

async function lookupGuard(userId: string) {
  if (!rateLimitLocal(`tariff:${userId}`, LIMITS.tariffLookup.limit, LIMITS.tariffLookup.windowMs).allowed) {
    throw new AppError("RATE_LIMITED", "Too many lookups. Please wait a minute.");
  }
}

export async function findClassificationCandidatesAction(productId: string | null, input: unknown): Promise<ActionResult<{ suggestions: ClassificationSuggestion[]; officialReachable: boolean }>> {
  return runAction(async () => {
    const user = await requireStaff("customs:write");
    await lookupGuard(user.id);
    const { query } = parseOrThrow(classificationSearchSchema, input);
    return findClassificationCandidates(query, productId ? parseOrThrow(id, productId) : null);
  });
}

export async function checkOfficialTariffAction(input: unknown): Promise<ActionResult<OfficialCheck>> {
  return runAction(async () => {
    const user = await requireStaff("customs:write");
    await lookupGuard(user.id);
    const { hsCode, gbCode } = parseOrThrow(hsCheckSchema, input);
    return checkAgainstOfficialTariff(hsCode, gbCode);
  });
}
