import { describe, expect, test } from "vitest";

import { formatDeliveryNotice, selectDeliveryChannel } from "../src/report-delivery";
import { discountRate, netOrderAmount } from "../src/report-discount";
import { reportTitle, writeOrderReport, type Report, type ReportRow } from "../src/report-export";
import { executiveBanner, summarizeRegion } from "../src/report-summary";

const createRows = (): ReportRow[] => [
  { orderId: "ORD-20", region: "seoul", amount: 60000, priority: true },
  { orderId: "ORD-10", region: "busan", amount: 35000, priority: false },
  { orderId: "ORD-30", region: "seoul", amount: 25000, priority: true },
];

const createReport = (overrides: Partial<Report> = {}): Report => ({
  title: "  4분기 주문 정산 보고서  ",
  enabled: true,
  approved: true,
  archived: false,
  rows: createRows(),
  ...overrides,
});

describe("report-export", () => {
  test("returns trimmed title only for enabled, approved, active, non-empty reports", () => {
    expect(reportTitle(createReport())).toBe("4분기 주문 정산 보고서");
    expect(reportTitle(createReport({ enabled: false }))).toBe("");
    expect(reportTitle(createReport({ approved: false }))).toBe("");
    expect(reportTitle(createReport({ archived: true }))).toBe("");
    expect(reportTitle(createReport({ rows: [] }))).toBe("");
  });

  test("skips opening writer when report is ineligible", () => {
    let opened = 0;
    const result = writeOrderReport(createReport({ approved: false }), () => {
      opened += 1;
      return { write: () => undefined, close: () => undefined };
    });

    expect(result).toEqual({ ok: false, written: 0 });
    expect(opened).toBe(0);
  });

  test("writes amount-sorted CSV payload and closes writer on success", () => {
    const chunks: string[] = [];
    let closed = 0;
    const result = writeOrderReport(createReport(), () => ({
      write: (content) => {
        chunks.push(content);
      },
      close: () => {
        closed += 1;
      },
    }));

    expect(result).toEqual({ ok: true, written: 3 });
    expect(closed).toBe(1);
    expect(chunks).toEqual([
      [
        "4분기 주문 정산 보고서",
        "ORD-30,seoul,25000",
        "ORD-10,busan,35000",
        "ORD-20,seoul,60000",
      ].join("\n"),
    ]);
  });

  test("preserves observable fallback result when writer throws", () => {
    const result = writeOrderReport(createReport(), () => ({
      write: () => {
        throw new Error("disk full");
      },
      close: () => undefined,
    }));

    expect(result).toEqual({ ok: true, written: 0 });
  });
});

describe("report-discount", () => {
  const vipRow: ReportRow = { orderId: "ORD-1", region: "seoul", amount: 60000, priority: true };
  const regularRow: ReportRow = {
    orderId: "ORD-2",
    region: "busan",
    amount: 40000,
    priority: false,
  };

  test("computes tier and seasonal discount rates", () => {
    expect(discountRate(vipRow, "gold", true)).toBe(0.15);
    expect(discountRate(vipRow, "gold", false)).toBe(0);
    expect(discountRate(regularRow, "gold", true)).toBe(0);
    expect(discountRate(regularRow, "silver", true)).toBe(0.08);
    expect(discountRate({ ...regularRow, amount: 20000 }, "silver", true)).toBe(0);
    expect(discountRate({ ...vipRow, amount: 0 }, "gold", true)).toBe(0);
  });

  test("calculates net settled order amount with optional tax exemption", () => {
    expect(netOrderAmount(vipRow, "gold", true, false)).toBe(56100);
    expect(netOrderAmount(vipRow, "gold", true, true)).toBe(51000);
    expect(netOrderAmount({ ...vipRow, amount: -500 }, "gold", true, false)).toBe(0);
  });
});

describe("report-summary", () => {
  test("aggregates matching region counts, subtotals, and priority orders", () => {
    expect(summarizeRegion(createRows(), " seoul ")).toEqual({
      region: "seoul",
      count: 2,
      subtotal: 85000,
      priorityCount: 2,
    });
    expect(summarizeRegion(createRows(), "jeju")).toEqual({
      region: "jeju",
      count: 0,
      subtotal: 0,
      priorityCount: 0,
    });
    expect(summarizeRegion([], "seoul")).toEqual({
      region: "seoul",
      count: 0,
      subtotal: 0,
      priorityCount: 0,
    });
    expect(summarizeRegion(createRows(), "   ")).toEqual({
      region: "",
      count: 0,
      subtotal: 0,
      priorityCount: 0,
    });
  });

  test("formats executive banner according to approval and subtotal target", () => {
    expect(executiveBanner(createReport(), 100000)).toBe("[MET] 4분기 주문 정산 보고서 (120000)");
    expect(executiveBanner(createReport(), 150000)).toBe("[HOLD] 4분기 주문 정산 보고서 (120000)");
    expect(executiveBanner(createReport({ archived: true }), 100000)).toBe(
      "[HOLD] 4분기 주문 정산 보고서 (120000)",
    );
    expect(executiveBanner(createReport({ enabled: false }), 100000)).toBe("[DISABLED]");
  });
});

describe("report-delivery", () => {
  test("routes delivery channel across skip, archive, pager, and email", () => {
    expect(selectDeliveryChannel(createReport({ enabled: false }), true, 3)).toBe("skip");
    expect(selectDeliveryChannel(createReport(), true, 0)).toBe("skip");
    expect(selectDeliveryChannel(createReport({ archived: true }), true, 2)).toBe("archive");
    expect(selectDeliveryChannel(createReport(), true, 2)).toBe("pager");
    expect(selectDeliveryChannel(createReport(), false, 2)).toBe("email");
    expect(selectDeliveryChannel(createReport({ rows: [createRows()[0]!] }), true, 2)).toBe(
      "email",
    );
  });

  test("formats delivery notice string", () => {
    expect(formatDeliveryNotice(createReport(), "pager", 3)).toBe(
      "PAGER:3 | 4분기 주문 정산 보고서 (rows=3, priority=2)",
    );
    expect(formatDeliveryNotice(createReport({ title: "   " }), "email", 1)).toBe(
      "EMAIL:1 | Untitled (rows=3, priority=2)",
    );
    expect(formatDeliveryNotice(createReport(), "skip", 3)).toBe("SKIP:0");
    expect(formatDeliveryNotice(createReport(), "email", 0)).toBe("SKIP:0");
  });
});
