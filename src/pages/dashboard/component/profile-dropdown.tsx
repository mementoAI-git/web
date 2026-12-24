import { CONTACT_URL, DISCORD_URL, X_URL } from "@/utility/community-links";
import { getProfileAvatarUrl } from "@/utility/profile-avatar";
import type { ReactNode } from "react";
import { useState } from "react";
import { themeOptions } from "@/components/theme-options";
import { bottomSheetClass } from "@/components/ui/bottom-sheet-class";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useTheme } from "@/contexts/theme";
import type { ThemePreference } from "@/lib/theme";
import { UserAvatar } from "@/components/user-avatar";
import { useSubscription } from "@/contexts/subscription";
import { useIsMobile } from "@/hooks/use-mobile";
import { useStore } from "@/hooks/use-store";
import { LogoutConfirmDialog } from "@/components/logout-confirm-dialog";
import { isEmpty } from "@/utility";
import { cn } from "@/utility";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AccountMenu } from "@/components/account-menu";
import { ThemeScreen } from "@/components/theme-screen";
import { DiscordMark, XMark } from "@/components/brand-marks";
import { useModal } from "@/hooks/use-modal";
import { layoutIcons } from "@/components/layout-icons";
import { layoutOptions, setLayoutMode, useLayoutMode } from "@/hooks/use-layout-mode";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronsUpDown,
  ChevronRight,
  LogOut,
  MessageCircleQuestion,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";

export function ProfileDropdown({
  hideName = false,
  subtitle,
  contentClassName,
  variant = "full",
  side = variant === "full" ? "right" : "bottom",
  large = false,
}: {
  /** The avatar at 48px, as Swift's top right draws it. */
  large?: boolean;
  hideName?: boolean;
  subtitle?: string;
  contentClassName?: string;
  /** "full": the sidebar's foot. "avatar": just the photo, for the slim rail and the phone top bar. */
  variant?: "full" | "avatar";
  /** Where the menu opens. Beside the sidebar it floats over the page. */
  side?: "right" | "bottom";
}) {
  const isAvatar = variant === "avatar";
  const { user } = useStore();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const { tier, isLoading: subscriptionLoading } = useSubscription();
  const navigate = useNavigate();
  const { open } = useModal();
  const rawName = [user?.first_name, user?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  const photo = getProfileAvatarUrl(user);

  const planLabel = !subscriptionLoading
    ? tier === "pro" || tier === "legacy"
      ? "Pro"
      : "Free"
    : null;

  const isMobile = useIsMobile();

  // Sign out fully before leaving, so the session is never left behind.
  const handleLogout = () => setConfirmingLogout(true);
  const logoutDialog = <LogoutConfirmDialog open={confirmingLogout} onOpenChange={setConfirmingLogout} />;

  const triggerClassName = isAvatar
    ? cn(large ? "size-12" : "size-10", "flex shrink-0 items-center justify-center rounded-full outline-none transition-transform duration-150 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-v3-brand-strong focus-visible:ring-offset-2")
    : cn(
    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 outline-none",
    "transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-fill-neutral-weak active:scale-[0.98]",
    "focus-visible:ring-2 focus-visible:ring-v3-brand-strong focus-visible:ring-offset-2",
  );

  const triggerContent = (
    <>
      <span aria-hidden className="inline-flex shrink-0">
        <UserAvatar
          alt=""
          src={!isEmpty(photo) ? photo : undefined}
          name={rawName || undefined}
          email={user?.email}
          userId={user?._id}
          size="lg"
          className={cn("!rounded-full", isAvatar ? (large ? "!size-12" : "!size-9") : "!size-8")}
        />
      </span>
      {!hideName && !isAvatar && (
        <div className="flex w-full min-w-0 flex-1 items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-0 text-left">
            <span className="w-full truncate font-inter text-sm font-medium text-foreground">
              {user?.first_name ?? "User"}
            </span>
            {(subtitle ?? planLabel) != null ? (
              <span className="font-inter text-xs font-normal text-muted-foreground">
                {subtitle ?? planLabel}
              </span>
            ) : null}
          </div>
          <ChevronsUpDown
            className="size-4 shrink-0 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden
          />
        </div>
      )}
    </>
  );

  const menuAvatar = (
    <UserAvatar
      alt=""
      src={!isEmpty(photo) ? photo : undefined}
      name={rawName || undefined}
      email={user?.email}
      userId={user?._id}
      size="lg"
      className="!size-10 !rounded-full"
    />
  );
  const account = {
    avatar: menuAvatar,
    name: rawName || user?.first_name || "You",
    detail: user?.email,
    plan: planLabel,
    onProfile: () => navigate("/settings"),
    onInvite: () => open("invite-friends"),
    onLogout: handleLogout,
  };

  if (isMobile) {
    return (
      <>
        <AccountSheet
          triggerClassName={triggerClassName}
          triggerContent={triggerContent}
          triggerLabel={isAvatar ? "Account menu" : undefined}
          {...account}
        />
        {logoutDialog}
      </>
    );
  }

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger className={triggerClassName} aria-label={isAvatar ? "Account menu" : undefined}>
        {triggerContent}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={side}
        align="end"
        sideOffset={side === "right" ? 20 : 8}
        aria-label="Account menu"
        className={cn(
          "navigation-menu w-[272px] gap-0 rounded-2xl border border-border bg-popover p-1.5 shadow-xl",
          contentClassName,
        )}
      >
        <AccountMenu {...account} links={{ contact: CONTACT_URL, x: X_URL, discord: DISCORD_URL }} />
      </DropdownMenuContent>
    </DropdownMenu>
    {logoutDialog}
    </>
  );
}

