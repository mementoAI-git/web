import type { ReactNode } from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { ArrowUpRight, LogOut, MessageCircleQuestion, Settings, Twitter, UsersRound, ChevronRight, UserPlus } from "lucide-react";
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { themeOptions } from "@/components/theme-options";
import { useTheme } from "@/contexts/theme";
import type { ThemePreference } from "@/lib/theme";
import { layoutIcons } from "@/components/layout-icons";
import { layoutOptions, setLayoutMode, useLayoutMode } from "@/hooks/use-layout-mode";
import { cn } from "@/utility";

// A neutral tint that shows in every theme (light sky's own weak fill is translucent white).
/** What each theme looks like, as a tiny screen: its background and a card on it. */
const THEME_PREVIEW: Record<string, { screen: string; card: string }> = {
  "light-sky": { screen: "linear-gradient(160deg, #8fa9d6 0%, #b9c9e6 55%, #e6e9ef 100%)", card: "rgba(255,255,255,0.75)" },
  dark: { screen: "linear-gradient(160deg, #1b1c22 0%, #111216 100%)", card: "rgba(255,255,255,0.12)" },
  "deep-sky": { screen: "linear-gradient(160deg, #0c1230 0%, #262c4a 60%, #3a3f5a 100%)", card: "rgba(255,255,255,0.14)" },
  // Follows the device: half light, half dark.
  system: { screen: "linear-gradient(135deg, #e9edf3 0%, #e9edf3 50%, #15161b 50%, #15161b 100%)", card: "rgba(127,127,127,0.35)" },
};

const rowClass =
  "flex min-h-9 w-full cursor-pointer items-center gap-3 rounded-[10px] px-2.5 font-inter text-[14px] text-text-neutral-strong outline-none data-[highlighted]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)]";
const iconClass = "size-[18px] shrink-0 text-text-neutral-weak";
const secondaryRowClass =
  "flex min-h-8 w-full cursor-pointer items-center gap-3 rounded-[10px] px-2.5 font-inter text-[13px] text-text-neutral-weak outline-none data-[highlighted]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)] data-[highlighted]:text-text-neutral-strong";
const sectionLabelClass = "px-2.5 pb-1.5 pt-2 font-inter text-[12px] font-medium text-text-neutral-weaker";
const tileClass =
  "group/tile flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 outline-none data-[highlighted]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)]";
const tileLabelClass =
  "font-inter text-[11px] leading-4 text-text-neutral-weak group-data-[state=checked]/tile:font-semibold group-data-[state=checked]/tile:text-text-neutral-strong";

/**
 * Swift's account menu: who you are at the top; how the app looks as pictures you pick from
 * (themes as tiny screens, layouts as their shapes); then Settings; help and community, quieter,
 * opening outside; and Log out last, on its own.
 */
