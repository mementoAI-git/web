import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useSWR from "swr";
import { ChevronDown, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  getPeople,
  getConnectionSettings,
  PEOPLE_ENDPOINT,
  type Person,
} from "@/api/people";
import { renameConversation, deleteConversation } from "@/api/memory-lifecycle";
import { useStore } from "@/hooks/use-store";
import { useModal } from "@/hooks/use-modal";
import { useVoiceSession } from "@/contexts/voice-session";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { ChatDesignIcon } from "@/components/chat-design-icon";
import { getProfileAvatarUrl } from "@/utility/profile-avatar";
import {
  FormDialog,
  FormDialogContent,
  FormDialogField,
  FormDialogFooter,
  FormDialogInput,
} from "@/components/modal/form-dialog";
import {
  Dialog,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getFetcher } from "@/api/fetcher";
import endpoint from "@/api/endpoint";
import { Spinner } from "@/components/ui/spinner";
import { pillTabClassName, pillTabsListClassName } from "@/components/ui/pill-tabs";
import { cn } from "@/utility";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import GroupManagement from "@/components/modal/settings/beneficiary&group/group";
import { useFeatureFlags } from "@/contexts/feature-flags";
import { useSubscription } from "@/contexts/subscription";
import { UpgradePrompt } from "@/features/pricing/upgrade-prompt";
import { SETTINGS_BENEFICIARIES_SWR_KEY } from "@/components/modal/settings/beneficiary&group/beneficiaries-list-swr-key";
import { ActivationDialog } from "../people/activation-dialog";
import {
  BlockedPeopleDialog,
  ConnectionSettingsDialog,
} from "../people/connection-settings";
import { useDigitalMind } from "@/features/chat/digital-mind";
import { DigitalMindAvatar } from "@/features/chat/digital-mind-avatar";
import { DigitalMindDialog } from "@/features/chat/digital-mind-dialog";
import "../people/people-motion.css";

export function ConnectionSummary({ person }: { person: Person }) {
  const { user } = useStore();
  const { data } = useSWR(
    ["people-settings", user?._id, person.user_id],
    () => getConnectionSettings(person.user_id),
    { refreshInterval: 15000 },
  );
  const relationship = person.relationship || "Connection";
  const count = data
    ? `${data.shared_item_count} ${data.shared_item_count === 1 ? "memory" : "memories"}`
    : "";
  // "Dad" saved under the name Dad needs saying once.
  const repeatsName =
    relationship.trim().toLowerCase() === person.name.trim().toLowerCase();
  return <>{(repeatsName && count ? [count] : [relationship, count]).filter(Boolean).join(" • ")}</>;
}

