import type { Report } from "./report-export";

export type DeliveryChannel = "pager" | "email" | "archive" | "skip";

export function selectDeliveryChannel(
  report: Report,
  urgentWindow: boolean,
  recipientCount: number,
): DeliveryChannel {
  if (report.enabled) {
    if (recipientCount > 0) {
      if (report.archived) {
        return "archive";
      } else {
        if (report.approved && urgentWindow && report.rows.length >= 2) {
          return "pager";
        } else {
          return "email";
        }
      }
    }
  }
  return "skip";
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
