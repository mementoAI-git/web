import { createLucideIcon } from "lucide-react";
import { useId, type ComponentType, type ReactNode, type SVGProps } from "react";

export type NavIcon = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * Solid versions of the sidebar's Lucide icons, for the page you are on. Inner details are
 * cut out rather than painted, so whatever is behind shows through in every theme.
 */
function filled(name: string, shape: ReactNode, cutout?: ReactNode): NavIcon {
  function FilledIcon({ strokeWidth = 1.75, ...props }: SVGProps<SVGSVGElement>) {
    const maskId = useId();
    return (
      <svg
        viewBox="0 0 24 24"
        width={24}
        height={24}
        fill="none"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        data-filled=""
        {...props}
      >
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <g fill="white" stroke="white">{shape}</g>
          <g stroke="black" data-nav-detail="">{cutout}</g>
        </mask>
        <rect width="24" height="24" fill="currentColor" mask={`url(#${maskId})`} />
      </svg>
    );
  }
  FilledIcon.displayName = name;
  return FilledIcon;
}

export const HouseFilled = filled(
  "HouseFilled",
  <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  <path d="M9 22v-8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8z" fill="black" stroke="none" />,
);

/** Chat: a round speech bubble with two lines of text, so it reads as a conversation. Feedback has the square one. */
export const MessageCircleText = createLucideIcon("message-circle-text", [
  ["path", { d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", key: "bubble" }],
  ["path", { d: "M8 10h8", key: "line-1" }],
  ["path", { d: "M8 14h5", key: "line-2" }],
]);

export const MessageCircleTextFilled = filled(
  "MessageCircleTextFilled",
  <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />,
  <path d="M8 10h8M8 14h5" />,
);

export const ScrollTextFilled = filled(
  "ScrollTextFilled",
  <>
    <path d="M4 3h13a2 2 0 0 1 2 2v12h-8a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V8H3a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2z" />
    <path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 0 1-2 2z" />
  </>,
  <path d="M15 8h-5M15 12h-5" />,
);

export const CompassFilled = filled(
  "CompassFilled",
  <circle cx="12" cy="12" r="10" />,
  <path
    d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"
    fill="black"
    stroke="none"
  />,
);

export const LightbulbFilled = filled(
  "LightbulbFilled",
  <>
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5z" />
    <path d="M9 18h6M10 22h4" />
  </>,
);

export const SettingsFilled = filled(
  "SettingsFilled",
  <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />,
  <circle cx="12" cy="12" r="3" fill="black" stroke="none" />,
);

export const MessageSquareTextFilled = filled(
  "MessageSquareTextFilled",
  <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />,
  <path d="M7 11h10M7 15h6M7 7h8" />,
);

export const CircleArrowUpFilled = filled(
  "CircleArrowUpFilled",
  <circle cx="12" cy="12" r="10" />,
  <path d="m16 12-4-4-4 4M12 16V8" />,
);
