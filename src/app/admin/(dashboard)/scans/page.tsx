import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { formatPounds, tins } from "@/lib/room-scan";
import { createSessionClient } from "@/lib/supabase/server";

function tinText(litres: number) {
  const t = tins(litres);
  const parts = [];
  if (t.fiveLitre) parts.push(`${t.fiveLitre} × 5 L`);
  if (t.twoHalfLitre) parts.push(`${t.twoHalfLitre} × 2.5 L`);
  return parts.length ? parts.join(" + ") : "–";
}

export default async function ScansPage() {
  await connection(); // admin data is always read at request time
  await requireAdmin();
  const supabase = (await createSessionClient())!;
  const { data, error } = await supabase.from("room_scans").select("*").order("created_at", { ascending: false }).limit(200);
  const rows = data ?? [];

  return (
    <div>
      <h1 className="text-3xl">Room scans</h1>
      <p className="mt-1 text-ink-600">Rooms measured with the LiDAR iPhone app. Walls and ceiling at £5.50 per m².</p>
      {error && <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-900">Could not load scans: {error.message}</p>}
      <ul className="mt-6 space-y-4">
        {rows.length === 0 && <li className="rounded-xl bg-white p-8 text-center text-ink-600 ring-1 ring-ink-900/10">No scans yet.</li>}
        {rows.map((r) => {
          const wallL = Number(r.wall_paint_litres);
          const ceilL = Number(r.ceiling_paint_litres);
          return (
            <li key={r.id as string} className="rounded-xl bg-white p-5 ring-1 ring-ink-900/10">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-950">
                    {r.room_name as string}
                    {r.customer_name ? <span className="font-normal text-ink-700"> · {r.customer_name as string}</span> : null}
                    {r.customer_postcode ? <span className="font-normal text-ink-700"> · {r.customer_postcode as string}</span> : null}
                  </p>
                  <p className="text-sm text-ink-600">
                    {new Date(r.created_at as string).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" })} · {r.coats as number} coat{r.coats === 1 ? "" : "s"}
                  </p>
                </div>
                <p className="text-2xl font-extrabold text-brand-600">{formatPounds(r.total_pence as number)}</p>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
                <div><dt className="text-ink-600">Walls</dt><dd className="font-semibold">{Number(r.wall_area_sqm).toFixed(2)} m²</dd></div>
                <div><dt className="text-ink-600">Ceiling</dt><dd className="font-semibold">{r.include_ceiling ? `${Number(r.ceiling_area_sqm).toFixed(2)} m²` : "Not included"}</dd></div>
                <div><dt className="text-ink-600">Wall paint</dt><dd className="font-semibold">{wallL.toFixed(1)} L <span className="font-normal text-ink-600">({tinText(wallL)})</span></dd></div>
                <div><dt className="text-ink-600">Ceiling paint</dt><dd className="font-semibold">{ceilL ? `${ceilL.toFixed(1)} L` : "–"} {ceilL ? <span className="font-normal text-ink-600">({tinText(ceilL)})</span> : null}</dd></div>
                <div><dt className="text-ink-600">Skirting</dt><dd className="font-semibold">{Number(r.skirting_m).toFixed(2)} m{r.include_skirting ? ` · ${formatPounds(r.skirting_pence as number)}` : ""}</dd></div>
                <div><dt className="text-ink-600">Door frames ({r.door_count as number})</dt><dd className="font-semibold">{Number(r.door_trim_m).toFixed(2)} m</dd></div>
                <div><dt className="text-ink-600">Window trim ({r.window_count as number})</dt><dd className="font-semibold">{Number(r.window_trim_m).toFixed(2)} m</dd></div>
                <div><dt className="text-ink-600">Walls + ceiling labour</dt><dd className="font-semibold">{formatPounds(r.labour_pence as number)}</dd></div>
              </dl>
              {r.notes ? <p className="mt-3 whitespace-pre-wrap text-[15px] text-ink-900">{r.notes as string}</p> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
