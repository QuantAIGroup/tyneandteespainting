import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { computeScanQuote, roomScanSchema } from "@/lib/room-scan";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Receives a scanned room from the Tyne & Tees LiDAR iPhone app.
 * The app must send:  Authorization: Bearer <SCAN_APP_KEY>
 * The price and paint are worked out again here, so the app can't change them.
 */
function keyIsValid(request: Request): boolean {
  const expected = process.env.SCAN_APP_KEY;
  if (!expected || expected.length < 24) return false;
  const header = request.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!process.env.SCAN_APP_KEY) {
    return NextResponse.json({ error: "Room scans aren't switched on yet (SCAN_APP_KEY missing)." }, { status: 503 });
  }
  if (!keyIsValid(request)) {
    return NextResponse.json({ error: "Wrong app key. Check the key in the app's Settings." }, { status: 401 });
  }
  const supabase = createAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "The database isn't connected." }, { status: 503 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = roomScanSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check the scan" }, { status: 400 });
  }
  const s = parsed.data;
  const q = computeScanQuote(s);

  const { data, error } = await supabase
    .from("room_scans")
    .insert({
      customer_name: s.customer_name || null,
      customer_postcode: s.customer_postcode?.toUpperCase() || null,
      room_name: s.room_name,
      notes: s.notes || null,
      coats: s.coats,
      include_ceiling: s.include_ceiling,
      include_skirting: s.include_skirting,
      wall_area_sqm: s.wall_area_sqm,
      ceiling_area_sqm: s.ceiling_area_sqm,
      skirting_m: s.skirting_m,
      door_trim_m: s.door_trim_m,
      window_trim_m: s.window_trim_m,
      door_count: s.door_count,
      window_count: s.window_count,
      walls: s.walls ?? null,
      wall_paint_litres: q.wallPaintLitres,
      ceiling_paint_litres: q.ceilingPaintLitres,
      labour_pence: q.labourPence,
      skirting_pence: q.skirtingPence,
      total_pence: q.totalPence,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Room scan insert failed", error);
    return NextResponse.json({ error: "Couldn't save the scan. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data.id, total_pence: q.totalPence });
}
