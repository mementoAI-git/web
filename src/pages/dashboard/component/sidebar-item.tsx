import type { NavIcon } from "./filled-icons";
import { useNavigate } from "react-router-dom";
import { cn } from "@/utility";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";

interface SideBarItemProps {
  Icon?: NavIcon;
  /** Solid version of the icon, for the page you are on. */
  ActiveIcon?: NavIcon;
  title: string;
  /** `action` is a neutral pill button, such as Write a story, rather than a place to go. */
  tone?: "neutral" | "action";
  link?: string;
  active?: boolean;
  onClick?: () => void;
}

export default function SideBarItem({
  link = null,
  active = false,
  onClick,
  Icon,
  ActiveIcon,
  title,
  tone = "neutral",
}: SideBarItemProps) {
  const navigate = useNavigate();
  const ShownIcon = active && ActiveIcon ? ActiveIcon : Icon;

  const handleClick = () => {
    if (link) {
      navigate(link);
    }
    onClick?.();
  };

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        type="button"
        aria-label={title}
        title={title}
        isActive={active}
        onClick={handleClick}
        className={cn(
          "[&_svg]:size-5 h-11 gap-3 px-3 py-2.5 font-inter text-sm font-normal md:h-9 md:gap-2.5 md:py-2 md:[&_svg]:size-[18px]",
          "navigation-button",
          tone === "neutral" && "text-text-neutral-weak hover:text-text-neutral-strong",
          // The page you are on has no fill: its icon and label take the brand colour, and nothing else here does.
          active &&
            "font-medium text-[var(--nav-active)] hover:text-[var(--nav-active)] data-[active=true]:bg-transparent data-[active=true]:font-medium data-[active=true]:text-[var(--nav-active)] data-[active=true]:hover:bg-sidebar-accent",
          tone === "action" &&
            "justify-center rounded-full bg-fill-neutral-weak font-medium text-text-neutral-strong hover:bg-fill-neutral-weaker",
        )}
      >
        <span className="flex size-6 shrink-0 items-center justify-center">
          {ShownIcon ? (
            <ShownIcon
              className={cn(
                tone === "action" && "text-icon-neutral-strong",
                tone === "neutral" && (active ? "text-[var(--nav-active)]" : "text-icon-neutral-weak"),
              )}
              strokeWidth={1.75}
              aria-hidden
            />
          ) : null}
        </span>
        <span
          data-sidebar-label=""
          className={cn("truncate", active || tone === "action" ? "font-medium" : "font-normal")}
        >
          {title}
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
