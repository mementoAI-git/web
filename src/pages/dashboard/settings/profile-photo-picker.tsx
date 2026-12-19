import { Camera } from "lucide-react";
import Spinner from "@/components/spinner";
import { UserAvatar } from "@/components/user-avatar";
import { useStore } from "@/hooks/use-store";
import { isEmpty } from "@/utility";
import { useProfileAvatarUpload } from "./use-profile-avatar-upload";

const INPUT_ID = "settings-profile-photo-input";

/** The photo at the top of Profile, as in the app. Click it to change it. */
export function ProfilePhotoPicker() {
  const { user } = useStore();
  const { previewImage, isMutating, handleUpload } = useProfileAvatarUpload();
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim();

  return (
    <div className="flex justify-center">
      <label
        htmlFor={INPUT_ID}
        className="relative block size-[100px] cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-stroke-neutral-strong focus-within:ring-offset-2"
        title="Change profile photo"
      >
        <span className="block size-full overflow-hidden rounded-full">
          <UserAvatar
            alt=""
            src={!isEmpty(previewImage) ? previewImage : undefined}
            name={name || undefined}
            email={user?.email}
            userId={user?._id}
            size="lg"
            className="!size-full !rounded-full"
          />
        </span>
        <span className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full border-2 border-bg-neutral-solid bg-fill-neutral-strong text-text-inverse-strong">
          <Camera className="size-4" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="sr-only">Change profile photo</span>
        <input
          id={INPUT_ID}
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
    </div>
  );
}
