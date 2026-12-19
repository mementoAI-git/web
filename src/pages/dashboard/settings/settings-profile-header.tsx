import { useMemo } from "react";
import dayjs from "dayjs";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import endpoint from "@/api/endpoint";
import useFetcher from "@/hooks/use-fetcher";
import { useStore } from "@/hooks/use-store";
import { UserAvatar } from "@/components/user-avatar";
import { getProfileAvatarUrl } from "@/utility/profile-avatar";
const actionClass =
  "inline-flex h-8 items-center justify-center rounded-md bg-fill-neutral-weak px-3 font-inter text-sm text-text-neutral-strong transition-colors hover:bg-fill-neutral-weak/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong";

export function SettingsProfileHeader() {
  const { user } = useStore();
  const { trigger: publishProfile, isMutating: sharing } = useFetcher(
    endpoint.shareProfile,
  );
  const rawDisplayName = [user?.first_name, user?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  const displayName = rawDisplayName || user?.nickname?.trim() || "Your name";
  const memberSince = useMemo(
    () => (user?.created_at ? dayjs(user.created_at).format("MMM YYYY") : null),
    [user?.created_at],
  );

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
    // As in the app: a centred photo, name and join date. It opens Profile,
    // where the photo is changed.
    <header className="flex w-full flex-col items-center">
      <Link
        to="/settings/general"
        className="group flex flex-col items-center gap-3 rounded-2xl px-4 py-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
        aria-label={`${displayName}. Open Profile`}
      >
        <span className="block size-24 overflow-hidden rounded-full">
          <UserAvatar
            alt=""
            src={getProfileAvatarUrl(user) || undefined}
            name={rawDisplayName || undefined}
            email={user?.email}
            userId={user?._id}
            size="lg"
            className="!size-full !rounded-full"
          />
        </span>
        <span className="flex flex-col items-center gap-1">
          <span className="break-words font-inter text-2xl font-bold text-text-neutral-strong group-hover:underline group-hover:underline-offset-4">
            {displayName}
          </span>
          {memberSince ? (
            <span className="font-inter text-sm text-text-neutral-weak">Joined {memberSince}</span>
          ) : null}
        </span>
      </Link>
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
