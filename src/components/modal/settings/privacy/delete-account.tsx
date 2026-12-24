import { useId, useRef, useState } from "react";
import endpoint from "@/api/endpoint";
import useFetcher from "@/hooks/use-fetcher";
import { useLogout } from "@/hooks/use-logout";
import { useStore } from "@/hooks/use-store";
import { reportFetcherError } from "@/api/report-fetcher-error";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Select, SelectItem, SelectValue } from "@/components/ui/select";
import Spinner from "@/components/spinner";
import {
  FormDialogContent,
  FormDialogField,
  FormDialogInput,
  FormDialogSelectContent,
  FormDialogSelectTrigger,
  FormDialogTextarea,
} from "@/components/modal/form-dialog";
import { useSubscriptionSummary } from "@/features/pricing/use-subscription-summary";
import {
  buildDeleteAccountPayload,
  DELETE_CONFIRMATION_WORD,
  DELETION_REASONS,
  isDeletionConfirmed,
  maskEmail,
  type DeletionReason,
} from "@/features/account-deletion/deletion";
import { cn } from "@/utility";

type Step = "overview" | "confirm";

const TITLES: Record<Step, string> = {
  overview: "Delete my account",
  confirm: "One final step",
};

const button = "h-10 rounded-full px-5 text-[15px] font-semibold";
// A quiet tint of the text colour, so Cancel reads as secondary in every theme.
const cancelButton = cn(
  button,
  "bg-[color-mix(in_srgb,var(--text-neutral-strong)_8%,transparent)] text-text-neutral-strong hover:bg-[color-mix(in_srgb,var(--text-neutral-strong)_14%,transparent)]",
);
const destructiveButton = cn(button, "bg-[color:var(--fill-error-solid)] hover:bg-[color:var(--fill-error-solid)]/90");

/**
 * Delete my account in two short steps: what happens and why you're leaving, then type DELETE to
 * confirm (matches mobile's flow).
 */
export default function DeleteAccount({ close, open }: { close: () => void; open: boolean }) {
  const returnFocusRef = useRef(document.activeElement as HTMLElement | null);
  const { trigger: deleteAccount } = useFetcher(endpoint.deleteAccount, "delete");
  const { logout } = useLogout();
  const { user } = useStore();
  const { summary } = useSubscriptionSummary();
  const isPro = summary?.tier === "pro" || summary?.tier === "legacy";
  const ids = useId();

  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<Step>("overview");
  const [reason, setReason] = useState<DeletionReason | null>(null);
  const [details, setDetails] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [exportData, setExportData] = useState(false);
  const confirmed = isDeletionConfirmed(confirmation);

  const handleClose = () => {
    if (pending.current) return;
    close();
  };

  const handleDelete = async () => {
    if (pending.current || !confirmed) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await deleteAccount(
        buildDeleteAccountPayload({ reason, details: reason === "other" ? details : "", exportData }),
      );
      if (!result?.success) throw new Error(result?.message || "Couldn’t delete your account. Please retry.");
      // Deletion has already revoked access; don't issue another authenticated logout request.
      await logout({ localOnly: true });
    } catch (error) {
      reportFetcherError(error, "Couldn’t delete your account. Please retry.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={next => { if (!next) handleClose(); }}>
      <FormDialogContent
        title={TITLES[step]}
        description="Delete your Memento account"
        onClose={handleClose}
        busy={busy}
        focusFirstField={step === "confirm"}
        onCloseAutoFocus={event => {
          event.preventDefault();
          if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
        }}
      >
        {step === "overview" ? (
          <div className="flex flex-col gap-5">
            <p className="text-[15px] leading-[22px] text-text-neutral-weak">
              You’ll be logged out right away. Log in within <strong className="font-semibold text-text-neutral-strong">14 days</strong> to
              restore your account; after that, your data is permanently deleted.
              {isPro ? (
                <>
                  {" "}
                  <strong className="font-semibold text-text-neutral-strong">Your Pro plan benefits end immediately.</strong>
                </>
              ) : null}
            </p>
            <FormDialogField label="Why are you leaving? (optional)" htmlFor={`${ids}-reason`}>
              <Select value={reason ?? ""} onValueChange={value => setReason(value as DeletionReason)}>
                <FormDialogSelectTrigger id={`${ids}-reason`}>
                  <SelectValue placeholder="Choose a reason" />
                </FormDialogSelectTrigger>
                <FormDialogSelectContent>
                  {DELETION_REASONS.map(item => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </FormDialogSelectContent>
              </Select>
            </FormDialogField>
            {reason === "other" ? (
              <FormDialogField label="Tell us more" htmlFor={`${ids}-details`}>
                <FormDialogTextarea
                  id={`${ids}-details`}
                  value={details}
                  maxLength={1000}
                  onChange={event => setDetails(event.target.value)}
                  placeholder="What could we have done better?"
                  className="min-h-20"
                />
              </FormDialogField>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" className={cancelButton} onClick={close}>
                Cancel
              </Button>
              <Button variant="destructive" className={destructiveButton} onClick={() => setStep("confirm")}>
                Continue
              </Button>
            </div>
          </div>
        ) : null}

        {step === "confirm" ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={event => {
              event.preventDefault();
              void handleDelete();
            }}
          >
            <FormDialogField label={`Type “${DELETE_CONFIRMATION_WORD}” to confirm`} htmlFor={`${ids}-confirm`}>
              <FormDialogInput
                id={`${ids}-confirm`}
                value={confirmation}
                onChange={event => setConfirmation(event.target.value)}
                placeholder={DELETE_CONFIRMATION_WORD}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                disabled={busy}
              />
            </FormDialogField>
            <label className="flex cursor-pointer items-center gap-3 text-[15px] text-text-neutral-strong">
              <Checkbox
                checked={exportData}
                onCheckedChange={value => setExportData(value === true)}
                disabled={busy}
                className="size-5"
              />
              Email me a copy of my data{user?.email ? ` (${maskEmail(user.email)})` : ""}
            </label>
            <div className="mt-1 flex justify-end gap-2">
              <Button type="button" variant="ghost" className={cancelButton} disabled={busy} onClick={close}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" className={destructiveButton} disabled={!confirmed || busy}>
                {busy ? (
                  <>
                    <Spinner className="!size-4" loading /> Deleting…
                  </>
                ) : (
                  "Delete account"
                )}
              </Button>
            </div>
          </form>
        ) : null}
      </FormDialogContent>
    </Dialog>
  );
}
