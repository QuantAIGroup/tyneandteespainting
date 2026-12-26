import "server-only";
import { cacheLife } from "next/cache";
import { promotionAt, type Promotion } from "@/config/promotion";

/** The current offer for public pages. Rechecked every 15 minutes; the browser also hides it the moment it ends. */
export async function getPromotion(): Promise<Promotion | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  return promotionAt(new Date());
}
