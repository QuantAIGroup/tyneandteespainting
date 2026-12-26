import type { QuoteDiscount } from "@/lib/pricing/types";
import { money } from "./prices";

/** "Was £198.00, 20% off" under a running total on a dark panel. */
export function DiscountNote({ discount }: { discount?: QuoteDiscount }) {
  if (!discount) return null;
  return (
    <span className="block text-xs font-semibold text-brand-200">
      Was <s>{money(discount.beforePence)}</s>, {discount.percentOff}% off
    </span>
  );
}
