import type { CSSProperties } from "react";
import { useStore } from "@/hooks/use-store";
import { SettingsSubpage } from "@/pages/dashboard/settings/settings-subpage";
import { GeneralProfileForm } from "./general-profile-form";
import { SettingsSocialProfiles } from "./settings-social-profiles";
import { SettingsAbout } from "./settings-about";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";
import { SwiftProfile } from "@/components/swift/settings/swift-profile";

export default function General() {
  const swift = useIsSwiftLayout();
  const { user } = useStore();
  // Swift reads like iOS's account page: grouped rows that edit one value at a time.
  if (swift) {
    return (
      <SettingsSubpage title="Profile">
        <SwiftProfile key={user?._id} />
      </SettingsSubpage>
    );
  }

  return (
    <SettingsSubpage title="Profile">
      <div className="page-stagger flex flex-col gap-10">
        <SettingsAbout key={user?._id} />
        <div className="page-stagger flex flex-col gap-4" style={{ "--page-stagger-start": 2 } as CSSProperties}>
          <GeneralProfileForm key={user?._id} />
          <SettingsSocialProfiles key={user?._id} />
        </div>
      </div>
    </SettingsSubpage>
  );
}