export function SwiftAccountMenu({
  avatar,
  name,
  detail,
  plan,
  onProfile,
  onSettings,
  onInvite,
  onLogout,
  links,
}: {
  avatar: ReactNode;
  name: string;
  /** Shown under the name, such as the email. */
  detail?: string;
  plan: string | null;
  onProfile: () => void;
  onSettings: () => void;
  /** Opens the invite link to share with friends. */
  onInvite: () => void;
  onLogout: () => void;
  links: { contact: string; x: string; community: string };
}) {
  const { theme, setTheme } = useTheme();
  const layout = useLayoutMode();
  // Picking a theme or layout keeps the menu open, so the change can be seen and undone.
  const stayOpen = (event: Event) => event.preventDefault();

  return (
    <>
      <DropdownMenuItem onClick={onProfile} className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 outline-none data-[highlighted]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)]">
        <span aria-hidden className="inline-flex shrink-0">{avatar}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-inter text-[15px] font-semibold text-text-neutral-strong">{name}</span>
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

      <DropdownMenuSeparator className="mx-1 my-1.5 bg-stroke-neutral-weak" />

      <DropdownMenuLabel className={sectionLabelClass}>Appearance</DropdownMenuLabel>
      <DropdownMenuPrimitive.RadioGroup
        value={theme}
        onValueChange={(value) => setTheme(value as ThemePreference)}
        className="flex gap-1 px-1"
      >
        {themeOptions.map(({ value, label }) => {
          const preview = THEME_PREVIEW[value];
          return (
            <DropdownMenuPrimitive.RadioItem key={value} value={value} onSelect={stayOpen} className={tileClass}>
              <span
                aria-hidden
                className="relative h-10 w-full overflow-hidden rounded-lg ring-1 ring-stroke-neutral-weak transition-shadow group-data-[state=checked]/tile:ring-2 group-data-[state=checked]/tile:ring-fill-brand-strong"
                style={{ background: preview?.screen }}
              >
                <span className="absolute inset-x-2 bottom-1.5 h-3 rounded-[4px]" style={{ background: preview?.card }} />
                <span className="absolute left-2 top-1.5 h-1 w-4 rounded-full" style={{ background: preview?.card }} />
              </span>
              <span className={tileLabelClass}>{label}</span>
            </DropdownMenuPrimitive.RadioItem>
          );
        })}
      </DropdownMenuPrimitive.RadioGroup>

      <DropdownMenuLabel className={cn(sectionLabelClass, "pt-3")}>Layout</DropdownMenuLabel>
      <DropdownMenuPrimitive.RadioGroup
        value={layout}
        onValueChange={(value) => setLayoutMode(value as typeof layout)}
        className="mx-1 flex gap-1 rounded-xl bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)] p-1"
      >
        {layoutOptions.map(({ value, label }) => {
          const Icon = layoutIcons[value];
          return (
            <DropdownMenuPrimitive.RadioItem
              key={value}
              value={value}
              onSelect={stayOpen}
              className="flex h-8 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-inter text-[13px] font-medium text-text-neutral-weak outline-none transition-colors data-[highlighted]:text-text-neutral-strong data-[state=checked]:bg-bg-raised data-[state=checked]:text-text-neutral-strong data-[state=checked]:shadow-sm"
            >
              <Icon aria-hidden className="size-4" strokeWidth={1.8} />
              {label}
            </DropdownMenuPrimitive.RadioItem>
          );
        })}
      </DropdownMenuPrimitive.RadioGroup>

      <DropdownMenuSeparator className="mx-1 my-1.5 bg-stroke-neutral-weak" />

      <DropdownMenuGroup>
        <DropdownMenuItem onClick={onSettings} className={rowClass}>
          <Settings className={iconClass} strokeWidth={1.9} aria-hidden />
          <span className="flex-1">Settings</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onInvite} className={rowClass}>
          <UserPlus className={iconClass} strokeWidth={1.9} aria-hidden />
          <span className="flex-1">Invite friends</span>
        </DropdownMenuItem>
      </DropdownMenuGroup>

      <DropdownMenuSeparator className="mx-1 my-1.5 bg-stroke-neutral-weak" />

      <DropdownMenuGroup>
        {[
          { href: links.contact, label: "Contact us", Icon: MessageCircleQuestion },
          { href: links.x, label: "Follow us on X", Icon: Twitter },
          { href: links.community, label: "Join the community", Icon: UsersRound },
        ].map(({ href, label, Icon }) => (
          <DropdownMenuItem key={label} asChild className={secondaryRowClass}>
            <a href={href} target="_blank" rel="noopener noreferrer">
              <Icon className="size-4 shrink-0" strokeWidth={1.9} aria-hidden />
              <span className="flex-1">{label}</span>
              <ArrowUpRight className="size-3.5 shrink-0 opacity-60" strokeWidth={2} aria-hidden />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuGroup>

      <DropdownMenuSeparator className="mx-1 my-1.5 bg-stroke-neutral-weak" />

      <DropdownMenuItem onClick={onLogout} className={rowClass}>
        <LogOut className={iconClass} strokeWidth={1.9} aria-hidden />
        <span className="flex-1">Log out</span>
      </DropdownMenuItem>
    </>
  );
}
