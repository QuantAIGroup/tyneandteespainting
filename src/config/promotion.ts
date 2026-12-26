/**
 * SEASONAL OFFER
 *
 * Controls the discount in the calculator, the running banner and the snow.
 * It switches itself on and off at the dates below – nothing else to change.
 * To end it early, set `enabled` to false.
 */
export interface Promotion {
  name: string;
  /** Percentage taken off the labour total. */
  percentOff: number;
  /** First moment the offer applies (UK winter time = UTC). */
  startsAt: string;
  /** First moment the offer NO LONGER applies. */
  endsAt: string;
  /** Last day of the offer, as shown to customers. */
  lastDayLabel: string;
}

const enabled = true;

export const PROMOTION: Promotion = {
  name: "Christmas offer",
  percentOff: 20,
  startsAt: "2026-12-26T00:00:00Z",
  endsAt: "2027-02-01T00:00:00Z",
  lastDayLabel: "31 January 2027",
};

/** The offer running at this moment, or null. */
export function promotionAt(now: Date): Promotion | null {
  const t = now.getTime();
  return enabled && t >= Date.parse(PROMOTION.startsAt) && t < Date.parse(PROMOTION.endsAt) ? PROMOTION : null;
}