const sheetGroupClass =
  "mb-4 flex flex-col overflow-hidden rounded-2xl bg-fill-neutral-weak";

const sheetRowClass =
  "flex min-h-[52px] w-full items-center gap-3.5 px-4 py-3 text-left font-inter text-[15px] leading-[23px] text-text-neutral-strong transition-colors active:bg-fill-neutral-weaker [&:not(:first-child)]:border-t [&:not(:first-child)]:border-stroke-neutral-weaker";

const sheetIconClass = "size-5 shrink-0 text-text-neutral-weak";
const sheetOutIcon = <ArrowUpRight className="size-4 shrink-0 text-text-neutral-weaker" strokeWidth={2} aria-hidden />;

/** Phones open the account menu as a bottom sheet: the popover's contents, in the same order. */
function AccountSheet({
  triggerClassName,
  triggerContent,
  triggerLabel,
  avatar,
  name,
  detail,
  plan,
  onProfile,
  onInvite,
  onLogout,
}: {
  triggerClassName: string;
  triggerContent: ReactNode;
  triggerLabel?: string;
  avatar: ReactNode;
  name: string;
  detail?: string;
  plan: string | null;
  onProfile: () => void;
  onInvite: () => void;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const layout = useLayoutMode();
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={triggerLabel}
        onClick={() => setOpen(true)}
        className={triggerClassName}
      >
        {triggerContent}
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className={cn(bottomSheetClass, "px-5 pt-5")}
        >
          <SheetDescription className="sr-only">
            Your profile, appearance, community and contact links.
          </SheetDescription>
          <div className="pb-2">
            <div className="mb-4 flex items-center justify-between px-0.5">
              <SheetTitle className="font-garamond text-[22px] font-normal leading-7 text-text-neutral-strong">
                Account
              </SheetTitle>
              <button
                type="button"
                aria-label="Close account menu"
                onClick={() => setOpen(false)}
                className="flex size-11 items-center justify-center rounded-full bg-fill-neutral-weak text-text-neutral-weak"
              >
                <X className="size-4" strokeWidth={2.5} aria-hidden />
              </button>
            </div>

            <div className={sheetGroupClass}>
              <button type="button" onClick={run(onProfile)} className={sheetRowClass}>
                <span aria-hidden className="inline-flex shrink-0">{avatar}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-semibold">{name}</span>
                    {plan ? (
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-1.5 py-px text-[10px] font-semibold uppercase leading-4 tracking-wide",
                          plan === "Pro" ? "bg-fill-brand-strong text-white" : "bg-[color-mix(in_srgb,var(--text-neutral-strong)_7%,transparent)] text-text-neutral-weak",
                        )}
                      >
                        {plan}
                      </span>
                    ) : null}
                  </span>
                  {detail ? <span className="truncate text-[13px] leading-5 text-text-neutral-weak">{detail}</span> : null}
                </span>
                <ChevronRight className="size-4 shrink-0 text-text-neutral-weaker" strokeWidth={2} aria-hidden />
              </button>
            </div>

            <p id="account-sheet-appearance" className="mb-2 px-0.5 font-inter text-[13px] leading-5 text-text-neutral-weak">
              Appearance
            </p>
            <div role="radiogroup" aria-labelledby="account-sheet-appearance" className="mb-2 flex gap-1">
              {themeOptions.map(({ value, label }) => {
                const selected = theme === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-state={selected ? "checked" : "unchecked"}
                    onClick={() => setTheme(value as ThemePreference)}
                    className="group/tile flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-xl p-1"
                  >
                    <ThemeScreen theme={value} className="h-12" />
                    <span className="font-inter text-[12px] leading-4 text-text-neutral-weak group-data-[state=checked]/tile:font-semibold group-data-[state=checked]/tile:text-text-neutral-strong">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
            <div role="radiogroup" aria-label="Layout" className="mb-4 flex gap-1 rounded-2xl bg-fill-neutral-weak p-1">
              {layoutOptions.map(({ value, label }) => {
                const Icon = layoutIcons[value];
                const selected = layout === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setLayoutMode(value)}
                    className={cn(
                      "flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl font-inter text-[15px] font-medium text-text-neutral-weak transition-colors",
                      selected && "bg-bg-raised text-text-neutral-strong shadow-sm",
                    )}
                  >
                    <Icon aria-hidden className="size-4" strokeWidth={1.8} />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className={sheetGroupClass}>
              <button type="button" onClick={run(onInvite)} className={sheetRowClass}>
                <UserPlus className={sheetIconClass} strokeWidth={1.8} aria-hidden />
                <span className="flex-1">Invite friends</span>
              </button>
              <button
                type="button"
                aria-expanded={communityOpen}
                aria-controls="account-sheet-community"
                onClick={() => setCommunityOpen((value) => !value)}
                className={sheetRowClass}
              >
                <UsersRound className={sheetIconClass} strokeWidth={1.8} aria-hidden />
                <span className="flex-1">Join the community</span>
                <ChevronDown
                  className={cn("size-4 shrink-0 text-text-neutral-weaker transition-transform", communityOpen && "rotate-180")}
                  strokeWidth={2}
                  aria-hidden
                />
              </button>
              {communityOpen ? (
                <div id="account-sheet-community" className="flex flex-col border-t border-stroke-neutral-weaker">
                  {[
                    { href: DISCORD_URL, label: "Join us on Discord", Mark: DiscordMark },
                    { href: X_URL, label: "Follow us on X", Mark: XMark },
                  ].map(({ href, label, Mark }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpen(false)}
                      className={cn(sheetRowClass, "pl-[52px]")}
                    >
                      <Mark className="size-[18px] shrink-0 text-text-neutral-weak" />
                      <span className="flex-1">{label}</span>
                      {sheetOutIcon}
                    </a>
                  ))}
                </div>
              ) : null}
              <a
                href={CONTACT_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className={sheetRowClass}
              >
                <MessageCircleQuestion className={sheetIconClass} strokeWidth={1.8} aria-hidden />
                <span className="flex-1">Contact us</span>
                {sheetOutIcon}
              </a>
            </div>

            <div className={cn(sheetGroupClass, "mb-0")}>
              <button type="button" onClick={run(onLogout)} className={sheetRowClass}>
                <LogOut className={sheetIconClass} strokeWidth={1.8} aria-hidden />
                <span className="flex-1">Log out</span>
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
