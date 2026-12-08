import type { ReportRow } from "./report-export";

export type MemberTier = "none" | "silver" | "gold";

export function discountRate(row: ReportRow, tier: MemberTier, seasonalOpen: boolean): number {
  if (!(row.amount > 0)) {
    return 0;
  }

  const qualifiesForGoldDiscount = tier === "gold" && row.priority && seasonalOpen && row.amount >= 50000;
  if (qualifiesForGoldDiscount) {
    return 0.15;
  }

  const qualifiesForSilverDiscount = tier === "silver" && seasonalOpen && row.amount >= 30000;
  if (qualifiesForSilverDiscount) {
    return 0.08;
  }

  return 0;
}

export function netOrderAmount(
  row: ReportRow,
  tier: MemberTier,
  seasonalOpen: boolean,
  taxExempt: boolean,
): number {
  if (row.amount <= 0) {
    return 0;
  }

  const rate = discountRate(row, tier, seasonalOpen);
  const discounted = Math.round(row.amount * (1 - rate));

  const tax = taxExempt ? 0 : Math.round(discounted * 0.1);
  const settled = discounted + tax;

  return settled;
}
