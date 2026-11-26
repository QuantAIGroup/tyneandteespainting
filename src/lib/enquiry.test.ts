import { afterEach, describe, expect, it, vi } from "vitest";
import { addDays, customerDetailsSchema, generateReference, isRealIsoDate, jobTimingSchema, normalisePostcode, ukToday } from "./enquiry";

describe("customer details", () => {
  const valid = {
    fullName: "Sam Smith",
    email: "sam@example.com",
    phone: "0191 123 4567",
    postcode: "NE2 1AB",
    preferredContact: "phone" as const,
  };

  it("accepts valid details", () => {
    expect(customerDetailsSchema.safeParse(valid).success).toBe(true);
    expect(customerDetailsSchema.safeParse({ ...valid, postcode: "ne21ab", phone: "+44 7700 900123" }).success).toBe(true);
  });

  it("rejects bad email, phone and postcode", () => {
    expect(customerDetailsSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
    expect(customerDetailsSchema.safeParse({ ...valid, phone: "123" }).success).toBe(false);
    expect(customerDetailsSchema.safeParse({ ...valid, postcode: "12345" }).success).toBe(false);
  });
});

describe("helpers", () => {
  it("normalises postcodes", () => {
    expect(normalisePostcode("ne21ab")).toBe("NE2 1AB");
    expect(normalisePostcode("NE3  4PL")).toBe("NE3 4PL");
  });

  it("generates readable references", () => {
    expect(generateReference(new Date(2026, 10, 19))).toMatch(/^NP-261119-[A-HJ-NP-Z2-9]{4}$/);
  });
});

describe("job timing (completion date and urgency)", () => {
  afterEach(() => vi.useRealTimers());
  // 23:30 UTC on 30 June 2026 is 00:30 on 1 July in the UK (BST) – "today" must follow UK time
  const atUkMidnightEdge = () => vi.useFakeTimers({ now: new Date("2026-06-30T23:30:00Z"), toFake: ["Date"] });

  it("works out today in UK time and real calendar dates", () => {
    atUkMidnightEdge();
    expect(ukToday()).toBe("2026-07-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(isRealIsoDate("2028-02-29")).toBe(true);
    expect(isRealIsoDate("2027-02-29")).toBe(false);
    expect(isRealIsoDate("1/7/2026")).toBe(false);
  });

  it("accepts flexible / standard and drops anything that doesn't apply", () => {
    const r = jobTimingSchema.parse({ completionPreference: "flexible", preferredCompletionDate: "2026-09-01", urgency: "standard", urgencyNotes: "not needed" });
    expect(r).toEqual({ completionPreference: "flexible", preferredCompletionDate: null, urgency: "standard", urgencyNotes: null });
  });

  it("requires a future date (tomorrow at the earliest, within two years) when a date is wanted", () => {
    atUkMidnightEdge();
    const byDate = (d?: string) => jobTimingSchema.safeParse({ completionPreference: "by_date", preferredCompletionDate: d, urgency: "standard" });
    expect(byDate(undefined).success).toBe(false);
    expect(byDate("2026-07-01").success).toBe(false); // today in the UK
    expect(byDate("2026-06-30").success).toBe(false); // yesterday
    expect(byDate("2026-07-02").success).toBe(true); // tomorrow
    expect(byDate("2028-06-30").success).toBe(true); // 730 days ahead
    expect(byDate("2028-07-01").success).toBe(false); // too far ahead
    expect(byDate("2026-02-30").success).toBe(false);
  });

  it("keeps an optional reason only for urgent and rush jobs, up to 500 characters", () => {
    const r = jobTimingSchema.parse({ completionPreference: "flexible", urgency: "rush", urgencyNotes: "  Selling the house  " });
    expect(r).toMatchObject({ urgency: "rush", urgencyNotes: "Selling the house" });
    expect(jobTimingSchema.parse({ completionPreference: "flexible", urgency: "urgent", urgencyNotes: "   " }).urgencyNotes).toBeNull();
    expect(jobTimingSchema.safeParse({ completionPreference: "flexible", urgency: "urgent", urgencyNotes: "x".repeat(501) }).success).toBe(false);
    expect(jobTimingSchema.safeParse({ completionPreference: "flexible", urgency: "asap" }).success).toBe(false);
    expect(jobTimingSchema.safeParse({ urgency: "standard" }).success).toBe(false);
  });
});
