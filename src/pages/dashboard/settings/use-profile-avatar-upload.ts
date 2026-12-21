import { type ChangeEvent, useCallback, useSyncExternalStore } from "react";
import { useStore } from "@/hooks/use-store";
import { getProfileAvatarUrl } from "@/utility/profile-avatar";
import { readAvatarUpload, subscribeAvatarUpload, uploadAvatar } from "./profile-avatar-upload";

/** The profile photo as it should look now, including an upload started before leaving this page. */
export function useProfileAvatarUpload() {
  const { user } = useStore();
  const avatarUrl = getProfileAvatarUrl(user);
  const userId = user?._id;
  const latest = useSyncExternalStore(subscribeAvatarUpload, readAvatarUpload);
  const upload = latest?.userId === userId ? latest : null;
  // Once the profile brings a different photo, that one wins.
  const showPreview = upload?.preview && (upload.busy || upload.replacing === avatarUrl);

  const handleUpload = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) await uploadAvatar(file, { userId, replacing: avatarUrl });
    },
    [userId, avatarUrl],
  );

  return {
    previewImage: showPreview ? upload.preview : avatarUrl,
    isMutating: upload?.busy ?? false,
    handleUpload,
  };
}
