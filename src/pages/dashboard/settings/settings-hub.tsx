import { useState, type CSSProperties } from "react";
import { pageTitleProps } from "@/pages/dashboard/component/page-title";
import { ChevronRight, LifeBuoy, LockKeyhole, LogOut, MessageSquareText, UserPlus, ShieldCheck, SlidersHorizontal, UserRound, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { useFeatureFlags } from "@/contexts/feature-flags";
import { PlanSummaryCard } from "@/features/insights/plan-summary-card";
import { OnboardingReminderCard } from "@/features/onboarding-groot/components/OnboardingReminderCard";
import { LogoutConfirmDialog } from "@/components/logout-confirm-dialog";
import { useModal } from "@/hooks/use-modal";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";
import { SettingsProfileHeader } from "./settings-profile-header";
import { usePhrase } from "@/i18n/phrases";
import { webVersionDetails } from "./settings-version";

// Billing is reached from the plan card above these.
const sections = [
  { to: "/settings/general", label: "Profile", Icon: UserRound },
  { to: "/settings/security", label: "Security", Icon: LockKeyhole },
  { to: "/settings/beneficiary", label: "People & Groups", Icon: UsersRound },
  { to: "/settings/privacy", label: "Privacy & Account", Icon: ShieldCheck },
  { to: "/settings/preferences", label: "Preferences", Icon: SlidersHorizontal },
  { to: "/settings/help", label: "Help & Community", Icon: LifeBuoy },
];

const rowClass = "settings-tray-row font-inter text-[15px] font-medium text-text-neutral-strong";
const chevron = <ChevronRight className="size-5 shrink-0 text-icon-neutral-weak" strokeWidth={1.75} aria-hidden />;

export function SettingsHub() {
  const { canUse } = useFeatureFlags();
  const { open } = useModal();
  const swift = useIsSwiftLayout();
  const phrase = usePhrase();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const version = webVersionDetails();
  const copyVersion = async () => {
    try {
      await navigator.clipboard.writeText(version.details);
      toast.success("Version details copied");
    } catch {
      toast.error("Couldn’t copy the version details.");
    }
  };
  const canUseBilling = canUse("settings.billing_tab", true);

  return (
    <div className="flex flex-col gap-10">
      {/* The page names itself; the top bar shows Settings once this scrolls away. Swift names it in the bar instead. */}
      {swift ? null : (
        <h1
          {...pageTitleProps()}
          className="page-rise page-rise--heading min-w-0 font-garamond text-[28px] font-normal leading-tight text-text-neutral-strong sm:text-[32px]"
        >
          Settings
        </h1>
      )}
      <div className="page-stagger flex flex-col gap-6" style={{ "--page-stagger-start": 1 } as CSSProperties}>
        <SettingsProfileHeader />
        <PlanSummaryCard canUseBilling={canUseBilling} />
        <OnboardingReminderCard />
      </div>
      <div className="flex flex-col gap-6">
        <nav
          aria-label="Settings sections"
          className="page-rise page-stagger settings-tray"
          style={{ "--page-rise-index": 3, "--page-stagger-start": 4 } as CSSProperties}
        >
          {sections.map(({ to, label, Icon }) => (
            <Link key={to} to={to} className={rowClass}>
              <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              <span className="min-w-0 flex-1 truncate">{phrase(label)}</span>
              {chevron}
            </Link>
          ))}
        </nav>
        <div className="page-rise settings-tray" style={{ "--page-rise-index": 9 } as CSSProperties}>
          <button type="button" className={rowClass} onClick={() => open?.("invite-friends")}>
            <UserPlus className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="min-w-0 flex-1 truncate">Invite friends</span>
            {chevron}
          </button>
          <button
            type="button"
            className={rowClass}
            onClick={() => open?.("create-feedback")}
          >
            <MessageSquareText className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="min-w-0 flex-1 truncate">Send Feedback</span>
            {chevron}
          </button>
          <button
            type="button"
            className={rowClass}
            onClick={() => setConfirmingLogout(true)}
          >
            <LogOut className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="min-w-0 flex-1 truncate">Logout</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => void copyVersion()}
          className="mx-auto mt-3 min-h-11 rounded-md px-2 py-1 font-inter text-xs text-text-neutral-weak transition-colors hover:text-text-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
          aria-label={`${version.label}. Copy version details`}
        >
          {version.label}
        </button>
        <LogoutConfirmDialog open={confirmingLogout} onOpenChange={setConfirmingLogout} />
      </div>
    </div>
  );
}
