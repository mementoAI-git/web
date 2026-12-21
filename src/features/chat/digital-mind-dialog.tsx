import { useEffect, useMemo, useState } from "react";
import endpoint from "@/api/endpoint";
import { putFetcher } from "@/api/fetcher";
import { toast } from "sonner";
import {
  FormDialog,
  FormDialogField,
  FormDialogFooter,
  FormDialogInput,
} from "@/components/modal/form-dialog";
import { useStore } from "@/hooks/use-store";
import { getProfileAvatarUrl } from "@/utility/profile-avatar";
import { cn } from "@/utility";
import {
  DEFAULT_DIGITAL_MIND,
  DIGITAL_MIND_COLOURS,
  DIGITAL_MIND_NAME_LIMIT,
  DIGITAL_MIND_SHAPES,
  normalizeDigitalMind,
  saveDigitalMind,
  setDigitalMindAccount,
  syncDigitalMindFromAccount,
  useDigitalMind,
  type DigitalMindStyle,
} from "./digital-mind";
import { DigitalMindAvatar } from "./digital-mind-avatar";
import { syncAiConsentFromAccount } from "./ai-consent";

const STYLES = ["identicon", ...DIGITAL_MIND_SHAPES] as const;
const STYLE_LABELS: Record<DigitalMindStyle, string> = {
  identicon: "Your profile photo",
  star: "Star",
  square: "Square",
  triangle: "Triangle",
  diamond: "Diamond",
};

/** Name and look of your Memento, like the app's Customize your Memento sheet. */
export function DigitalMindDialog({ onClose }: { onClose: () => void }) {
  const { user, setUser } = useStore();
  const userId = user?._id ?? "";
  const saved = useDigitalMind(userId);
  const [draft, setDraft] = useState(() => ({ ...saved, name: saved.name === DEFAULT_DIGITAL_MIND.name ? "" : saved.name }));
  const preview = useMemo(() => normalizeDigitalMind(draft), [draft]);
  const userName = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || undefined;
  const userImage = getProfileAvatarUrl(user);

  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!userId || saving) return;
    setSaving(true);
    try {
      // The account is the source every device reads; a failure keeps the dialog open.
      await putFetcher(endpoint.userDigitalMind, { arg: preview });
      saveDigitalMind(userId, preview);
      setUser?.({ ...user!, digital_mind: preview });
      toast.success("Your Memento is updated");
      onClose();
    } catch {
      setSaving(false);
    }
  };

  const optionRing =
    "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring";

  return (
    <FormDialog
      title="Customize your Memento"
      description="Choose a name, avatar style and colour for your Memento"
      onClose={onClose}
      busy={saving}
      focusFirstField={false}
      className="solid-fills"
    >
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="-my-2 flex h-28 items-center justify-center">
          {/* The photo fills its circle; the shapes carry a margin. Sized to look equal. */}
          <DigitalMindAvatar profile={preview} size={preview.style === "identicon" ? 88 : 112} userId={userId} userName={userName} userImage={userImage} />
        </div>

        <FormDialogField label="Name" htmlFor="digital-mind-name">
          <FormDialogInput
            id="digital-mind-name"
            value={draft.name}
            onChange={(event) => setDraft((value) => ({ ...value, name: event.target.value }))}
            placeholder={DEFAULT_DIGITAL_MIND.name}
            maxLength={DIGITAL_MIND_NAME_LIMIT}
            autoComplete="off"
          />
        </FormDialogField>

        <fieldset>
          <legend className="mb-2 text-sm font-normal text-text-neutral-strong">Avatar style</legend>
          <div className="grid grid-cols-5 gap-2">
            {STYLES.map((style) => {
              const checked = draft.style === style;
              return (
                <label
                  key={style}
                  title={STYLE_LABELS[style]}
                  className={cn(
                    "flex aspect-square cursor-pointer items-center justify-center rounded-2xl border motion-safe:transition-colors motion-safe:duration-150",
                    checked
                      ? "border-text-neutral-strong bg-fill-neutral-weak ring-1 ring-inset ring-text-neutral-strong"
                      : "border-stroke-neutral-weak bg-fill-neutral-weaker hover:bg-fill-neutral-weak",
                    optionRing,
                  )}
                >
                  <input
                    type="radio"
                    name="digital-mind-style"
                    value={style}
                    checked={checked}
                    onChange={() => setDraft((value) => ({ ...value, style }))}
                    aria-label={STYLE_LABELS[style]}
                    className="sr-only"
                  />
                  <DigitalMindAvatar
                    profile={{ ...preview, style }}
                    // The shapes carry their own margin, so they're drawn larger to match the photo.
                    size={style === "identicon" ? 36 : 48}
                    userId={userId}
                    userName={userName}
                    userImage={userImage}
                  />
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* A profile photo has its own colours, so there is nothing to pick for it. */}
        <fieldset
          disabled={draft.style === "identicon"}
          className="disabled:opacity-40 motion-safe:transition-opacity motion-safe:duration-150"
        >
          <legend className="mb-2 text-sm font-normal text-text-neutral-strong">Colour</legend>
          {/* Same five columns as the styles, so each colour sits under a tile. */}
          <div className="grid grid-cols-5 justify-items-center gap-2">
            {DIGITAL_MIND_COLOURS.map((colour) => {
              const checked = draft.colour === colour.id;
              return (
                <label
                  key={colour.id}
                  title={colour.label}
                  className={cn(
                    "flex size-11 items-center justify-center rounded-full border-2",
                    draft.style === "identicon" ? "cursor-default" : "cursor-pointer",
                    checked && draft.style !== "identicon" ? "border-text-neutral-strong" : "border-transparent",
                    optionRing,
                  )}
                >
                  <input
                    type="radio"
                    name="digital-mind-colour"
                    value={colour.id}
                    checked={checked}
                    onChange={() => setDraft((value) => ({ ...value, colour: colour.id }))}
                    aria-label={`${colour.label} avatar colour`}
                    className="sr-only"
                  />
                  <span aria-hidden className="size-8 rounded-full" style={{ backgroundColor: colour.fill }} />
                </label>
              );
            })}
          </div>
        </fieldset>

        <FormDialogFooter submitLabel="Save" busyLabel="Saving" busy={saving} disabled={!userId} onDismiss={onClose} submitClassName="px-7" />
      </form>
    </FormDialog>
  );
}

/** Tells AI requests which account's Memento name to send. Mounted once in the dashboard layout. */
export function DigitalMindAccountSync() {
  const { user } = useStore();
  // Idempotent and needed before the first chat request, so it runs during render.
  setDigitalMindAccount(user?._id);
  // What the account holds (set on the phone or another browser) wins over this browser's copy.
  useEffect(() => {
    syncDigitalMindFromAccount(user?._id, user?.digital_mind);
    syncAiConsentFromAccount(user?._id, user?.ai_consent);
  }, [user?._id, user?.digital_mind, user?.ai_consent]);
  return null;
}
