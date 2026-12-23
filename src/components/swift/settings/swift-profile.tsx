import { useId, useState, type CSSProperties, type ReactNode } from "react";
import dayjs from "dayjs";
import { mutate } from "swr";
import { toast } from "sonner";
import { Camera, ChevronRight, Globe, Link2, Lock } from "lucide-react";
import endpoint from "@/api/endpoint";
import { put } from "@/api/mutations";
import useFetcher from "@/hooks/use-fetcher";
import { useApi } from "@/hooks/use-api";
import { useStore } from "@/hooks/use-store";
import type { IPersona } from "@/utility/interface";
import { isEmpty } from "@/utility";
import Spinner from "@/components/spinner";
import { UserAvatar } from "@/components/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { COUNTRIES } from "@/features/account/countries";
import { browserCountry, countryCodeFromName } from "@/features/account/phone-country";
import { socialPlatforms } from "@/features/profile/social-platforms";
import { normalizeSocialProfileUrl, type SocialPlatform } from "@/features/profile/social-accounts";
import { labelFor, profileHandle, toDisplayValue, toProfileUrlInput } from "@/features/profile/social-handles";
import { PhoneField } from "@/components/modal/settings/phone-field";
import { useProfileAvatarUpload } from "@/pages/dashboard/settings/use-profile-avatar-upload";
import {
  ListButtonRow,
  ListGroup,
  ListSelectRow,
  ListTextRow,
  ListValueRow,
  SheetField,
  SheetFields,
  SheetNote,
  SwiftSheet,
  sheetFieldInput,
  sheetInput,
} from "./swift-list";
import { DateWheel } from "./swift-date-wheel";

type ProfileKey = "first_name" | "last_name" | "nickname" | "dob" | "phone_number" | "country" | "location";

/** Saves profile fields straight away, as each row is changed. */
function useProfileSave() {
  const { user, setUser } = useStore();
  const { trigger, isMutating } = useFetcher(endpoint.profile, "put");
  const save = async (fields: Partial<Record<ProfileKey, string>>) => {
    if (!user) return false;
    try {
      const result = await trigger(fields);
      if (!result?.success) {
        toast.error(result?.message || "Couldn’t save that. Please try again.");
        return false;
      }
      setUser?.({ ...user, ...fields });
      void mutate(endpoint.profile).catch(() => undefined);
      return true;
    } catch {
      toast.error("Couldn’t save that. Please try again.");
      return false;
    }
  };
  return { save, saving: isMutating };
}

function ProfileHeader() {
  const { user } = useStore();
  const { previewImage, isMutating, handleUpload } = useProfileAvatarUpload();
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim();
  const inputId = useId();
  return (
    <header className="flex flex-col items-center gap-3 pb-2 text-center">
      <label
        htmlFor={inputId}
        title="Change profile photo"
        className="group/photo relative block size-[88px] cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-stroke-neutral-strong focus-within:ring-offset-2"
      >
        <span className="block size-full overflow-hidden rounded-full">
          <UserAvatar
            alt="Profile"
            src={!isEmpty(previewImage) ? previewImage : undefined}
            name={fullName || undefined}
            email={user?.email}
            userId={user?._id}
            size="lg"
            className="!size-full !rounded-full"
          />
        </span>
        <span className="absolute bottom-0 right-0 flex size-7 items-center justify-center rounded-full bg-[var(--swift-text)] text-[var(--swift-on-text)] shadow-[0_0_0_3px_var(--swift-card)]">
          <Camera className="size-3.5" strokeWidth={2} aria-hidden />
        </span>
        <span className="sr-only">Change profile photo</span>
        <input id={inputId} type="file" accept="image/*" name="file" className="sr-only" disabled={isMutating} onChange={handleUpload} />
        {isMutating ? (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/25">
            <Spinner loading className="!mr-0 !size-5 text-white" />
          </span>
        ) : null}
      </label>
      <div className="flex min-w-0 max-w-full flex-col gap-0.5">
        <p className="truncate font-garamond text-[28px] font-medium leading-[34px] text-[var(--swift-text)]">
          {user?.nickname?.trim() || fullName || "Your name"}
        </p>
        {user?.email ? <p className="truncate font-rounded text-[15px] text-[var(--swift-text-secondary)]">{user.email}</p> : null}
      </div>
    </header>
  );
}

