import { useLocation } from "react-router-dom";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";
import { SwiftChatSkeleton } from "@/components/swift/swift-skeleton";
import { isChatWorkspace } from "@/pages/dashboard/component/chat-workspace";

export default function Loader() {
  const swift = useIsSwiftLayout();
  const { pathname, search } = useLocation();
  // Swift's own chat draws its own top bar; a connection's chat sits under the shell's.
  if (swift) return <SwiftChatSkeleton topBar={isChatWorkspace(pathname) && !new URLSearchParams(search).get("person")} />;
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 justify-center overflow-hidden">
      <div className="hide-scrollbar flex h-full min-h-0 w-full min-w-0 max-w-[800px] flex-col overflow-y-auto">
        <div className="w-full max-w-full flex-1">
          <div className="py-12 space-y-6">
            {/* Loading Header */}
            <div className="animate-pulse">
              <div className="h-8 bg-fill-neutral-weaker rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-fill-neutral-weaker rounded w-1/2"></div>
            </div>
          </div>
          <div className="px-5 space-y-6">
            {/* Loading Bubbles */}
            <div className="animate-pulse">
              <div className="h-16 bg-fill-neutral-weaker rounded-lg mb-4"></div>
              <div className="h-16 bg-fill-neutral-weaker rounded-lg mb-4 ml-[30%]"></div>
              <div className="h-16 bg-fill-neutral-weaker rounded-lg mb-4"></div>
              <div className="h-16 bg-fill-neutral-weaker rounded-lg mb-4 ml-[30%]"></div>
            </div>
          </div>
        </div>
        <div className="sticky bottom-0 bg-background px-0 pb-4 sm:px-3 md:px-5">
          <div className="w-full">
            <div className="animate-pulse">
              <div className="h-52 bg-fill-neutral-weaker rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
