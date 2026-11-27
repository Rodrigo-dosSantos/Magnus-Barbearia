export type QuotaInput = {
  quotaTotal: number;
  usedCount: number;
  pendingCoveredUses: number;
  usageCost: number;
};

export type QuotaResult = {
  remainingUses: number;
  available: boolean;
};

export function computeQuota({
  quotaTotal,
  usedCount,
  pendingCoveredUses,
  usageCost,
}: QuotaInput): QuotaResult {
  const remainingUses = Math.max(
    0,
    quotaTotal - usedCount - pendingCoveredUses,
  );

  return {
    remainingUses,
    available: remainingUses >= usageCost,
  };
}
