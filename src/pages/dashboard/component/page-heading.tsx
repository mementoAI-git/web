import type { ReactNode } from "react";
import { TypographyH2 } from "@/components/ui/typography";
import { cn } from "@/utility";
import { pageTitleProps, type PageTitleKind } from "./page-title";

/**
 * The section heading style from Overview, for the top of a page. Wrap one word in `em`.
 * It names the page, so the top bar shows its title only once this scrolls away;
 * a "detail" heading comes back there as a trail under its section.
 */
export function PageHeading({
  children,
  className,
  kind = "page",
}: {
  children: ReactNode;
  className?: string;
  kind?: PageTitleKind;
}) {
  return (
    <TypographyH2
      {...pageTitleProps(kind)}
      className={cn(
        "min-w-0 font-garamond text-[28px] font-normal leading-tight text-text-neutral-strong sm:text-[32px] lg:text-[32px] [&_em]:text-text-neutral-weaker",
        className,
      )}
    >
      {children}
    </TypographyH2>
  );
}