/** First name, last name and display name together, edited in one sheet. */
function NameSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useStore();
  const { save, saving } = useProfileSave();
  const [first, setFirst] = useState(user?.first_name ?? "");
  const [last, setLast] = useState(user?.last_name ?? "");
  const [nick, setNick] = useState(user?.nickname ?? "");
  const changed =
    first.trim() !== (user?.first_name ?? "").trim() ||
    last.trim() !== (user?.last_name ?? "").trim() ||
    nick.trim() !== (user?.nickname ?? "").trim();
  return (
    <SwiftSheet
      title="Name"
      description="Your first and last name, and the name Memento greets you by."
      open={open}
      busy={saving}
      // A first name is required, as in the mobile app.
      doneDisabled={!changed || !first.trim()}
      onCancel={onClose}
      onDone={async () => {
        if (await save({ first_name: first.trim(), last_name: last.trim(), nickname: nick.trim() })) onClose();
      }}
    >
      <SheetFields>
        <SheetField label="First name" htmlFor="swift-first-name">
          <input id="swift-first-name" placeholder="Required" autoComplete="given-name" autoFocus value={first} onChange={(event) => setFirst(event.target.value)} className={sheetFieldInput} />
        </SheetField>
        <SheetField label="Last name" htmlFor="swift-last-name">
          <input id="swift-last-name" placeholder="Optional" autoComplete="family-name" value={last} onChange={(event) => setLast(event.target.value)} className={sheetFieldInput} />
        </SheetField>
      </SheetFields>
      <SheetFields>
        <SheetField label="Display name" htmlFor="swift-display-name">
          <input id="swift-display-name" placeholder={first.trim() || "Optional"} autoComplete="nickname" value={nick} onChange={(event) => setNick(event.target.value)} className={sheetFieldInput} />
        </SheetField>
      </SheetFields>
      <SheetNote>Your display name is what Memento calls you and what shows at the top of your profile.</SheetNote>
    </SwiftSheet>
  );
}

function PhoneSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useStore();
  const { save, saving } = useProfileSave();
  const saved = user?.phone_number ?? "";
  const [value, setValue] = useState(saved);
  return (
    <SwiftSheet
      title="Phone"
      description="Your phone number."
      open={open}
      busy={saving}
      doneDisabled={value.trim() === saved.trim()}
      onCancel={onClose}
      onDone={async () => {
        if (await save({ phone_number: value.trim() })) onClose();
      }}
    >
      <div className="swift-phone relative flex h-12 items-center overflow-hidden rounded-[14px] bg-[var(--sheet-cell)]">
        <PhoneField
          id="swift-profile-phone"
          value={value}
          placeholder="Phone number"
          fallbackCountry={countryCodeFromName(user?.country ?? "") ?? browserCountry()}
          onChange={setValue}
        />
      </div>
    </SwiftSheet>
  );
}

/** Birthday on iOS-style wheels; Done saves it. */
function BirthdaySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useStore();
  const { save, saving } = useProfileSave();
  const saved = user?.dob && dayjs(user.dob).isValid() ? dayjs(user.dob).format("YYYY-MM-DD") : "";
  const [value, setValue] = useState(saved || "1990-01-01");
  return (
    <SwiftSheet
      title="Birthday"
      description="Pick your day, month and year of birth."
      open={open}
      busy={saving}
      doneDisabled={value === saved}
      onCancel={onClose}
      onDone={async () => {
        if (await save({ dob: value })) onClose();
      }}
    >
      <DateWheel value={value} onChange={setValue} />
    </SwiftSheet>
  );
}

