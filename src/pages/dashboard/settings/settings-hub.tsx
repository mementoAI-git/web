import { useState, type CSSProperties } from "react";
import { ChevronRight, CreditCard, LockKeyhole, LogOut, MessageSquareText, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { useFeatureFlags } from "@/contexts/feature-flags";
import { PlanSummaryCard } from "@/features/insights/plan-summary-card";
import { OnboardingReminderCard } from "@/features/onboarding-groot/components/OnboardingReminderCard";
import { LogoutConfirmDialog } from "@/components/logout-confirm-dialog";
import { PageHeading } from "@/pages/dashboard/component/page-heading";
import { useModal } from "@/hooks/use-modal";
import { SettingsProfileHeader } from "./settings-profile-header";
import { SettingsQuickActions } from "./settings-quick-actions";
import { webVersionDetails } from "./settings-version";

const sections = [
  { to: "/settings/general", label: "Profile", Icon: UserRound },
  { to: "/settings/security", label: "Security", Icon: LockKeyhole },
  { to: "/settings/beneficiary", label: "People & Groups", Icon: UsersRound },
  { to: "/settings/privacy", label: "Privacy & Account", Icon: ShieldCheck },
  { to: "/settings/billing", label: "Billing", Icon: CreditCard },
];

const rowClass = "settings-card settings-row h-[60px] w-full px-5 text-left text-sm font-medium text-text-neutral-strong";

export function SettingsHub() {
  const navigate = useNavigate();
  const { canUse } = useFeatureFlags();
  const { open } = useModal();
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
      <PageHeading className="page-rise page-rise--heading">
        Settings
      </PageHeading>
      <div className="page-stagger flex flex-col gap-4" style={{ "--page-stagger-start": 1 } as CSSProperties}>
        <SettingsProfileHeader />
        <SettingsQuickActions />
        <PlanSummaryCard onNavigate={(href) => navigate(href)} />
        <OnboardingReminderCard />
      </div>
      <div className="flex flex-col gap-4">
        <nav
          aria-label="Settings sections"
          className="page-rise page-stagger settings-grouped-list"
          style={{ "--page-rise-index": 3, "--page-stagger-start": 4 } as CSSProperties}
        >
          {sections
            .filter((section) => canUseBilling || section.label !== "Billing")
            .map(({ to, label, Icon }) => (
              <Link key={to} to={to} className={rowClass}>
                <span className="flex min-w-0 items-center gap-4">
                  <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
                  <span className="truncate">{label}</span>
                </span>
                <ChevronRight className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              </Link>
            ))}
        </nav>
        <div className="page-rise settings-grouped-list" style={{ "--page-rise-index": 9 } as CSSProperties}>
          <button
            type="button"
            className={rowClass}
            onClick={() => open?.("create-feedback")}
          >
            <span className="flex min-w-0 items-center gap-4">
              <MessageSquareText className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              Send Feedback
            </span>
            <ChevronRight className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
          </button>
          <button
            type="button"
            className={rowClass}
            onClick={() => setConfirmingLogout(true)}
          >
            <span className="flex min-w-0 items-center gap-4">
              <LogOut className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              Logout
            </span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => void copyVersion()}
          className="mx-auto rounded-md px-2 py-1 font-inter text-xs text-text-neutral-weak transition-colors hover:text-text-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
          aria-label={`${version.label}. Copy version details`}
        >
          {version.label}
        </button>
        <LogoutConfirmDialog open={confirmingLogout} onOpenChange={setConfirmingLogout} />
      </div>
    </div>
  );
}