export function ChatSwitcher({ children }: { children?: ReactNode }) {
  const { user } = useStore();
  const { canUse } = useFeatureFlags();
  const { isProOrAbove } = useSubscription();
  const [limitOpen, setLimitOpen] = useState(false);
  const {
    data: recipientCount,
    error: countError,
    mutate: retryCount,
  } = useSWR<{ data?: { totalDocs?: number; docs?: unknown[] } }>(
    user?._id ? SETTINGS_BENEFICIARIES_SWR_KEY : null,
  );
  const atLimit =
    !isProOrAbove &&
    (recipientCount?.data?.totalDocs ??
      recipientCount?.data?.docs?.length ??
      0) >= 2;
  const { open: openModal, state: externalModals } = useModal();
  const voice = useVoiceSession();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const selected = params.get("person");
  const peopleRequested = params.get("people") === "1";
  const [open, setOpen] = useState(peopleRequested);
  // Voice "show my people" navigates here while chat may already be open.
  useEffect(() => {
    if (peopleRequested) setOpen(true);
  }, [peopleRequested, location.key]);
  const [access, setAccess] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [section, setSection] = useState("people");
  const [removeOnOpen, setRemoveOnOpen] = useState(false);
  const [editing, setEditing] = useState<Person | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const conversationId = user?.primary_conversation_id;
  const mind = useDigitalMind(user?._id);
  const ownerName = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || undefined;

  const handleRename = async () => {
    const trimmed = renameValue.trim();
    if (!trimmed || !conversationId) return;
    setSaving(true);
    try {
      await renameConversation(conversationId, trimmed);
      toast.success("Conversation renamed");
      setRenameOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not rename the conversation");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!conversationId) return;
    setSaving(true);
    try {
      await deleteConversation(conversationId);
      toast.success("Conversation deleted");
      setDeleteOpen(false);
      navigate("/chat/new", { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the conversation");
    } finally {
      setSaving(false);
    }
  };

  const { data, error, isLoading, mutate } = useSWR(
    user?._id ? [PEOPLE_ENDPOINT, user._id] : null,
    getPeople,
    { refreshInterval: 15000 },
  );
  const select = (id?: string) => {
    voice?.end();
    const next = new URLSearchParams(location.search);
    ["person", "people", "voice", "starter", "details"].forEach((key) =>
      next.delete(key),
    );
    if (id) next.set("person", id);
    navigate({
      pathname: location.pathname,
      search: next.size ? `?${next}` : "",
    });
    setOpen(false);
  };
  const edit = (person: Person, remove = false) => {
    setRemoveOnOpen(remove);
    setOpen(false);
    setEditing(person);
  };
  const selectedPerson = data?.connections.find(
    (person) => person.user_id === selected,
  );
  const personalName = mind.name;
  const selectedName = selected
    ? selectedPerson?.name || "Loading Memento…"
    : personalName;
  const rowLayout =
    "flex min-h-[72px] w-full items-center gap-3 rounded-2xl p-3 text-left font-sans";
  const row = `${rowLayout} people-control hover:bg-fill-neutral-weak aria-[current=true]:bg-fill-neutral-weak focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring`;
  const menuTrigger =
    "people-control absolute right-3 top-1/2 size-8 -translate-y-1/2 rounded-full text-icon-neutral-strong";
  return (
    <>
      <Dialog open={open && !externalModals?.length} onOpenChange={setOpen}>
        {children ? (
          <DialogTrigger asChild>{children}</DialogTrigger>
        ) : (
          // Like the app: the avatar centred, the name in a small capsule tucked underneath.
          <div className="flex min-w-0 max-w-full flex-col items-center">
            <button
              type="button"
              data-connection-details={selected || undefined}
              aria-label={selected ? `About ${selectedName}` : "Customize your Memento"}
              onClick={() => {
                if (!selected) {
                  setCustomizeOpen(true);
                  return;
                }
                const next = new URLSearchParams(location.search);
                next.set("details", "1");
                navigate(
                  { pathname: location.pathname, search: `?${next}` },
                  { replace: true },
                );
              }}
              className="people-control rounded-full transition-transform active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {selected ? (
                <UserAvatar
                  alt=""
                  size="lg"
                  userId={selected}
                  name={selectedName}
                  src={selectedPerson?.avatar_url}
                  className="!size-10"
                />
              ) : (
                <DigitalMindAvatar
                  profile={mind}
                  size={40}
                  userId={user?._id}
                  userName={ownerName}
                  userImage={getProfileAvatarUrl(user)}
                />
              )}
            </button>
            <DialogTrigger asChild>
              <button
                type="button"
                aria-label="Change Memento"
                aria-description={`Current Memento: ${selectedName}`}
                className="people-control relative -mt-1 flex max-w-[200px] items-center gap-0.5 rounded-full bg-fill-neutral-weak py-1 pl-3 pr-2 font-inter text-sm font-semibold leading-4 text-text-neutral-strong backdrop-blur-md transition-colors hover:bg-fill-neutral-weaker focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 truncate">{selectedName}</span>
                <ChevronDown className="size-3.5 shrink-0 text-text-neutral-weak" strokeWidth={2.4} aria-hidden />
              </button>
            </DialogTrigger>
          </div>
        )}
        <FormDialogContent
          title="Chat spaces"
          description="Choose the Memento you want to talk with."
          onClose={() => setOpen(false)}
          focusFirstField={false}
          headerClassName="mb-0"
          className="people-dialog solid-fills grid max-h-[85dvh] gap-5 bg-bg-raised"
        >
          {countError && section === "people" && (
            <Button variant="outline" onClick={() => void retryCount()}>
              Retry invitation availability
            </Button>
          )}
          <div>
            {/* Rows reach past the text edge, so avatars line up with the title. */}
            <div className="relative -mx-3">
              <button
                className={row}
                onClick={() => select()}
                aria-current={!selected ? "true" : undefined}
              >
                <DigitalMindAvatar
                  profile={mind}
                  size={48}
                  userId={user?._id}
                  userName={ownerName}
                  userImage={getProfileAvatarUrl(user)}
                />
                <span className="min-w-0 flex-1 pr-8">
                  <span className="block truncate text-base font-medium leading-6">
                    {mind.name}
                  </span>
                  <span className="block text-sm leading-5 text-text-neutral-weaker">
                    Your personal conversation
                  </span>
                </span>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={menuTrigger}
                    aria-label={`${mind.name} options`}
                  >
                    <ChatDesignIcon name="more" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="people-menu z-[130]">
                  <DropdownMenuItem
                    onSelect={() => {
                      setOpen(false);
                      setCustomizeOpen(true);
                    }}
                  >
                    Customize
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      setOpen(false);
                      setAccess(true);
                    }}
                  >
                    Memento access
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      setOpen(false);
                      setBlocked(true);
                    }}
                  >
                    Blocked people
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!conversationId}
                    onSelect={() => {
                      setRenameValue("");
                      setOpen(false);
                      setRenameOpen(true);
                      // Start from the current name when it has one.
                      if (conversationId) {
                        void getFetcher(endpoint.memory.replace(":id", conversationId), undefined as never)
                          .then((res) => {
                            const title = (res?.data as { title?: string } | null)?.title?.trim();
                            if (title) setRenameValue((current) => current || title);
                          })
                          .catch(() => undefined);
                      }
                    }}
                  >
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!conversationId}
                    variant="destructive"
                    onSelect={() => {
                      setOpen(false);
                      setDeleteOpen(true);
                    }}
                  >
                    Delete conversation
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <Tabs
              value={section}
              onValueChange={(value) => setSection(String(value))}
              className="flex-col gap-3 pt-5"
            >
              <div className="flex items-center justify-between gap-3">
                <TabsList
                  className={cn(pillTabsListClassName, "w-auto flex-nowrap gap-2")}
                  aria-label="Connections"
                >
                  <TabsTrigger value="people" className={pillTabClassName}>
                    People
                  </TabsTrigger>
                  <TabsTrigger value="groups" className={pillTabClassName}>
                    Groups
                  </TabsTrigger>
                </TabsList>
                {/* Follows the tab: it adds to the list below. */}
                <Button
                  variant="outline"
                  className="h-8 shrink-0 gap-1 rounded-full border-stroke-neutral-weak bg-transparent pr-3 pl-2.5 text-xs font-medium text-text-neutral-strong hover:bg-fill-neutral-weak"
                  disabled={
                    section === "groups"
                      ? !canUse("group.create")
                      : !canUse("beneficiary.create") ||
                        (!isProOrAbove && !recipientCount)
                  }
                  onClick={() => {
                    if (section === "groups") openModal("add-group");
                    else if (atLimit) setLimitOpen(true);
                    else openModal("add-beneficiary", { mode: "connection" });
                  }}
                >
                  <Plus aria-hidden className="size-3.5" />
                  {section === "groups" ? "Create group" : "Invite people"}
                </Button>
              </div>
              <TabsContent value="people" className="-mx-3 space-y-1">
                {isLoading ? (
                  <p role="status" className="p-3">
                    Loading your people…
                  </p>
                ) : error ? (
                  <Button variant="outline" className="mx-3" onClick={() => void mutate()}>
                    Retry loading people
                  </Button>
                ) : (
                  data?.connections.map((person) => (
                    <div className="relative" key={person.user_id}>
                      <button
                        className={row}
                        onClick={() => select(person.user_id)}
                        aria-current={
                          selected === person.user_id ? "true" : undefined
                        }
                      >
                        <UserAvatar
                          alt=""
                          size="lg"
                          className="data-[size=lg]:size-12"
                          userId={person.user_id}
                          name={person.name}
                          src={person.avatar_url}
                        />
                        <span className="min-w-0 flex-1 pr-8">
                          <span className="block truncate text-base font-medium leading-6">
                            {person.name}
                          </span>
                          <span className="block truncate text-sm leading-5 text-text-neutral-weaker">
                            <ConnectionSummary person={person} />
                          </span>
                          <span className="sr-only">
                            {person.memento_state === "active"
                              ? "Memento active"
                              : person.memento_state === "ready"
                                ? "Ready to activate"
                                : "Memento private"}
                          </span>
                        </span>
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={menuTrigger}
                            aria-label={`Options for ${person.name}`}
                          >
                            <ChatDesignIcon name="more" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="people-menu z-[130]"
                        >
                          <DropdownMenuItem
                            onSelect={() => select(person.user_id)}
                          >
                            Open chat
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => edit(person)}>
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => edit(person, true)}>
                            Remove connection
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))
                )}
                {data?.pending.map((invite) => (
                  <div className="relative" key={invite.invite_id}>
                    <div className={rowLayout}>
                      <UserAvatar
                        alt=""
                        size="lg"
                        className="data-[size=lg]:size-12"
                        email={invite.email}
                        name={invite.name}
                      />
                      <span className="min-w-0 flex-1 pr-8">
                        <span className="block truncate text-base font-medium leading-6">
                          {invite.name}
                        </span>
                        <span className="flex min-w-0 items-center gap-1 text-sm leading-5 text-text-neutral-weaker">
                          <span className="truncate">
                            {invite.relationship || "Connection"}
                          </span>
                          <span aria-hidden="true">•</span>
                          <span className="shrink-0">
                            Pending
                          </span>
                        </span>
                      </span>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={menuTrigger}
                          aria-label={`Options for ${invite.name}`}
                        >
                          <ChatDesignIcon name="more" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="people-menu z-[130]">
                        <DropdownMenuItem
                          onSelect={() =>
                            openModal("resend-invite", {
                              email: invite.email,
                              mode: "connection",
                            })
                          }
                        >
                          Resend invite
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() =>
                            openModal("delete-beneficiary", {
                              id: invite.invite_id,
                              mode: "connection",
                            })
                          }
                        >
                          Cancel invite
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </TabsContent>
              <TabsContent value="groups">
                <GroupManagement compact />
              </TabsContent>
            </Tabs>
          </div>
        </FormDialogContent>
      </Dialog>
      <UpgradePrompt
        feature="beneficiaries"
        variant="modal"
        open={limitOpen}
        onOpenChange={setLimitOpen}
      />
      {access && (
        <ActivationDialog
          onClose={() => {
            setAccess(false);
            setOpen(true);
          }}
        />
      )}
      {blocked && (
        <BlockedPeopleDialog
          onClose={() => {
            setBlocked(false);
            setOpen(true);
          }}
        />
      )}
      {editing && (
        <ConnectionSettingsDialog
          person={editing}
          initialAction={removeOnOpen ? "remove" : undefined}
          onClose={() => {
            setEditing(null);
            setOpen(true);
          }}
        />
      )}
      {customizeOpen && <DigitalMindDialog onClose={() => setCustomizeOpen(false)} />}
      {renameOpen && (
        <FormDialog
          title="Rename conversation"
          description="Give this conversation a new name."
          onClose={() => setRenameOpen(false)}
          busy={saving}
        >
          <form onSubmit={(e) => { e.preventDefault(); void handleRename(); }}>
            <FormDialogField label="Name" htmlFor="rename-conversation">
              <FormDialogInput
                id="rename-conversation"
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                placeholder="Conversation name"
                maxLength={200}
              />
            </FormDialogField>
            <FormDialogFooter
              submitLabel="Rename"
              busyLabel="Renaming"
              busy={saving}
              disabled={!renameValue.trim()}
              onDismiss={() => setRenameOpen(false)}
              neutral
            />
          </form>
        </FormDialog>
      )}
      <AlertDialog open={deleteOpen} onOpenChange={(o) => !saving && setDeleteOpen(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              All messages in this conversation will be permanently removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={saving} onClick={() => void handleDelete()}>
              {saving && <Spinner data-icon="inline-start" />}
              Delete conversation
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