function AboutSheet({ open, bio, onClose, onSaved }: { open: boolean; bio: string; onClose: () => void; onSaved: (bio: string) => void }) {
  const { user, setUser } = useStore();
  const [draft, setDraft] = useState(bio);
  const [saving, setSaving] = useState(false);
  return (
    <SwiftSheet
      title="About me"
      description="Write a little about yourself, in your own words."
      open={open}
      size="lg"
      busy={saving}
      doneDisabled={draft.trim() === bio.trim()}
      onCancel={onClose}
      onDone={async () => {
        setSaving(true);
        const self_description = draft.trim();
        try {
          const result = await put(endpoint.persona, { self_description });
          if (result.success === false) throw new Error("Save failed");
          if (user) setUser?.({ ...user, context: { ...user.context, self_description } });
          onSaved(self_description);
          void mutate(endpoint.profile).catch(() => undefined);
          onClose();
        } catch {
          toast.error("We couldn’t save your introduction. Please try again.");
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="rounded-[14px] bg-[var(--sheet-cell)]">
        <textarea
          aria-label="Your introduction"
          autoFocus
          maxLength={600}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Write a little about yourself…"
          className="swift-thin-scroll block h-[min(52vh,440px)] w-full resize-none bg-transparent px-4 py-3.5 font-rounded text-[17px] leading-[24px] text-text-neutral-strong outline-none placeholder:text-text-neutral-weak"
        />
      </div>
      <p className="px-4 text-right text-[13px] tabular-nums text-text-neutral-weak">{draft.length}/600</p>
    </SwiftSheet>
  );
}

function SocialSheet({
  platform,
  saved,
  onClose,
  onSave,
}: {
  platform: SocialPlatform;
  saved: string;
  onClose: () => void;
  onSave: (platform: SocialPlatform, url: string | null) => Promise<boolean>;
}) {
  const meta = socialPlatforms.find((item) => item.key === platform)!;
  const [value, setValue] = useState(saved ? toDisplayValue(platform, saved) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const run = async (url: string | null) => {
    setSaving(true);
    const ok = await onSave(platform, url);
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <SwiftSheet
      title={labelFor(platform, meta.label)}
      description={`Your ${meta.label} profile link.`}
      open
      busy={saving}
      doneDisabled={!value.trim() && !saved}
      onCancel={onClose}
      onDone={() => {
        const text = value.trim();
        if (!text) return void run(null);
        const url = normalizeSocialProfileUrl(platform, toProfileUrlInput(platform, text));
        if (!url) return setError(`Enter a valid HTTPS ${meta.label} profile link.`);
        if (url === saved) return onClose();
        void run(url);
      }}
    >
      <SheetFields>
        <input
          aria-label={`${meta.label} profile`}
          autoFocus
          placeholder={meta.placeholder}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
          }}
          className={sheetInput}
        />
      </SheetFields>
      {error ? <p role="alert" className="px-4 text-[13px] text-text-error-strong">{error}</p> : null}
      {saved ? (
        <SheetFields>
          <button type="button" disabled={saving} onClick={() => void run(null)} className="h-12 w-full px-4 text-left text-[17px] text-text-error-strong disabled:opacity-50">
            Remove {meta.label}
          </button>
        </SheetFields>
      ) : null}
    </SwiftSheet>
  );
}


/**
 * A linked profile. The handle is a link that opens the profile; the rest of the row opens the
 * sheet to change or remove it.
 */
function SocialRow({
  icon,
  label,
  handle,
  href,
  onEdit,
}: {
  icon: ReactNode;
  label: string;
  handle: string;
  href: string | null;
  onEdit: () => void;
}) {
  return (
    <div className="group/social relative flex min-h-[52px] w-full min-w-0 items-center gap-3 px-4 py-3 font-rounded transition-colors hover:bg-[var(--swift-soft)] focus-within:bg-[var(--swift-soft)]">
      <button type="button" onClick={onEdit} aria-label={`Edit ${label}`} className="absolute inset-0 cursor-pointer focus-visible:outline-none" />
      {icon}
      <span className="pointer-events-none shrink-0 text-[17px] leading-[22px] text-[var(--swift-text)]">{label}</span>
      <span className="flex min-w-0 flex-1 justify-end">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={`Open ${label}`}
            className="relative z-[1] min-w-0 truncate text-[17px] leading-[22px] text-[var(--swift-accent-text)] underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            {handle}
          </a>
        ) : (
          <span className="pointer-events-none min-w-0 truncate text-[17px] leading-[22px] text-[var(--swift-text-secondary)]">{handle}</span>
        )}
      </span>
      <ChevronRight className="pointer-events-none size-4 shrink-0 text-[var(--swift-text-muted)] opacity-60" strokeWidth={2} aria-hidden />
    </div>
  );
}

