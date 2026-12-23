import type { CSSProperties } from "react";
import { ChevronRight, Image } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { chatSettingsCard } from "./chat-settings-card";
import type { ConversationFilesRequest } from "@/pages/dashboard/chat/conversation/conversation-assets";

function enrichmentStrength(score: number) {
  if (score >= 70) return "Strong";
  if (score >= 35) return "Medium";
  return "Weak";
}

/** The mobile home page's Enrichment score card, on a neutral fill, showing a word rather than a number. */
export function EnrichmentSummary({
  score,
  onOpenFiles,
  fileCount,
  swift = false,
}: {
  /** Left out until it's known, rather than showing a number that may be wrong. */
  score?: number;
  onOpenFiles?: (request: ConversationFilesRequest) => void;
  /** Left out until it's known, rather than showing a number that may be low. */
  fileCount?: number;
  /** Swift's look: a warm paper card and a frosted row, as in its design. */
  swift?: boolean;
}) {
  const navigate = useNavigate();
  const strength = score === undefined ? "–" : enrichmentStrength(score);
  const openInsight = () => navigate("/insights", { state: { section: "enrichment" } });

  if (swift) {
    // Fragment, so the chat settings column can stagger each card in on its own.
    return (
      <>
        <section data-stagger style={{ "--i": 0 } as CSSProperties} className="swift-insight flex flex-col gap-1 rounded-[20px] p-4">
          <p aria-hidden className="font-rounded text-[13px] font-medium leading-[18px] text-[rgba(10,10,10,0.55)]">Enrichment score</p>
          <div className="flex items-center justify-between gap-3">
            <h2 aria-label={`Enrichment score: ${strength}`} className="min-w-0 flex-1 font-garamond text-[28px] font-medium leading-8 text-[#0a0a0a]">{strength}</h2>
            <button
              type="button"
              onClick={openInsight}
              className="h-9 shrink-0 cursor-pointer rounded-full bg-[rgba(10,10,10,0.08)] px-3.5 font-rounded text-[15px] font-medium text-[#0a0a0a] transition-[background-color,transform] hover:bg-[rgba(10,10,10,0.12)] active:scale-[0.97]"
            >
              View insight
            </button>
          </div>
          <p className="mt-1 font-rounded text-[13px] leading-[18px] text-[rgba(10,10,10,0.6)]">
            Your enrichment score reflects your memory health across 10 key life areas.
          </p>
        </section>
        <button
          type="button"
          data-stagger
          style={{ "--i": 1 } as CSSProperties}
          onClick={() => onOpenFiles?.({ tab: "media" })}
          className="swift-card flex w-full cursor-pointer items-center gap-3 !px-4 !py-[15px] text-left font-rounded text-[var(--swift-text)] transition-transform active:scale-[0.99]"
        >
          <Image className="size-[18px] shrink-0 text-[var(--swift-text-secondary)]" strokeWidth={1.75} aria-hidden />
          <span className="min-w-0 flex-1 text-[17px] leading-[22px]">Shared media and links</span>
          {fileCount === undefined ? null : <span className="text-[17px] text-[var(--swift-text-secondary)] tabular-nums">{fileCount}</span>}
          <ChevronRight className="size-4 shrink-0 text-[var(--swift-text-muted)]" aria-hidden />
        </button>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <section className={`flex flex-col gap-3 ${chatSettingsCard}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 aria-label={`Enrichment score: ${strength}`} className="min-w-0 flex-1 text-base font-semibold text-text-neutral-strong">{strength}</h2>
          <button
            type="button"
            onClick={openInsight}
            className="h-8 shrink-0 cursor-pointer rounded-full bg-fill-neutral-strong px-3 text-sm font-medium text-text-inverse-strong transition-opacity hover:opacity-90 dark:bg-white dark:text-[rgba(23,11,0,0.9)]"
          >
            View Insight
          </button>
        </div>
        <p className="text-sm leading-5 text-text-neutral-weaker">
          Your Enrichment score reflects your memory health across 10 key life areas.
        </p>
      </section>

      <button
        type="button"
        onClick={() => onOpenFiles?.({ tab: "media" })}
        className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] bg-fill-neutral-weaker p-3 justify-start text-left font-geist text-sm font-medium text-text-neutral-strong transition-[transform,background-color] duration-150 hover:bg-fill-neutral-weak active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        <Image className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <span className="min-w-0 flex-1 text-left">Shared media &amp; links{fileCount === undefined ? "" : ` (${fileCount})`}</span>
        <ChevronRight className="ml-auto size-5 shrink-0 text-icon-neutral-weak" aria-hidden />
      </button>
    </div>
  );
}
