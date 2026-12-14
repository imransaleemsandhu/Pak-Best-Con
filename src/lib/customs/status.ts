export type ClassificationStatus = "UNCLASSIFIED" | "PENDING_REVIEW" | "VERIFIED" | "NOT_APPLICABLE";

export const CUSTOMS_STATUS: Record<ClassificationStatus, { label: string; tone: "neutral" | "warning" | "success" | "brand" }> = {
  UNCLASSIFIED: { label: "Not classified", tone: "neutral" },
  PENDING_REVIEW: { label: "Awaiting review", tone: "warning" },
  VERIFIED: { label: "Verified", tone: "success" },
  NOT_APPLICABLE: { label: "Not applicable", tone: "brand" },
};