type ProfileLink = NonNullable<IPersona["profile_links"]>[number];
const MAX_LINKS = 10;

/** "groot.dev" or "groot.substack.com/about": the address without the scheme or a lone slash. */
function shortLink(url: string) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/$/, "");
    return `${parsed.hostname.replace(/^www\./, "")}${path}`;
  } catch {
    return url;
  }
}

/** An https address from what was typed, adding https:// when it's missing; null if it isn't one. */
function toLinkUrl(value: string) {
  const text = value.trim();
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** A link that isn't one of the known platforms: a name for it and its address. */
function LinkSheet({
  saved,
  onClose,
  onSave,
}: {
  saved: ProfileLink | null;
  onClose: () => void;
  onSave: (link: ProfileLink | null) => Promise<boolean>;
}) {
  const [label, setLabel] = useState(saved?.label ?? "");
  const [url, setUrl] = useState(saved ? shortLink(saved.url) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const run = async (link: ProfileLink | null) => {
    setSaving(true);
    const ok = await onSave(link);
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <SwiftSheet
      title={saved ? "Edit link" : "Add link"}
      description="A link to show on your profile, such as your website."
      open
      busy={saving}
      doneDisabled={!url.trim()}
      onCancel={onClose}
      onDone={() => {
        const href = toLinkUrl(url);
        if (!href) return setError("Enter a web address that starts with https://, or just the site name.");
        const name = label.trim() || shortLink(href).split("/")[0];
        if (name.length > 40) return setError("Keep the name under 40 characters.");
        if (saved && saved.url === href && saved.label === name) return onClose();
        void run({ label: name, url: href });
      }}
    >
      <SheetFields>
        <SheetField label="Name" htmlFor="swift-link-label">
          <input
            id="swift-link-label"
            autoFocus
            maxLength={40}
            placeholder="Website"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            className={sheetFieldInput}
          />
        </SheetField>
        <SheetField label="Link" htmlFor="swift-link-url">
          <input
            id="swift-link-url"
            inputMode="url"
            autoComplete="url"
            placeholder="yoursite.com"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setError("");
            }}
            className={sheetFieldInput}
          />
        </SheetField>
      </SheetFields>
      {error ? (
        <p role="alert" className="-mt-1 px-4 text-[13px] text-text-error-strong">{error}</p>
      ) : (
        <SheetNote>Add anything you’d like people to find: a website, a portfolio, a newsletter.</SheetNote>
      )}
      {saved ? (
        <SheetFields>
          <button type="button" disabled={saving} onClick={() => void run(null)} className="h-12 w-full px-4 text-left text-[17px] text-text-error-strong disabled:opacity-50">
            Remove link
          </button>
        </SheetFields>
      ) : null}
    </SwiftSheet>
  );
}

