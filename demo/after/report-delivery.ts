import type { Report } from "./report-export";

export type DeliveryChannel = "pager" | "email" | "archive" | "skip";

export function selectDeliveryChannel(
  report: Report,
  urgentWindow: boolean,
  recipientCount: number,
): DeliveryChannel {
  if (!report.enabled || !(recipientCount > 0)) {
    return "skip";
  }

  if (report.archived) {
    return "archive";
  }

  const shouldPage = report.approved && urgentWindow && report.rows.length >= 2;
  if (shouldPage) {
    return "pager";
  }

  return "email";
}

export function formatDeliveryNotice(
  report: Report,
  channel: DeliveryChannel,
  recipientCount: number,
): string {
  if (channel === "skip" || recipientCount <= 0) {
    return "SKIP:0";
  }

  const cleanTitle = report.title.trim() || "Untitled";
  const priorityTotal = report.rows.filter((row) => row.priority).length;

  const header = `${channel.toUpperCase()}:${recipientCount}`;
  const summary = `${cleanTitle} (rows=${report.rows.length}, priority=${priorityTotal})`;

  return `${header} | ${summary}`;
}
