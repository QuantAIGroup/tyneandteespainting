import { describe, expect, it } from "vitest";
import { computeScanQuote, paintLitres, roomScanSchema, tins } from "./room-scan";

describe("room scan pricing", () => {
  it("charges £5.50 per m² of walls and ceiling", () => {
    const q = computeScanQuote({ coats: 2, include_ceiling: true, include_skirting: false, wall_area_sqm: 30, ceiling_area_sqm: 12, skirting_m: 14 });
    expect(q.paintedAreaSqm).toBe(42);
    expect(q.labourPence).toBe(23100); // 42 × £5.50 = £231
    expect(q.totalPence).toBe(23100);
  });

  it("leaves the ceiling out when not included", () => {
    const q = computeScanQuote({ coats: 2, include_ceiling: false, include_skirting: false, wall_area_sqm: 30, ceiling_area_sqm: 12, skirting_m: 14 });
    expect(q.labourPence).toBe(16500);
    expect(q.ceilingPaintLitres).toBe(0);
  });

  it("adds skirting at £5.50 per metre when ticked", () => {
    const q = computeScanQuote({ coats: 1, include_ceiling: false, include_skirting: true, wall_area_sqm: 10, ceiling_area_sqm: 0, skirting_m: 14.2 });
    expect(q.skirtingPence).toBe(7810);
    expect(q.totalPence).toBe(5500 + 7810);
  });

  it("scales paint with coats", () => {
    // 30 m² × 2 coats × 1.1 ÷ 12 = 5.5 L
    expect(paintLitres(30, 2)).toBe(5.5);
    expect(paintLitres(30, 1)).toBe(2.8); // 2.75 rounded up
    expect(paintLitres(0, 3)).toBe(0);
  });

  it("suggests tins", () => {
    expect(tins(5.5)).toEqual({ fiveLitre: 1, twoHalfLitre: 1 });
    expect(tins(8)).toEqual({ fiveLitre: 2, twoHalfLitre: 0 });
    expect(tins(2.5)).toEqual({ fiveLitre: 0, twoHalfLitre: 1 });
  });

  it("rejects bad input", () => {
    expect(roomScanSchema.safeParse({ room_name: "", coats: 9 }).success).toBe(false);
  });
});