function SocialGroup() {
  const { data, mutate: refresh, isLoading } = useApi<IPersona | null>(endpoint.persona);
  const accounts = data?.data?.social_accounts;
  const links = data?.data?.profile_links ?? [];
  const [editing, setEditing] = useState<SocialPlatform | null>(null);
  /** The index of the link being edited, or "new". */
  const [editingLink, setEditingLink] = useState<number | "new" | null>(null);
  const linked = socialPlatforms.filter(({ key }) => accounts?.[key]?.url);
  const available = socialPlatforms.filter(({ key }) => !accounts?.[key]?.url);

  const persist = async (change: Partial<NonNullable<IPersona>>, payload: Record<string, unknown>, failure: string) => {
    try {
      const result = await put(endpoint.persona, payload);
      if (result.success === false) throw new Error("Save failed");
      await refresh(
        (current) => ({
          ...current,
          data: { ...current?.data, user: current?.data?.user ?? "", ...change },
        }),
        { revalidate: false },
      );
      void refresh().catch(() => undefined);
      return true;
    } catch {
      toast.error(failure);
      return false;
    }
  };

  const save = (platform: SocialPlatform, url: string | null) =>
    persist(
      {
        social_accounts: {
          ...accounts,
          [platform]: url ? { url, source: "user", confirmed_at: new Date().toISOString() } : null,
        },
      },
      { social_accounts: { [platform]: url } },
      "We couldn’t save that profile. Please try again.",
    );

  const saveLink = (at: number | "new", link: ProfileLink | null) => {
    const next = at === "new" ? [...links, link!] : links.flatMap((item, index) => (index === at ? (link ? [link] : []) : [item]));
    return persist({ profile_links: next }, { profile_links: next }, "We couldn’t save that link. Please try again.");
  };

  const canAdd = !isLoading && Boolean(data);

  return (
    <ListGroup label="Social profiles and links">
      {linked.map(({ key, label, Icon }) => {
        const url = accounts?.[key]?.url ?? "";
        return (
          <SocialRow
            key={key}
            icon={<Icon aria-hidden className="size-5 shrink-0 text-[var(--swift-text)]" />}
            label={labelFor(key, label)}
            handle={profileHandle(key, url)}
            href={normalizeSocialProfileUrl(key, url)}
            onEdit={() => setEditing(key)}
          />
        );
      })}
      {links.map((link, at) => (
        <SocialRow
          key={`${at}-${link.url}`}
          icon={<Globe aria-hidden className="size-5 shrink-0 text-[var(--swift-text)]" strokeWidth={1.75} />}
          label={link.label}
          handle={shortLink(link.url)}
          href={toLinkUrl(link.url)}
          onEdit={() => setEditingLink(at)}
        />
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={!canAdd}
            className="flex min-h-[52px] w-full cursor-pointer items-center px-4 py-3 text-left font-rounded text-[17px] text-[var(--swift-accent-text)] transition-colors hover:bg-[var(--swift-soft)] focus-visible:bg-[var(--swift-soft)] focus-visible:outline-none disabled:opacity-50"
          >
            Add link
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-[220px] rounded-[16px] p-1.5 font-rounded">
          {available.map(({ key, label, Icon }) => (
            <DropdownMenuItem key={key} onSelect={() => setEditing(key)} className="min-h-10 gap-3 rounded-[10px] px-3 text-[15px]">
              <Icon aria-hidden className="size-4 shrink-0" />
              {labelFor(key, label)}
            </DropdownMenuItem>
          ))}
          {available.length ? <DropdownMenuSeparator className="mx-2" /> : null}
          <DropdownMenuItem
            disabled={links.length >= MAX_LINKS}
            onSelect={() => setEditingLink("new")}
            className="min-h-10 gap-3 rounded-[10px] px-3 text-[15px]"
          >
            <Link2 aria-hidden className="size-4 shrink-0" />
            Other link
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {editing ? (
        <SocialSheet key={editing} platform={editing} saved={accounts?.[editing]?.url ?? ""} onClose={() => setEditing(null)} onSave={save} />
      ) : null}
      {editingLink !== null ? (
        <LinkSheet
          key={String(editingLink)}
          saved={editingLink === "new" ? null : (links[editingLink] ?? null)}
          onClose={() => setEditingLink(null)}
          onSave={(link) => saveLink(editingLink, link)}
        />
      ) : null}
    </ListGroup>
  );
}

/**
 * Swift's Profile, after iOS's account page: a photo and name at the top, then grouped rows you
 * read at a glance. Each value edits where it sits, or in a small sheet, and saves on its own.
 */
export function SwiftProfile() {
  const { user } = useStore();
  const { save } = useProfileSave();
  const { data: persona } = useApi<IPersona | null>(endpoint.persona);
  const [savedBio, setSavedBio] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"name" | "phone" | "about" | "birthday" | null>(null);
  const bio = savedBio ?? persona?.data?.self_description ?? user?.context?.self_description ?? "";
  const dob = user?.dob && dayjs(user.dob).isValid() ? dayjs(user.dob).format("YYYY-MM-DD") : "";
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim();
  const field = (key: ProfileKey) => (next: string) => save({ [key]: next });

  return (
    <div className="page-stagger flex flex-col gap-7" style={{ "--page-stagger-start": 1 } as CSSProperties}>
      <ProfileHeader />

      <section aria-label="About me" className="swift-card overflow-hidden !p-0">
        <button
          type="button"
          onClick={() => setSheet("about")}
          className="flex w-full cursor-pointer flex-col gap-1.5 px-4 py-3.5 text-left font-rounded transition-colors hover:bg-[var(--swift-soft)] focus-visible:bg-[var(--swift-soft)] focus-visible:outline-none"
        >
          <span className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-medium leading-[18px] text-[var(--swift-text-secondary)]">About me</span>
            <span className="text-[15px] leading-[20px] text-[var(--swift-accent-text)]">Edit</span>
          </span>
          <span className={bio.trim() ? "line-clamp-4 text-[17px] leading-[24px] text-[var(--swift-text)]" : "text-[17px] leading-[24px] text-[var(--swift-text-muted)]"}>
            {bio.trim() || "Write a little about yourself, in your own words."}
          </span>
        </button>
      </section>

      <div className="flex flex-col gap-4">
        <ListGroup label="Personal details">
          <ListButtonRow label="Name" value={fullName || "Add your name"} onClick={() => setSheet("name")} />
          <ListButtonRow label="Display name" value={user?.nickname?.trim() || "Add"} onClick={() => setSheet("name")} />
          <ListButtonRow label="Birthday" value={dob ? dayjs(dob).format("D MMMM YYYY") : "Add"} onClick={() => setSheet("birthday")} />
        </ListGroup>

        <ListGroup label="Contact">
          <ListValueRow
            label="Email"
            value={<span title="To change your email, contact support.">{user?.email ?? ""}</span>}
            trailing={<Lock className="size-3.5 shrink-0 text-[var(--swift-text-muted)] opacity-60" strokeWidth={2} aria-label="Email can’t be changed here" />}
          />
          <ListButtonRow label="Phone" value={user?.phone_number?.trim() || "Add"} onClick={() => setSheet("phone")} />
        </ListGroup>

        <ListGroup label="Location">
          <ListSelectRow label="Country" value={user?.country ?? ""} placeholder="Choose" options={COUNTRIES} onSave={field("country")} />
          <ListTextRow label="City" value={user?.location ?? ""} placeholder="Add your city" autoComplete="address-level2" onSave={field("location")} />
        </ListGroup>

        <SocialGroup />
      </div>

      {sheet === "name" ? <NameSheet open onClose={() => setSheet(null)} /> : null}
      {sheet === "birthday" ? <BirthdaySheet open onClose={() => setSheet(null)} /> : null}
      {sheet === "phone" ? <PhoneSheet open onClose={() => setSheet(null)} /> : null}
      {sheet === "about" ? <AboutSheet open bio={bio} onClose={() => setSheet(null)} onSaved={setSavedBio} /> : null}
    </div>
  );
}
