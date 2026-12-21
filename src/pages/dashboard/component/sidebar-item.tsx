import type { ComponentType, SVGProps } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/utility";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";

interface SideBarItemProps {
  Icon?: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  /** `solid` is the one filled action, such as Write a story. */
  tone?: "neutral" | "brand" | "solid";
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
          "[&_svg]:size-5 h-11 gap-3 px-3 py-2.5 font-inter text-sm font-normal",
          "navigation-button",
          active && "font-semibold",
          tone === "brand" && "text-text-brand-strong",
          tone === "solid" &&
            "bg-fill-brand-strong font-semibold text-text-inverse-strong hover:bg-fill-brand-strong hover:text-text-inverse-strong active:bg-fill-brand-strong active:text-text-inverse-strong",
        )}
      >
        <span className="flex size-6 shrink-0 items-center justify-center">
          {Icon ? (
            <Icon
              className={cn(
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
          className={cn("truncate", active || tone === "solid" ? "font-semibold" : "font-normal")}
        >
          {title}
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
