import { Camera, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import Spinner from "@/components/spinner";
import { isEmpty } from "@/utility";
import endpoint from "@/api/endpoint";
import useFetcher from "@/hooks/use-fetcher";
import { useStore } from "@/hooks/use-store";
import { SearchIcon } from "@/components/icons";
import { useModal } from "@/hooks/use-modal";
import { UserAvatar } from "@/components/user-avatar";
import { useProfileAvatarUpload } from "./use-profile-avatar-upload";

const AVATAR_INPUT_ID = "settings-profile-avatar-input";
const actionClass =
  "inline-flex h-8 items-center justify-center rounded-md bg-fill-neutral-weak px-3 font-inter text-sm text-text-neutral-strong transition-colors hover:bg-fill-neutral-weak/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong";

export function SettingsProfileHeader() {
  const { user } = useStore();
  const { open } = useModal();
  const { trigger: publishProfile, isMutating: sharing } = useFetcher(
    endpoint.shareProfile,
  );
  const { previewImage, isMutating, handleUpload } = useProfileAvatarUpload();
  const rawDisplayName = [user?.first_name, user?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  const displayName = rawDisplayName || user?.nickname?.trim() || "Your name";

  const shareProfile = async () => {
    try {
      const result = await publishProfile({});
      const token = (result?.data as { token?: string } | undefined)?.token;
      if (
        !result?.success ||
        !token ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          token,
        )
      ) {
        toast.error("Could not create your profile link. Please try again.");
        return;
      }
      const url = new URL(`/profile/${token}`, window.location.origin).href;
      if (navigator.share) {
        try {
          await navigator.share({
            title: `${displayName} on Memento`,
            text: "View my Memento profile",
            url,
          });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError")
            return;
          // Browser share can lose gesture permission while preparing the link.
        }
      }
      await navigator.clipboard.writeText(url);
      toast.success("Profile link copied");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error("Could not share profile. Please try again.");
    }
  };

  return (
    // Photo, name and email in one row, with search at the end. Click the photo
    // to change it; the name opens Profile.
    <header className="flex w-full items-center gap-4">
      <label
        htmlFor={AVATAR_INPUT_ID}
        className="group/photo relative block size-14 shrink-0 cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-stroke-neutral-strong focus-within:ring-offset-2"
        title="Change profile photo"
      >
        <span className="block size-full overflow-hidden rounded-full">
          <UserAvatar
            alt="Profile"
            src={!isEmpty(previewImage) ? previewImage : undefined}
            name={rawDisplayName || undefined}
            email={user?.email}
            userId={user?._id}
            size="lg"
            className="!size-full !rounded-full"
          />
        </span>
        {/* Touch screens have no hover, so the camera always shows there. */}
        <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border-2 border-bg-neutral-solid bg-fill-neutral-strong text-text-inverse-strong transition-opacity group-focus-within/photo:opacity-100 group-hover/photo:opacity-100 motion-reduce:transition-none [@media(hover:hover)]:opacity-0">
          <Camera className="size-3" strokeWidth={2} aria-hidden />
        </span>
        <span className="sr-only">Change profile photo</span>
        <input
          id={AVATAR_INPUT_ID}
          type="file"
          accept="image/*"
          name="file"
          className="sr-only"
          disabled={isMutating}
          aria-busy={isMutating}
          onChange={handleUpload}
        />
        {isMutating ? (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-fill-neutral-strong/25">
            <Spinner loading className="!mr-0 !size-5 text-text-neutral-strong" />
          </span>
        ) : null}
      </label>
      <Link
        to="/settings/general"
        className="group flex min-w-0 flex-1 flex-col rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
        aria-label={`${displayName}. Open Profile`}
      >
        <span className="truncate font-inter text-2xl font-normal leading-8 text-text-neutral-strong group-hover:underline group-hover:underline-offset-4">
          {displayName}
        </span>
        {user?.email ? (
          <span className="truncate font-inter text-sm text-text-neutral-weak">{user.email}</span>
        ) : null}
      </Link>
      <button
        type="button"
        aria-label="Search"
        title="Search"
        onClick={() => open?.("search-memory")}
        className="settings-round-button"
      >
        <SearchIcon className="size-5" aria-hidden />
      </button>
      <div className="hidden">
        <button
          type="button"
          className={`${actionClass} gap-2 !hidden`}
          hidden
          disabled={sharing}
          onClick={() => void shareProfile()}
        >
          <Share2 className="size-4" aria-hidden />
          {sharing ? "Preparing…" : "Share"}
        </button>
      </div>
    </header>
  );
}
