import { describe, expect, test } from "vitest";

import * as afterDelivery from "../after/report-delivery";
import * as afterDiscount from "../after/report-discount";
import * as afterExport from "../after/report-export";
import * as afterSummary from "../after/report-summary";
import * as beforeDelivery from "../before/report-delivery";
import * as beforeDiscount from "../before/report-discount";
import * as beforeExport from "../before/report-export";
import * as beforeSummary from "../before/report-summary";

const createRows = (): beforeExport.ReportRow[] => [
  { orderId: "ORD-20", region: "seoul", amount: 60000, priority: true },
  { orderId: "ORD-10", region: "busan", amount: 35000, priority: false },
  { orderId: "ORD-30", region: "seoul", amount: 25000, priority: true },
];

const createReport = (overrides: Partial<beforeExport.Report> = {}): beforeExport.Report => ({
  title: "  4분기 주문 정산 보고서  ",
  enabled: true,
  approved: true,
  archived: false,
  rows: createRows(),
  ...overrides,
});

describe("before vs after behavior equivalence", () => {
  test("reportTitle produces identical outputs across all states", () => {
    const variants = [
      createReport(),
      createReport({ enabled: false }),
      createReport({ approved: false }),
      createReport({ archived: true }),
      createReport({ rows: [] }),
    ];

    for (const report of variants) {
      expect(afterExport.reportTitle(report)).toBe(beforeExport.reportTitle(report));
    }
  });

  test("writeOrderReport preserves payload, writer calls, and fallback behavior", () => {
    const beforeChunks: string[] = [];
    const afterChunks: string[] = [];

    const beforeOk = beforeExport.writeOrderReport(createReport(), () => ({
      write: (content) => beforeChunks.push(content),
      close: () => undefined,
    }));
    const afterOk = afterExport.writeOrderReport(createReport(), () => ({
      write: (content) => afterChunks.push(content),
      close: () => undefined,
    }));

    expect(afterOk).toEqual(beforeOk);
    expect(afterChunks).toEqual(beforeChunks);

    const throwingOpen = () => ({
      write: () => {
        throw new Error("disk full");
      },
      close: () => undefined,
    });
    expect(afterExport.writeOrderReport(createReport(), throwingOpen)).toEqual(
      beforeExport.writeOrderReport(createReport(), throwingOpen),
    );
  });

  test("discountRate and netOrderAmount match across tiers and edge amounts", () => {
    const rows: beforeExport.ReportRow[] = [
      { orderId: "1", region: "seoul", amount: 60000, priority: true },
      { orderId: "2", region: "seoul", amount: 40000, priority: false },
      { orderId: "3", region: "busan", amount: 20000, priority: true },
      { orderId: "4", region: "jeju", amount: 0, priority: true },
      { orderId: "5", region: "jeju", amount: Number.NaN, priority: true },
    ];
    const tiers = ["none", "silver", "gold"] as const;

    for (const row of rows) {
      for (const tier of tiers) {
        for (const seasonalOpen of [true, false]) {
          expect(afterDiscount.discountRate(row, tier, seasonalOpen)).toBe(
            beforeDiscount.discountRate(row, tier, seasonalOpen),
          );
          for (const taxExempt of [true, false]) {
            expect(afterDiscount.netOrderAmount(row, tier, seasonalOpen, taxExempt)).toBe(
              beforeDiscount.netOrderAmount(row, tier, seasonalOpen, taxExempt),
            );
          }
        }
      }
    }
  });

  test("summarizeRegion and executiveBanner match across regions and thresholds", () => {
    for (const region of [" seoul ", "busan", "jeju", "   "]) {
      expect(afterSummary.summarizeRegion(createRows(), region)).toEqual(
        beforeSummary.summarizeRegion(createRows(), region),
      );
    }

    for (const target of [50000, 120000, 200000]) {
      for (const report of [
        createReport(),
        createReport({ enabled: false }),
        createReport({ approved: false }),
        createReport({ archived: true }),
      ]) {
        expect(afterSummary.executiveBanner(report, target)).toBe(
          beforeSummary.executiveBanner(report, target),
        );
      }
    }
  });

  test("selectDeliveryChannel and formatDeliveryNotice match across channels", () => {
    const reports = [
      createReport(),
      createReport({ enabled: false }),
      createReport({ archived: true }),
      createReport({ approved: false }),
      createReport({ title: "   ", rows: [createRows()[0]!] }),
    ];

    for (const report of reports) {
      for (const urgent of [true, false]) {
        for (const recipients of [0, 1, 3]) {
          const beforeChannel = beforeDelivery.selectDeliveryChannel(report, urgent, recipients);
          const afterChannel = afterDelivery.selectDeliveryChannel(report, urgent, recipients);
          expect(afterChannel).toBe(beforeChannel);
          expect(afterDelivery.formatDeliveryNotice(report, afterChannel, recipients)).toBe(
            beforeDelivery.formatDeliveryNotice(report, beforeChannel, recipients),
          );
        }
      }
    }
  });
});
