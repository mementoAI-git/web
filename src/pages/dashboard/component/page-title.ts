import { useEffect, useState, type RefObject } from "react";

/**
 * Marks a page's own heading. The top bar hides its title while this heading
 * is on screen, so a page is only ever named once, and shows it again once the
 * heading scrolls away. "detail" headings sit under a section (an insight, a
 * settings section) and come back as a trail: "Insights › Passions".
 */
export const PAGE_TITLE_ATTR = "data-page-title";
export type PageTitleKind = "page" | "detail";

export interface PageTitleState {
  /** The kind of heading on the page, or null when the page has none. */
  kind: PageTitleKind | null;
  /** The heading has scrolled up under the top bar. */
  past: boolean;
  text: string;
}

const NONE: PageTitleState = { kind: null, past: false, text: "" };

export function pageTitleProps(kind: PageTitleKind = "page") {
  return { [PAGE_TITLE_ATTR]: kind };
}

/** Follows the page heading below `headerRef`; restarts on each route. */
export function usePageTitle(
  routeKey: string,
  headerRef: RefObject<HTMLElement | null>,
): PageTitleState {
  const [state, setState] = useState<PageTitleState>(NONE);

  useEffect(() => {
    if (typeof document === "undefined") return;
    let heading: HTMLElement | null = null;
    let observer: IntersectionObserver | null = null;
    let frame = 0;

    const find = () => {
      frame = 0;
      const next = document.querySelector<HTMLElement>(`[${PAGE_TITLE_ATTR}]`);
      const text = next?.textContent?.replace(/\s+/g, " ").trim() ?? "";
      if (next === heading) {
        // Headings that load their words later (an insight's name) keep the trail current.
        setState((s) => (s.text === text ? s : { ...s, text }));
        return;
      }
      observer?.disconnect();
      observer = null;
      heading = next;
      if (!next) {
        setState(NONE);
        return;
      }
      const kind: PageTitleKind =
        next.getAttribute(PAGE_TITLE_ATTR) === "detail" ? "detail" : "page";
      setState({ kind, past: false, text });
      if (typeof IntersectionObserver === "undefined") return;
      const barBottom = Math.max(
        0,
        Math.round(headerRef.current?.getBoundingClientRect().bottom ?? 0),
      );
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry) return;
          // Hidden below the fold doesn't count; only scrolled up and away.
          const past =
            !entry.isIntersecting &&
            entry.boundingClientRect.bottom <= barBottom + 1;
          setState((s) => (s.past === past ? s : { ...s, past }));
        },
        { rootMargin: `-${barBottom}px 0px 0px 0px` },
      );
      observer.observe(next);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(find);
    };
    find();
    // Pages render their heading after data loads, and swap it for detail views.
    const mutations = new MutationObserver(schedule);
    mutations.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => {
      mutations.disconnect();
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [routeKey, headerRef]);

  return state;
}
