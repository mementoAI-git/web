import { DeletePromptModal } from "../delete-prompt-modal";

interface DeleteMemoryAttachmentProps {
  loading?: boolean;
  open?: boolean;
  close: () => void;
  onDelete: () => void;
}

export default function DeleteMemoryAttachment({
  loading = false,
  open = false,
  close,
  onDelete,
}: DeleteMemoryAttachmentProps) {
  return (
    <div role="alertdialog" aria-modal="true" aria-label="Delete this file?" className={`modal-overlay z-[100] bg-overlay-backdrop ${open ? "flex" : "hidden"}`} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <DeletePromptModal
        onClose={close}
        title="Delete this file?"
        description="It’s removed for good. This can’t be undone."
        confirmLabel="Delete"
        onConfirm={onDelete}
        loading={loading}
      />
    </div>
  );
}
