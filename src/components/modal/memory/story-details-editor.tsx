import { useState } from "react";
import { toast } from "sonner";
import { mutate } from "swr";
import endpoint from "@/api/endpoint";
import { putFetcher } from "@/api/fetcher";
import { FormDialog, FormDialogFooter } from "@/components/modal/form-dialog";
import { useModal } from "@/hooks/use-modal";
import type { IMemory } from "@/utility/interface";
import { AccessField } from "./create/access-field";
import { TagsField } from "./create/tags-field";
import { buildStoryUpdatePayload, createStoryEditDraft } from "./story-edit-state";

/**
 * The story menu's Edit details, as in the mobile app's Story details sheet:
 * who can see the story and its tags. Save keeps both; Cancel discards.
 */
export default function StoryDetailsEditor({ data }: { data: { memory: IMemory } }) {
  const { memory } = data;
  const { close } = useModal();
  const [draft, setDraft] = useState(() => createStoryEditDraft(memory));
  const [saving, setSaving] = useState(false);
  const payload = buildStoryUpdatePayload(memory, draft);
  const changed = Object.keys(payload).length > 0;
  const handleClose = () => close?.("story-details");

  const save = async () => {
    if (!changed) return handleClose();
    setSaving(true);
    const key = `${endpoint.memories}/${memory._id}`;
    try {
      const response = await putFetcher(key, { arg: payload });
      if (!response?.success) throw new Error(response?.message);
      await mutate(key);
      void mutate((cacheKey) => typeof cacheKey === "string" && cacheKey.startsWith(endpoint.memories));
      toast.success("Story updated");
      handleClose();
    } catch (error) {
      toast.error((error as Error)?.message || "We couldn’t save these details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog
      title="Story details"
      description="Choose who can see this story and how it’s tagged."
      onClose={handleClose}
      busy={saving}
    >
      <div className="flex flex-col gap-6">
        <AccessField
          value={draft.access}
          onChange={(access) => setDraft((current) => ({ ...current, access }))}
          shareAudience={draft.visibility}
          onShareAudienceChange={(visibility) => setDraft((current) => ({ ...current, visibility }))}
          variant="panel"
          dismissOnEscape
        />
        <TagsField
          tags={draft.tags}
          setTags={(next) =>
            setDraft((current) => ({
              ...current,
              tags: typeof next === "function" ? next(current.tags) : next,
            }))
          }
          title={memory.title ?? ""}
          body={memory.body ?? ""}
          variant="panel"
        />
        <FormDialogFooter
          submitLabel="Save"
          busyLabel="Saving…"
          busy={saving}
          onDismiss={handleClose}
          onSubmit={() => void save()}
        />
      </div>
    </FormDialog>
  );
}
