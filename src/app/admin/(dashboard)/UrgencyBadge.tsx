import { Zap } from "lucide-react";
import { URGENCY_LABELS, type UrgencyLevel } from "@/lib/enquiry";

/** Urgent / Rush flag for the admin area. Standard (and older enquiries without an answer) show nothing. */
export function UrgencyBadge({ urgency }: { urgency: string | null | undefined }) {
  if (urgency !== "urgent" && urgency !== "rush") return null;
  return (
    <span
      title={URGENCY_LABELS[urgency as UrgencyLevel]}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${
        urgency === "rush" ? "bg-red-700 text-white" : "bg-amber-100 text-amber-900 ring-1 ring-amber-300"
      }`}
    >
      <Zap className="size-3.5" aria-hidden />
      {urgency === "rush" ? "Rush" : "Urgent"}
    </span>
  );
}

/** "12 January 2027" from a YYYY-MM-DD date column (no time-zone shift). */
export function formatIsoDate(value: string): string {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
}
