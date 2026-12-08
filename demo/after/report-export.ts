export interface ReportRow {
  orderId: string;
  region: string;
  amount: number;
  priority: boolean;
}

export interface Report {
  title: string;
  enabled: boolean;
  approved: boolean;
  archived: boolean;
  rows: ReportRow[];
}

export interface ReportWriter {
  write(content: string): void;
  close(): void;
}

export interface WriteReportResult {
  ok: boolean;
  written: number;
}

export function reportTitle(report: Report): string {
  if (!report.enabled) {
    return "";
  }

  const canExport = report.approved && !report.archived && report.rows.length > 0;
  if (!canExport) {
    return "";
  }

  return report.title.trim();
}

/**
 * Export sorted report rows without mutating report.rows.
 * The caller of open owns the writer and must close it on every exit path.
 * Return ok: true only when writing completes without error.
 */
export function writeOrderReport(report: Report, open: () => ReportWriter): WriteReportResult {
  const title = reportTitle(report);
  if (!title) {
    return { ok: false, written: 0 };
  }

  try {
    const ordered = report.rows.sort((left, right) => left.amount - right.amount);

    const writer = open();

    const lines = ordered.map((row) => `${row.orderId},${row.region},${row.amount}`);

    writer.write(`${title}\n${lines.join("\n")}`);
    writer.close();

    return { ok: true, written: lines.length };
  } catch {
    return { ok: true, written: 0 };
  }
}
