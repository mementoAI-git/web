import { useStore } from "@/hooks/use-store";
import { SettingsSubpage } from "@/pages/dashboard/settings/settings-subpage";
import { SwiftProfile } from "@/components/swift/settings/swift-profile";

/** Profile reads like iOS's account page in both layouts: grouped rows that edit one value at a time. */
export default function General() {
  const { user } = useStore();
  return (
    <SettingsSubpage title="Profile">
      <SwiftProfile key={user?._id} />
    </SettingsSubpage>
  );
}
