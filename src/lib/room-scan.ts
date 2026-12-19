import { z } from "zod";

/**
 * Prices and paint maths for rooms scanned with the LiDAR iPhone app.
 * The iPhone app uses the same numbers (TyneTeesScan/Sources/Quote.swift) –
 * if you change one, change the other.
 */
export const SCAN_PRICING = {
  /** £5.50 per m² of wall and ceiling */
  ratePencePerSqm: 550,
  /** Skirting at your normal price, £5.50 per metre */
  skirtingPencePerMetre: 550,
  /** Typical emulsion coverage, m² per litre per coat */
  coverageSqmPerLitre: 12,
  /** Extra 10% for waste and touch-ups */
  wasteFactor: 1.1,
} as const;

export const roomScanSchema = z.object({
  customer_name: z.string().trim().max(100).optional(),
  customer_postcode: z.string().trim().max(12).optional(),
  room_name: z.string().trim().min(1, "Please name the room").max(80),
  notes: z.string().trim().max(2000).optional(),
  coats: z.number().int().min(1).max(5),
  include_ceiling: z.boolean(),
  include_skirting: z.boolean(),
  wall_area_sqm: z.number().min(0).max(1000),
  ceiling_area_sqm: z.number().min(0).max(500),
  skirting_m: z.number().min(0).max(500),
  door_trim_m: z.number().min(0).max(500),
  window_trim_m: z.number().min(0).max(500),
  door_count: z.number().int().min(0).max(50),
  window_count: z.number().int().min(0).max(50),
  walls: z
    .array(z.object({ width_m: z.number().min(0).max(50), height_m: z.number().min(0).max(10) }))
    .max(60)
    .optional(),
});

export type RoomScanInput = z.infer<typeof roomScanSchema>;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Litres needed for an area, rounded UP to the nearest 0.1 L. */
export function paintLitres(areaSqm: number, coats: number): number {
  if (areaSqm <= 0) return 0;
  const litres = (areaSqm * coats * SCAN_PRICING.wasteFactor) / SCAN_PRICING.coverageSqmPerLitre;
  return Math.ceil(Math.round(litres * 1000) / 100) / 10;
}

/** Fewest standard UK tins (5 L and 2.5 L) that cover the litres needed. */
export function tins(litres: number): { fiveLitre: number; twoHalfLitre: number } {
  if (litres <= 0) return { fiveLitre: 0, twoHalfLitre: 0 };
  let fiveLitre = Math.floor(litres / 5);
  const rest = litres - fiveLitre * 5;
  let twoHalfLitre = 0;
  if (rest > 2.5) fiveLitre += 1;
  else if (rest > 0) twoHalfLitre = 1;
  return { fiveLitre, twoHalfLitre };
}

export function computeScanQuote(input: Pick<RoomScanInput, "coats" | "include_ceiling" | "include_skirting" | "wall_area_sqm" | "ceiling_area_sqm" | "skirting_m">) {
  const wallArea = round2(input.wall_area_sqm);
  const ceilingArea = input.include_ceiling ? round2(input.ceiling_area_sqm) : 0;
  const paintedArea = round2(wallArea + ceilingArea);
  const labourPence = Math.round(paintedArea * SCAN_PRICING.ratePencePerSqm);
  const skirtingPence = input.include_skirting ? Math.round(round2(input.skirting_m) * SCAN_PRICING.skirtingPencePerMetre) : 0;
  return {
    paintedAreaSqm: paintedArea,
    wallPaintLitres: paintLitres(wallArea, input.coats),
    ceilingPaintLitres: paintLitres(ceilingArea, input.coats),
    labourPence,
    skirtingPence,
    totalPence: labourPence + skirtingPence,
  };
}

export const formatPounds = (pence: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);
