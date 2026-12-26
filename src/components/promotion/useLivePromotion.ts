"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Promotion } from "@/config/promotion";

/** Drops the offer the moment it ends, even if the page was cached or left open. */
export function useLivePromotion(promotion: Promotion | null): Promotion | null {
  const endsAt = promotion ? Date.parse(promotion.endsAt) : 0;
  const subscribe = useCallback(
    (onChange: () => void) => {
      const timer = setTimeout(onChange, Math.min(Math.max(endsAt - Date.now(), 0) + 50, 2_147_483_647));
      return () => clearTimeout(timer);
    },
    [endsAt],
  );
  const live = useSyncExternalStore(subscribe, () => Date.now() < endsAt, () => true);
  return live ? promotion : null;
}
