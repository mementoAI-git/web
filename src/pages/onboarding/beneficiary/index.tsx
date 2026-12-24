"use client";

import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import useSWR from "swr";
import endpoint from "@/api/endpoint";
import { isEmpty } from "@/utility";
import AddBeneficiaries from "../components/add-beneficiaries";
import BeneficiaryItem from "../components/beneficiary-item";
import { useSkipOnboarding } from "../use-skip-onboarding";
import { useTrackOnboardingStep } from "../onboarding-analytics";
import { useStore } from "@/hooks/use-store";
import { isOnboardingComplete } from "@/features/onboarding-groot/onboarding-status";

export default function BeneficiaryPage() {
  const { data } = useSWR(endpoint.beneficiaries);
  const navigate = useNavigate();
  const { skip, busy } = useSkipOnboarding();
  const { user } = useStore();
  useTrackOnboardingStep("people");
  const invites = data?.data?.docs ?? [];
  // The summary saves the answers, then opens this last step. Here Continue
  // and Skip for now only leave the step; neither marks onboarding skipped.
  const finished = isOnboardingComplete(user);
  const skipStep = () => (finished ? navigate("/overview") : void skip());
  // Opened directly before finishing: the summary saves the answers first.
  const continueOn = () =>
    navigate(finished ? "/overview" : "/onboarding/summary");

  return (
    <div className="flex flex-1 flex-col gap-8 p-4 sm:p-6 lg:gap-10 lg:p-10">
      <div className="flex flex-col gap-4">
        <h3 className="font-garamond text-[28px] font-medium leading-[34px] text-text-neutral-strong sm:text-[32px] sm:leading-[38px]">
          Great. Now let’s invite your people
        </h3>
        <span className="font-garamond text-xl font-normal leading-[28px] text-text-neutral-weak sm:text-2xl">
          Invite someone you’d like to share memories with.
        </span>
      </div>

      <AddBeneficiaries />

      {!isEmpty(invites) && (
        <div className="space-y-3 rounded-2xl border border-stroke-neutral-weak bg-bg-neutral p-4">
          <span className="font-inter text-sm font-semibold uppercase tracking-[2px] text-text-neutral-weak">
            invites
          </span>
          <div className="mt-4 space-y-3">
            {invites.map((item: { email: string }, index: number) => (
              <BeneficiaryItem email={item.email} key={`${item.email}-${index}`} />
            ))}
          </div>
        </div>
      )}

      <div className="w-full border-t border-stroke-neutral-weaker" />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={() => navigate("/onboarding/summary")}
          className="w-full cursor-pointer rounded-full bg-bg-neutral-weak px-8 py-[18px] text-sm font-semibold leading-[20px] text-text-neutral-strong transition-[transform,background-color] duration-150 ease-out hover:bg-bg-neutral-strong active:scale-[0.98] sm:w-auto"
        >
          Prev
        </button>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={skipStep}
            className="h-12 cursor-pointer rounded-full bg-fill-neutral-weak px-8 py-[18px] text-center text-sm font-semibold leading-[20px] text-text-neutral-strong transition-[transform,opacity] duration-150 ease-out hover:opacity-90 active:scale-[0.98]"
          >
            Skip for now
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={continueOn}
            className="h-12 rounded-full !bg-fill-brand-strong px-8 py-[18px] text-sm font-semibold leading-[20px] text-text-inverse-strong transition-[transform,opacity] duration-150 ease-out hover:!opacity-90 active:scale-[0.98]"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
