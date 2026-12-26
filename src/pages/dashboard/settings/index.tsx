import { Navigate, useParams } from "react-router-dom";
import General from "@/components/modal/settings/general";
import Security from "@/components/modal/settings/security";
import PeopleAndGroups from "@/components/modal/settings/beneficiary&group";
import Privacy from "@/components/modal/settings/privacy";
import Billing from "@/components/modal/settings/billing";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useFeatureFlags } from "@/contexts/feature-flags";
import { SettingsHub } from "./settings-hub";
import { SettingsSubpage } from "./settings-subpage";
import { SettingsPreferences } from "./settings-preferences";
import { SettingsCommunity } from "./settings-community";
import "@/components/modal/memory-insights/insights.css";
import "./settings-overlay.css";
import "@/components/motion/page-motion.css";

const VALID_TABS = ["general", "security", "beneficiary", "privacy", "billing", "preferences", "community"];

export default function SettingsPage() {
  const { tab } = useParams<{ tab: string }>();
  const { canUse } = useFeatureFlags();
  const canUseBillingTab = canUse("settings.billing_tab", true);

  if (tab && !VALID_TABS.includes(tab)) {
    return <Navigate to="/settings" replace />;
  }
  if (tab === "billing" && !canUseBillingTab) {
    return <Navigate to="/settings" replace />;
  }

  return (
    <TooltipProvider>
      <div className="settings-page">
        <div className="insights-scroll">
          <main className="page-motion insights-main">
            {!tab ? <SettingsHub /> : null}
            {tab === "general" ? <General /> : null}
            {tab === "security" ? <Security /> : null}
            {tab === "beneficiary" ? <PeopleAndGroups /> : null}
            {tab === "privacy" ? (
              <SettingsSubpage title={<>Privacy & <em>account</em></>}>
                <Privacy />
              </SettingsSubpage>
            ) : null}
            {tab === "preferences" ? (
              <SettingsSubpage title="Preferences">
                <SettingsPreferences />
              </SettingsSubpage>
            ) : null}
            {tab === "community" ? (
              <SettingsSubpage title="Community">
                <SettingsCommunity />
              </SettingsSubpage>
            ) : null}
            {tab === "billing" ? (
              <SettingsSubpage title="Billing">
                <Billing />
              </SettingsSubpage>
            ) : null}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
