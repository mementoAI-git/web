import type { ComponentType, SVGProps } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/utility";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";

interface SideBarItemProps {
  Icon?: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  /** `action` is a neutral pill button, such as Write a story, rather than a place to go. */
  tone?: "neutral" | "brand" | "action";
  link?: string;
  active?: boolean;
  onClick?: () => void;
}

export default function SideBarItem({
  link = null,
  active = false,
  onClick,
  Icon,
  title,
  tone = "neutral",
}: SideBarItemProps) {
  const navigate = useNavigate();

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
          "[&_svg]:size-5 h-11 gap-3 px-3 py-2.5 md:h-10 md:py-2 font-inter text-sm font-normal",
          "navigation-button",
          active && "font-semibold",
          tone === "brand" && "text-text-brand-strong",
          tone === "action" &&
            "justify-center rounded-full border border-stroke-neutral-weak bg-fill-neutral-weak font-semibold text-text-neutral-strong hover:bg-fill-neutral-weaker",
        )}
      >
        <span className="flex size-6 shrink-0 items-center justify-center">
          {Icon ? (
            <Icon
              className={cn(
                tone === "action" && "text-icon-neutral-strong",
                tone === "neutral" && (active ? "text-icon-neutral-strong" : "text-icon-neutral-weak"),
                tone === "brand" && "text-icon-brand-strong",
              )}
              strokeWidth={active ? 2 : 1.75}
              aria-hidden
            />
          ) : null}
        </span>
        <span
          data-sidebar-label=""
          className={cn("truncate", active || tone === "action" ? "font-semibold" : "font-normal")}
        >
          {title}
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
