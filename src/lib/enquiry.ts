/**
 * Customer details form rules + enquiry helpers shared by browser and server.
 */
import { z } from "zod";

// UK postcode (lenient – allows with or without the space)
const UK_POSTCODE = /^[A-Z]{1,2}[0-9][A-Z0-9]?\s?[0-9][A-Z]{2}$/i;
// UK phone number: digits, spaces, +, brackets, hyphens. 10–11 digits (or +44)
const PHONE = /^[+()\d\s-]{10,20}$/;

export const customerDetailsSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.email("Please enter a valid email address").max(200),
  phone: z
    .string()
    .trim()
    .regex(PHONE, "Please enter a valid UK phone number")
    .refine((v) => v.replace(/\D/g, "").length >= 10, "Please enter a valid UK phone number"),
  postcode: z.string().trim().regex(UK_POSTCODE, "Please enter a valid UK postcode, e.g. NE2 1AB"),
  preferredContact: z.enum(["phone", "email", "either"]),
  preferredStartDate: z
    .string()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Please choose a valid date"),
  comments: z.string().trim().max(2000, "Please keep comments under 2,000 characters").optional(),
});

export type CustomerDetails = z.infer<typeof customerDetailsSchema>;

// ---------------------------------------------------------------------
// When the customer wants the work done, and how urgently.
// A requested date and an urgency level only – never a guaranteed booking,
// and urgency never changes the calculated price (any extra labour charge
// for an urgent or rush job is agreed with the customer by the business).
// ---------------------------------------------------------------------
export const COMPLETION_PREFERENCES = ["flexible", "by_date"] as const;
export const URGENCY_LEVELS = ["standard", "urgent", "rush"] as const;
export type CompletionPreference = (typeof COMPLETION_PREFERENCES)[number];
export type UrgencyLevel = (typeof URGENCY_LEVELS)[number];

export const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  standard: "Standard – flexible",
  urgent: "Urgent – earliest available appointment",
  rush: "Rush – prioritise as soon as possible",
};

/** Latest completion date a customer can request (about two years ahead). */
export const MAX_COMPLETION_DAYS_AHEAD = 730;
export const MAX_URGENCY_NOTES = 500;

/** Today's date in the UK, as YYYY-MM-DD. */
export function ukToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Adds whole days to a YYYY-MM-DD date (calendar arithmetic, no time zones involved). */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** True only for a real calendar date written as YYYY-MM-DD (rejects 2027-02-30 etc.). */
export function isRealIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const jobTimingSchema = z
  .object({
    completionPreference: z.enum(COMPLETION_PREFERENCES, "Please tell us when you'd like the work completed"),
    preferredCompletionDate: z.string().trim().optional(),
    urgency: z.enum(URGENCY_LEVELS, "Please tell us how urgently you need the work"),
    urgencyNotes: z.string().trim().max(MAX_URGENCY_NOTES, `Please keep this under ${MAX_URGENCY_NOTES} characters`).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.completionPreference !== "by_date") return;
    const date = v.preferredCompletionDate ?? "";
    const today = ukToday();
    if (!date) {
      ctx.addIssue({ code: "custom", path: ["preferredCompletionDate"], message: "Please choose your preferred completion date" });
    } else if (!isRealIsoDate(date)) {
      ctx.addIssue({ code: "custom", path: ["preferredCompletionDate"], message: "Please choose a valid date" });
    } else if (date <= today) {
      ctx.addIssue({ code: "custom", path: ["preferredCompletionDate"], message: "Please choose a date in the future" });
    } else if (date > addDays(today, MAX_COMPLETION_DAYS_AHEAD)) {
      ctx.addIssue({ code: "custom", path: ["preferredCompletionDate"], message: "Please choose a date within the next two years" });
    }
  })
  // Keep only what applies: no date unless "by a certain date", no notes for a standard job
  .transform((v) => ({
    completionPreference: v.completionPreference,
    preferredCompletionDate: v.completionPreference === "by_date" ? v.preferredCompletionDate! : null,
    urgency: v.urgency,
    urgencyNotes: v.urgency !== "standard" && v.urgencyNotes ? v.urgencyNotes : null,
  }));

export type JobTimingInput = z.input<typeof jobTimingSchema>;
export type JobTiming = z.output<typeof jobTimingSchema>;

// Enquiry statuses are the booking statuses (see lib/payments/booking.ts)
export { BOOKING_STATUSES as ENQUIRY_STATUSES, bookingStatusLabel as statusLabel } from "@/lib/payments/booking";
export type { BookingStatus as EnquiryStatus } from "@/lib/payments/booking";

export function normalisePostcode(postcode: string): string {
  const compact = postcode.replace(/\s+/g, "").toUpperCase();
  return compact.length > 3 ? `${compact.slice(0, -3)} ${compact.slice(-3)}` : compact;
}

/** e.g. "NP-261119-K7QD". No 0/O/1/I so it's easy to read over the phone. */
export function generateReference(date = new Date()): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `NP-${yy}${mm}${dd}-${suffix}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}
