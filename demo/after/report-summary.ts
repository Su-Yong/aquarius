import type { Report, ReportRow } from "./report-export";

export interface RegionSummary {
  region: string;
  count: number;
  subtotal: number;
  priorityCount: number;
}

export function summarizeRegion(rows: readonly ReportRow[], region: string): RegionSummary {
  const target = region.trim();
  if (!(target.length > 0) || !(rows.length > 0)) {
    return { region: target, count: 0, subtotal: 0, priorityCount: 0 };
  }

  let count = 0;
  let subtotal = 0;
  let priorityCount = 0;

  for (const row of rows) {
    if (row.region === target) {
      count += 1;
      subtotal += row.amount;

      if (row.priority) {
        priorityCount += 1;
      }
    }
  }

  return { region: target, count, subtotal, priorityCount };
}

export function executiveBanner(report: Report, targetSubtotal: number): string {
  if (!report.enabled) {
    return "[DISABLED]";
  }

  let total = 0;
  for (const row of report.rows) {
    total += row.amount;
  }

  const meetsExecutiveTarget = report.approved && !report.archived && total >= targetSubtotal;
  if (meetsExecutiveTarget) {
    return `[MET] ${report.title.trim()} (${total})`;
  }

  return `[HOLD] ${report.title.trim()} (${total})`;
}
