"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Pause, Play, Snowflake } from "lucide-react";
import type { Promotion } from "@/config/promotion";
import { Snowfall } from "./Snowfall";
import { useLivePromotion } from "./useLivePromotion";

/** The running offer banner across the top, plus the falling snow. One button pauses both. */
export function PromoBanner({ promotion }: { promotion: Promotion | null }) {
  const promo = useLivePromotion(promotion);
  const [paused, setPaused] = useState(false);
  const pathname = usePathname();
  if (!promo) return null;

  const messages = [`${promo.name}: ${promo.percentOff}% off labour`, `Ends ${promo.lastDayLabel}`, "Get your free instant quote"];
  const run = (copy: number) => (
    <span key={copy} aria-hidden className={`promo-run flex shrink-0 items-center ${copy > 0 ? "promo-copy" : ""}`}>
      {messages.map((m) => (
        <span key={m} className="promo-message flex items-center gap-3 whitespace-nowrap pr-8">
          <Snowflake className="size-4 shrink-0" />
          {m}
        </span>
      ))}
    </span>
  );

  return (
    <>
      <section aria-label={promo.name} className="flex h-11 items-stretch bg-brand-600 text-[15px] font-bold text-white">
        <Link href="/quote" className="flex min-w-0 flex-1 items-center overflow-hidden focus-visible:outline-white focus-visible:-outline-offset-4">
          <span className="sr-only">{messages.join(". ")}</span>
          <span className={`promo-track flex w-max ${paused ? "promo-paused" : ""}`}>{[0, 1, 2, 3, 4, 5].map(run)}</span>
        </Link>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play banner and snow" : "Pause banner and snow"}
          className="promo-toggle grid w-11 shrink-0 place-items-center bg-brand-700 hover:bg-brand-800 focus-visible:outline-white focus-visible:-outline-offset-4"
        >
          {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
        </button>
      </section>
      {/* Fainter on the calculator, so prices and measurements stay easy to read */}
      {!paused && <Snowfall faint={pathname === "/quote"} />}
    </>
  );
}
