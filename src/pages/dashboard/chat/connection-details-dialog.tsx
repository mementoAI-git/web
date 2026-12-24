import { Pencil, Phone, UserMinus, X, type LucideIcon } from "lucide-react";
import type { Person } from "@/api/people";
import { FormDialogContent } from "@/components/modal/form-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle } from "@/components/ui/dialog";
import { UserAvatar } from "@/components/user-avatar";
import { cn } from "@/utility";
import { ConnectionSummary } from "./chat-switcher";

function ActionRow({
  icon: Icon,
  label,
  destructive = false,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  destructive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "people-control flex h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-base font-medium text-text-neutral-strong hover:bg-fill-neutral-weak focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring",
        destructive && "text-text-error-strong",
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
      {label}
    </button>
  );
}

/** Who this chat is with, what you can do, and who sees what you write. */
export function ConnectionDetailsDialog({
  person,
  onClose,
  onCloseAutoFocus,
  onStartVoice,
  onEdit,
  onRemove,
}: {
  person: Person;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
  /** Left out while the Memento can't be called. */
  onStartVoice?: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <FormDialogContent
        className="people-dialog solid-fills max-h-[85dvh] gap-0"
        description={
          person.memento_state === "active"
            ? "Memento active"
            : person.memento_state === "ready"
              ? "Memento ready to activate"
              : "Memento private"
        }
        focusFirstField={false}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <div className="flex items-center gap-3">
          <UserAvatar
            alt=""
            userId={person.user_id}
            name={person.name}
            src={person.avatar_url}
            size="lg"
            className="!size-14 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate font-rounded text-xl leading-7 font-semibold text-text-neutral-strong">
              {person.name}
            </DialogTitle>
            <p className="truncate text-sm leading-5 text-text-neutral-weak">
              <ConnectionSummary person={person} />
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close"
            className="shrink-0 rounded-full bg-fill-neutral-weak text-icon-neutral-strong"
            onClick={onClose}
          >
            <X aria-hidden />
          </Button>
        </div>
        {/* Rows reach past the text edge, so icons line up with the avatar. */}
        <div className="-mx-3 mt-5">
          {onStartVoice && (
            <ActionRow icon={Phone} label="Start voice conversation" onClick={onStartVoice} />
          )}
          <ActionRow icon={Pencil} label="Edit connection" onClick={onEdit} />
          <ActionRow icon={UserMinus} label="Remove connection" destructive onClick={onRemove} />
        </div>
        <p className="mt-4 border-t border-stroke-neutral-weak pt-4 text-sm leading-5 text-pretty text-text-neutral-weak">
          {person.name} can see the messages and attachments you add here. AI
          replies and your older private conversations stay private to you.
          Their Memento uses only approved context and shared memories.
        </p>
      </FormDialogContent>
    </Dialog>
  );
}
