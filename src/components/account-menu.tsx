import type { ReactNode } from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { ArrowUpRight, LogOut, MessageCircleQuestion, UsersRound, ChevronRight, UserPlus } from "lucide-react";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeScreen } from "@/components/theme-screen";
import { DiscordMark, XMark } from "@/components/brand-marks";
import { themeOptions } from "@/components/theme-options";
import { useTheme } from "@/contexts/theme";
import type { ThemePreference } from "@/lib/theme";
import { layoutIcons } from "@/components/layout-icons";
import { layoutOptions, setLayoutMode, useLayoutMode } from "@/hooks/use-layout-mode";
import { cn } from "@/utility";

const rowClass =
  "flex min-h-8 w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 font-inter text-[13.5px] text-text-neutral-strong outline-none data-[highlighted]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)] data-[state=open]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)]";
const iconClass = "size-4 shrink-0 text-text-neutral-weak";
const sectionLabelClass = "px-2.5 pb-1.5 pt-1.5 font-inter text-[12px] font-medium text-text-neutral-weaker";
const tileClass =
  "group/tile flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 outline-none data-[highlighted]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)]";
const tileLabelClass =
  "font-inter text-[11px] leading-4 text-text-neutral-weak group-data-[state=checked]/tile:font-semibold group-data-[state=checked]/tile:text-text-neutral-strong";

/**
 * The account menu, the same in both layouts: who you are at the top (it opens Settings); how the app looks as
 * pictures you pick from (themes as tiny screens, layouts as their shapes); inviting, the
 * community and contact; and Log out last, on its own.
 */
export function AccountMenu({
  avatar,
  name,
  detail,
  plan,
  onProfile,
  onInvite,
  onLogout,
  links,
}: {
  avatar: ReactNode;
  name: string;
  /** Shown under the name, such as the email. */
  detail?: string;
  plan: string | null;
  /** Opens Settings, which the profile card stands for. */
  onProfile: () => void;
  /** Opens the invite link to share with friends. */
  onInvite: () => void;
  onLogout: () => void;
  links: { contact: string; x: string; discord: string };
}) {
  const { theme, setTheme } = useTheme();
  const layout = useLayoutMode();
  // Picking a theme or layout keeps the menu open, so the change can be seen and undone.
  const stayOpen = (event: Event) => event.preventDefault();

  return (
    <>
      <DropdownMenuItem onClick={onProfile} className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 outline-none data-[highlighted]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)]">
        <span aria-hidden className="inline-flex shrink-0">{avatar}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-inter text-[14px] font-semibold text-text-neutral-strong">{name}</span>
            {plan ? (
              <span
                className={cn(
                  "shrink-0 rounded-full px-1.5 py-px font-inter text-[10px] font-semibold uppercase tracking-wide",
                  plan === "Pro" ? "bg-fill-brand-strong text-white" : "bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)] text-text-neutral-weak",
                )}
              >
                {plan}
              </span>
            ) : null}
          </span>
          {detail ? <span className="truncate font-inter text-[12px] text-text-neutral-weak">{detail}</span> : null}
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-text-neutral-weaker" />
      </DropdownMenuItem>

      <DropdownMenuSeparator className="mx-1 my-1 bg-stroke-neutral-weak" />

      <DropdownMenuLabel className={sectionLabelClass}>Appearance</DropdownMenuLabel>
      <DropdownMenuPrimitive.RadioGroup
        value={theme}
        onValueChange={(value) => setTheme(value as ThemePreference)}
        className="flex gap-1 px-1"
      >
        {themeOptions.map(({ value, label }) => {
          return (
            <DropdownMenuPrimitive.RadioItem key={value} value={value} onSelect={stayOpen} className={tileClass}>
              <ThemeScreen theme={value} className="h-9" />
              <span className={tileLabelClass}>{label}</span>
            </DropdownMenuPrimitive.RadioItem>
          );
        })}
      </DropdownMenuPrimitive.RadioGroup>

      <DropdownMenuPrimitive.RadioGroup
        aria-label="Layout"
        value={layout}
        onValueChange={(value) => setLayoutMode(value as typeof layout)}
        className="mx-1 mt-2 flex gap-1 rounded-xl bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)] p-1"
      >
        {layoutOptions.map(({ value, label }) => {
          const Icon = layoutIcons[value];
          return (
            <DropdownMenuPrimitive.RadioItem
              key={value}
              value={value}
              onSelect={stayOpen}
              className="flex h-7 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-inter text-[13px] font-medium text-text-neutral-weak outline-none transition-colors data-[highlighted]:text-text-neutral-strong data-[state=checked]:bg-bg-raised data-[state=checked]:text-text-neutral-strong data-[state=checked]:shadow-sm"
            >
              <Icon aria-hidden className="size-3.5" strokeWidth={1.8} />
              {label}
            </DropdownMenuPrimitive.RadioItem>
          );
        })}
      </DropdownMenuPrimitive.RadioGroup>

      <DropdownMenuSeparator className="mx-1 my-1 bg-stroke-neutral-weak" />

      <DropdownMenuGroup>
        <DropdownMenuItem onClick={onInvite} className={rowClass}>
          <UserPlus className={iconClass} strokeWidth={1.9} aria-hidden />
          <span className="flex-1">Invite friends</span>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className={cn(rowClass, "[&>svg:last-child]:size-3.5 [&>svg:last-child]:text-text-neutral-weaker")}>
            <UsersRound className={iconClass} strokeWidth={1.9} aria-hidden />
            <span className="flex-1">Join the community</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent sideOffset={6} className="navigation-menu z-[130] w-[208px] rounded-2xl border border-border bg-popover p-1.5 shadow-xl">
              {[
                { href: links.discord, label: "Join us on Discord", Mark: DiscordMark },
                { href: links.x, label: "Follow us on X", Mark: XMark },
              ].map(({ href, label, Mark }) => (
                <DropdownMenuItem key={label} asChild className={rowClass}>
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    <Mark className={iconClass} />
                    <span className="flex-1">{label}</span>
                    <ArrowUpRight className="size-3.5 shrink-0 text-text-neutral-weaker" strokeWidth={2} aria-hidden />
                  </a>
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>
        <DropdownMenuItem asChild className={rowClass}>
          <a href={links.contact} target="_blank" rel="noopener noreferrer">
            <MessageCircleQuestion className={iconClass} strokeWidth={1.9} aria-hidden />
            <span className="flex-1">Contact us</span>
            <ArrowUpRight className="size-3.5 shrink-0 text-text-neutral-weaker" strokeWidth={2} aria-hidden />
          </a>
        </DropdownMenuItem>
      </DropdownMenuGroup>

      <DropdownMenuSeparator className="mx-1 my-1 bg-stroke-neutral-weak" />

      <DropdownMenuItem onClick={onLogout} className={rowClass}>
        <LogOut className={iconClass} strokeWidth={1.9} aria-hidden />
        <span className="flex-1">Log out</span>
      </DropdownMenuItem>
    </>
  );
}
