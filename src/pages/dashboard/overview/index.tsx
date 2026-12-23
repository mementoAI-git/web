import { useEffect } from "react";
import { storageKeys } from "@/utility/constant";
import { useModal } from "@/hooks/use-modal";
import ActivitySummary from "./sections/activity-summary";
import BrowseTopics from "./sections/browse-topics";
import WelcomeSection from "./sections/welcome-section";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";
import { SwiftHome } from "@/components/swift/home/swift-home";
import { SwiftHomeB } from "@/components/swift/home-b/swift-home-b";
import { useSwiftHomeVariant } from "@/hooks/use-swift-home-variant";

export default function OverviewPage() {
  const { open } = useModal();
  const swift = useIsSwiftLayout();
  const swiftHome = useSwiftHomeVariant();

  useEffect(() => {
    try {
      if (localStorage.getItem(storageKeys.welcomeOnce) === "1") {
        localStorage.removeItem(storageKeys.welcomeOnce);
        open?.("welcome");
      }
    } catch {
      /* Storage may be unavailable (private mode, embedded context). */
    }
  }, [open]);

  if (swift) return swiftHome === "b" ? <SwiftHomeB /> : <SwiftHome />;

  return (
    <div className="page-viewport hide-scrollbar">
      <div className="mx-auto flex w-full min-w-0 max-w-[864px] flex-col gap-10 px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-6 sm:gap-12 sm:px-5 sm:pt-12 sm:pb-10 md:pb-16 md:pt-14 md:px-6 lg:px-8">
        <WelcomeSection />
        <ActivitySummary />
        <BrowseTopics />
      </div>
    </div>
  );
}
