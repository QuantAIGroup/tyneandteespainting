"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { readConsent, saveConsent, startPixel, subscribeConsent, trackCall, trackingEnabled, trackPageView } from "@/lib/meta-pixel";

/** Cookie banner plus Meta ad tracking. Tracking only starts after "Accept". */
export function MetaTracking() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  // "loading" on the server, so the banner never flashes for people who have already chosen
  const choice = useSyncExternalStore(subscribeConsent, readConsent, () => "loading" as const);

  useEffect(() => {
    if (choice !== "granted") {
      lastPath.current = null;
      return;
    }
    startPixel();
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackPageView();
  }, [choice, pathname]);

  // Counts taps on any phone number, anywhere on the site
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a[href^="tel:"]')) trackCall();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  if (!trackingEnabled || choice !== null) return null;
  return (
    <section aria-label="Cookie choice" className="fixed inset-x-3 bottom-[80px] z-50 mx-auto max-w-xl rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-ink-950/15 sm:p-5 lg:bottom-6">
      <p className="text-[15px] leading-relaxed text-ink-800">
        <strong className="text-ink-950">Can we use cookies?</strong> They tell us which Facebook adverts bring people here. The site works the same either way.{" "}
        <Link href="/privacy#cookies" className="font-semibold text-brand-600 underline underline-offset-2">
          Find out more
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={() => saveConsent("denied")}>
          Reject
        </Button>
        <Button variant="secondary" onClick={() => saveConsent("granted")}>
          Accept
        </Button>
      </div>
    </section>
  );
}

/** Lets people change their mind at any time. */
export function CookieSettingsButton({ className = "" }: { className?: string }) {
  if (!trackingEnabled) return null;
  return (
    <button type="button" onClick={() => saveConsent(null)} className={className}>
      Cookie settings
    </button>
  );
}
