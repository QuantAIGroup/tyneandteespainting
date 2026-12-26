import { Suspense } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileCallBar } from "@/components/layout/MobileCallBar";
import { MetaTracking } from "@/components/tracking/MetaTracking";
import { PromoBanner } from "@/components/promotion/PromoBanner";
import { getPromotion } from "@/lib/promotion";
import { getBusinessSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [business, promotion] = await Promise.all([getBusinessSettings(), getPromotion()]);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:shadow">
        Skip to content
      </a>
      <PromoBanner promotion={promotion} />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      {/* Space so the fixed mobile call bar never covers the footer */}
      <div className="h-[72px] lg:hidden" aria-hidden />
      <MobileCallBar phone={business.phone} />
      <Suspense fallback={null}>
        <MetaTracking />
      </Suspense>
    </>
  );
}
