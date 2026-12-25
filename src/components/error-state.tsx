import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const ACTION_CLASS = "h-11 w-full rounded-full px-6 font-rounded text-[15px] font-semibold sm:w-auto";

/**
 * The full-page layout shared by the 404 and error screens: an illustration, a short title and
 * line, and two ways out, straight on the page's background (sky or plain), with no card.
 */
export function ErrorState({
  art,
  eyebrow,
  title,
  description,
  detail,
  primaryLabel,
  onBack,
  onPrimary,
}: {
  art: ReactNode;
  /** A small line above the title, such as the error code. */
  eyebrow?: string;
  title: ReactNode;
  description: string;
  /** The error's own message, shown small under the description while developing. */
  detail?: string;
  primaryLabel: string;
  onBack: () => void;
  onPrimary: () => void;
}) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-background px-6 py-12 text-center">
      <div data-testid="error-state" className="flex w-full max-w-[420px] flex-col items-center">
        <div aria-hidden className="w-[220px] text-text-neutral-strong sm:w-[260px] [&_svg]:h-auto [&_svg]:w-full">
          {art}
        </div>
        {eyebrow ? (
          <p className="mt-6 font-rounded text-[13px] font-semibold text-text-brand-strong">{eyebrow}</p>
        ) : null}
        <h1 className={`${eyebrow ? "mt-1.5" : "mt-6"} text-balance font-garamond text-[32px] font-normal leading-[1.15] text-text-neutral-strong sm:text-[36px]`}>
          {title}
        </h1>
        <p className="mt-3 text-balance font-rounded text-base leading-6 text-text-neutral-weak">{description}</p>
        {detail ? (
          <p className="mt-4 max-w-full break-words rounded-xl bg-fill-neutral-weak px-3 py-2 font-mono text-[12px] leading-5 text-text-neutral-weak">
            {detail}
          </p>
        ) : null}
        <div className="mt-8 flex w-full flex-col-reverse items-center justify-center gap-3 sm:flex-row">
          <Button
            type="button"
            variant="secondary"
            className={`${ACTION_CLASS} bg-fill-neutral-weak text-text-neutral-strong hover:bg-fill-neutral-weaker`}
            onClick={onBack}
          >
            <ArrowLeft aria-hidden className="size-4" />
            Go back
          </Button>
          <Button type="button" className={ACTION_CLASS} onClick={onPrimary}>
            {primaryLabel}
          </Button>
        </div>
      </div>
    </main>
  );
}
