import { describe, expect, it } from "vitest";
import { PROMOTION, promotionAt } from "./promotion";
import { DEFAULT_PRICING } from "@/lib/pricing/defaults";
import { calculateQuote } from "@/lib/pricing/engine";

const skirting = (linearMetres: number) => ({ id: "s", type: "skirting" as const, label: "Skirting", linearMetres, coats: 2, condition: "good" as const });

describe("seasonal offer", () => {
  it("runs only between its start and end", () => {
    const start = Date.parse(PROMOTION.startsAt);
    const end = Date.parse(PROMOTION.endsAt);
    expect(promotionAt(new Date(start - 1))).toBeNull();
    expect(promotionAt(new Date(start))).toBe(PROMOTION);
    expect(promotionAt(new Date(end - 1))).toBe(PROMOTION);
    expect(promotionAt(new Date(end))).toBeNull();
  });

  it("shows customers the last day that really applies", () => {
    const last = new Date(Date.parse(PROMOTION.endsAt) - 1);
    expect(new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Europe/London" }).format(last)).toBe(PROMOTION.lastDayLabel);
  });

  it("takes the percentage off the total in whole pence", () => {
    const q = calculateQuote([skirting(8.5)], DEFAULT_PRICING, PROMOTION); // £46.75
    expect(q.discount).toMatchObject({ beforePence: 4675, amountPence: 935 });
    expect(q.totalPence).toBe(3740);
    expect(q.roundingAdjustmentPence).toBe(0);
  });

  it("changes nothing without an offer", () => {
    const q = calculateQuote([skirting(8.5)], DEFAULT_PRICING);
    expect(q.totalPence).toBe(4675);
    expect(q).not.toHaveProperty("discount");
  });
});
