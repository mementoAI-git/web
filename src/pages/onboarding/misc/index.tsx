import { ABOUT_LIMIT } from "../limits";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import { fetchOnboardingDetails } from "@/api/onboarding";
import { migrateLegacyPriorityList } from "@/features/enrichment/enrichment-categories";
import { useStore } from "@/hooks/use-store";
import { AboutInput } from "../components/about-input";
import { cn } from "@/lib/utils";
import { onboardingAssets as assets } from "../assets";
import {
  appendInspiration,
  inspirationOptions,
  lifeAreaOptions,
  reasonOptions,
  savedReasonValues,
} from "../flow-options";
import { useOnboardingDraft } from "../use-onboarding-draft";
import { questionStep, useTrackOnboardingStep } from "../onboarding-analytics";
import {
  OnboardingActions,
  OnboardingButton,
  OnboardingCard,
  OnboardingQuestionFrame,
  OnboardingTitle,
} from "../components/onboarding-card";
import { LifeAreaChip } from "../components/life-area-chip";

export default function MiscPage() {
  const { user } = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isRevisit = searchParams.get("mode") === "revisit";
  const savedAbout = user?.context?.self_description ?? "";
  const nickname = user?.nickname || user?.first_name || "there";
  const [draft, setDraft] = useOnboardingDraft(user?._id ?? "anonymous");
  useTrackOnboardingStep(isRevisit ? null : questionStep(draft.step));
  // Returning after a skip with nothing in this tab: fill in the answers
  // the API kept when they skipped. Decided once, so typing doesn't flip it.
  const [resumeSkipped] = useState(
    () =>
      user?.onboarding_status === "skipped" &&
      !draft.reasons.length &&
      !draft.about.trim() &&
      !draft.areas.length,
  );
  const loadSaved = isRevisit || resumeSkipped;
  const [loadingSaved, setLoadingSaved] = useState(loadSaved);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [dictating, setDictating] = useState(false);
  const loadedFor = useRef<string | null>(null);
  // Add the idea's sentence starter, then put the caret after it to keep typing.
  const addInspiration = (prompt: string) => {
    setDraft((value) => ({ ...value, about: appendInspiration(value.about, prompt) }));
    requestAnimationFrame(() => {
      const field = document.getElementById("onboarding-about");
      if (!(field instanceof HTMLTextAreaElement)) return;
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
      field.scrollTop = field.scrollHeight;
    });
  };
  useEffect(() => {
    if (!loadSaved || !user?._id || loadedFor.current === user._id) return;
    setLoadingSaved(true);
    setLoadFailed(false);
    let cancelled = false;
    fetchOnboardingDetails().then((details) => {
      if (cancelled) return;
      if (!details) {
        setLoadFailed(true);
        setLoadingSaved(false);
        toast.error("Couldn’t load your saved answers. Please retry.");
        return;
      }
      loadedFor.current = user._id;
      if (details) {
        const knownReasons = savedReasonValues(details.persona.join_reasons);
        const fallbackReason = savedReasonValues([details.persona.motivation])[0];
        setDraft((value) => ({
          ...value,
          step: 1,
          reasons: knownReasons.length
            ? knownReasons
            : fallbackReason
              ? [fallbackReason]
              : value.reasons,
          about: details.persona.self_description || savedAbout || value.about,
          areas: migrateLegacyPriorityList(
            details.persona.current_priority,
          ).slice(0, 3),
        }));
      }
      setLoadingSaved(false);
    });
    return () => {
      cancelled = true;
    };
  }, [loadSaved, user?._id, savedAbout, setDraft, attempt]);
  const headingRef = useRef<HTMLDivElement>(null);
  const previousStep = useRef(draft.step);
  useEffect(() => {
    if (draft.step !== previousStep.current) {
      headingRef.current?.focus();
      previousStep.current = draft.step;
    }
  }, [draft.step]);
  const canContinue =
    !loadingSaved && !loadFailed && !dictating &&
    (draft.step === 1
      ? draft.reasons.length > 0
      : draft.step === 2
        ? draft.about.trim().length > 0 && draft.about.length <= ABOUT_LIMIT
        : draft.areas.length >= 2);
  const goBack = () => {
    if (draft.step === 1) navigate("/onboarding/nickname");
    else setDraft((value) => ({ ...value, step: value.step === 3 ? 2 : 1 }));
  };
  const goNext = () => {
    if (!canContinue) return;
    if (draft.step === 3) navigate("/onboarding/summary");
    else setDraft((value) => ({ ...value, step: value.step === 1 ? 2 : 3 }));
  };

  return (
    <OnboardingQuestionFrame step={draft.step}>
      <OnboardingCard>
        <div
          ref={headingRef}
          tabIndex={-1}
          className="flex flex-col gap-3 outline-none"
        >
          <div aria-hidden className="relative size-10">
            {draft.step === 1 && (
              <img
                src={assets["19031-32042/imgGroup"]}
                alt=""
                className="absolute left-[6.25%] top-[6.25%]"
              />
            )}
            {draft.step === 2 && (
              <img
                src={assets["19031-32152/imgGroup"]}
                alt=""
                className="absolute left-[16.67%] top-[8.33%]"
              />
            )}
            {draft.step === 3 && (
              <img
                src={assets["19031-32212/imgGroup"]}
                alt=""
                className="absolute left-[6.25%] top-[18.75%]"
              />
            )}
          </div>
          {draft.step === 1 && (
            <OnboardingTitle className="sm:max-w-[440px]">
              Okay <em className="text-text-brand-strong">{nickname}</em>, let’s
              get started
            </OnboardingTitle>
          )}
          {draft.step === 2 && (
            <OnboardingTitle className="sm:max-w-[416px]">
              Tell us a little bit about yourself,{"\u00a0\u00a0"}
              <em className="text-text-brand-strong">{nickname}</em>
            </OnboardingTitle>
          )}
          {draft.step === 3 && (
            <OnboardingTitle className="sm:max-w-[467px]">
              Which parts of your life would you like <em>explore</em> first?
            </OnboardingTitle>
          )}
        </div>
        <p className="font-geist text-xl leading-7 text-text-neutral-strong">
          {draft.step === 1
            ? "First off, what brings you to Memento?"
            : draft.step === 2
              ? "Share anything you think would help Memento learn about you. Just something to give us a starting point."
              : "Pick 2 to 3 areas. We’ll prioritize prompts and suggestions around these to help you start."}
        </p>
        <fieldset disabled={loadingSaved || loadFailed} className="flex min-w-0 flex-col gap-6">
        {draft.step === 1 && (
          <div
            role="group"
            aria-label="What brings you to Memento?"
            className="flex flex-col gap-2.5"
          >
            {reasonOptions.map((option) => {
              const selected = draft.reasons.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setDraft((value) => ({
                      ...value,
                      reasons: selected
                        ? value.reasons.filter(
                            (reason) => reason !== option.value,
                          )
                        : [...value.reasons, option.value],
                    }))
                  }
                  className={cn(
                    "flex min-h-[52px] w-full cursor-pointer items-center gap-3 rounded-lg border bg-bg-neutral px-[15px] py-[13px] text-left font-geist text-base leading-6 text-text-neutral-strong transition-colors hover:bg-fill-neutral-weaker focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-brand-strong",
                    selected
                      ? "border-stroke-neutral-strong"
                      : "border-stroke-neutral-weak",
                  )}
                >
                  <span
                    aria-hidden
                    className="relative flex size-6 shrink-0 items-center justify-center"
                  >
                    <img src={option.icon} alt="" />
                  </span>
                  <span className="flex-1">{option.label}</span>
                  {selected && (
                    <img
                      src={assets["19031-32042/imgLetsIconsCheckFill"]}
                      alt=""
                      className="shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
        {draft.step === 2 && (
          <>
            <AboutInput value={draft.about} onChange={(about) => setDraft((value) => ({ ...value, about }))} onBusyChange={setDictating} />
            <div className="flex flex-col gap-1.5">
              <p className="font-azeret text-sm leading-5 text-text-neutral-weak">
                Need inspiration?
              </p>
              <div className="flex flex-wrap gap-2">
                {inspirationOptions.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    disabled={dictating || draft.about.length >= ABOUT_LIMIT}
                    aria-label={`${option.label}: add “${option.prompt.trim()}…” to your introduction`}
                    onClick={() => addInspiration(option.prompt)}
                    className="cursor-pointer rounded-full border border-stroke-neutral-weak bg-bg-neutral px-[15px] py-2.5 text-xs leading-4 text-text-neutral-strong transition-[transform,background-color,border-color] duration-150 ease-out hover:border-stroke-neutral-strong hover:bg-fill-neutral-weaker focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-brand-strong active:scale-[0.97] disabled:cursor-not-allowed disabled:text-text-neutral-disabled disabled:hover:border-stroke-neutral-weak disabled:hover:bg-bg-neutral motion-reduce:transition-none"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {draft.step === 3 && (
          <div className="flex flex-col gap-1.5">
            <p
              id="life-areas-label"
              className="font-azeret text-sm leading-5 text-text-neutral-weak"
            >
              Life areas
            </p>
            <div
              role="group"
              aria-labelledby="life-areas-label"
              className="flex flex-wrap gap-2"
            >
              {lifeAreaOptions.map((option) => (
                <LifeAreaChip
                  key={option.value}
                  option={option}
                  selected={draft.areas.includes(option.value)}
                  disabled={
                    draft.areas.length === 3 &&
                    !draft.areas.includes(option.value)
                  }
                  onClick={() =>
                    setDraft((value) => ({
                      ...value,
                      areas: value.areas.includes(option.value)
                        ? value.areas.filter((area) => area !== option.value)
                        : value.areas.length < 3
                          ? [...value.areas, option.value]
                          : value.areas,
                    }))
                  }
                />
              ))}
            </div>
          </div>
        )}
        </fieldset>
        {loadingSaved && <p role="status">Loading your saved answers…</p>}
        {loadFailed && <OnboardingButton variant="outline" onClick={() => setAttempt(value => value + 1)}>Retry</OnboardingButton>}
        <OnboardingActions>
          <OnboardingButton variant="outline" onClick={goBack}>
            Back
          </OnboardingButton>
          <OnboardingButton onClick={goNext} disabled={!canContinue}>
            Continue
          </OnboardingButton>
        </OnboardingActions>
      </OnboardingCard>
    </OnboardingQuestionFrame>
  );
}
