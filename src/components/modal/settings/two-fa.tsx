import { useState } from "react";
import Spinner from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { useStore } from "@/hooks/use-store";
import { useModal } from "@/hooks/use-modal";
import { toast } from "sonner";
import useFetcher from "@/hooks/use-fetcher";
import endpoint from "@/api/endpoint";
import { mutate } from "swr";
import { cn } from "@/utility";
import {
  FormDialog,
  FormDialogField,
  FormDialogFooter,
  FormDialogInput,
} from "@/components/modal/form-dialog";

export default function TwoFactorAuthenticator() {
  const { push } = useModal();
  const { user, hydrated } = useStore();
  const { trigger: setup2FA, isMutating: enabling } = useFetcher(endpoint.setup2FA, "get");
  const { trigger: disable2FA } = useFetcher(endpoint.disable2FA, "delete");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSetup2FA = async () => {
    const result = await setup2FA();
    if (result?.success) {
      push?.("setup2fa", result?.data);
    }
  };

  const isReady = hydrated && Boolean(user);
  const isEnabled = user?.two_factor?.enabled;
  const hasPassword = user?.has_password === true;

  return (
    <div className="flex flex-col gap-2">
      <div className="settings-row min-h-9 flex-wrap">
        <div className="flex min-w-0 items-center gap-1.5 text-sm text-text-neutral-strong">
          Two-factor authentication
          {isReady ? (
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                isEnabled
                  ? "bg-fill-success-weak text-text-success-strong"
                  : "bg-fill-error-weak text-text-error-strong",
              )}
            >
              {isEnabled ? "On" : "Off"}
            </span>
          ) : null}
        </div>
        {!isReady ? null : isEnabled ? (
          <Button
            type="button"
            variant="ghost"
            className="settings-pill h-9 px-4"
            onClick={() => setConfirmOpen(true)}
          >
            Turn off 2FA
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            className="settings-pill h-9 px-4"
            disabled={enabling}
            onClick={handleSetup2FA}
          >
            Set up authenticator
            {enabling ? <Spinner loading className="!size-4" /> : null}
          </Button>
        )}
      </div>
      {isReady ? (
        <p className="text-sm text-text-neutral-weak">
          {isEnabled
            ? "You’ll enter a code from your authenticator app when you sign in on a new device."
            : "Add a verification step each time you try to sign in on a new device."}
        </p>
      ) : null}
      {confirmOpen ? (
        <Disable2FADialog
          hasPassword={hasPassword}
          onDisable={disable2FA}
          onClose={() => setConfirmOpen(false)}
        />
      ) : null}
    </div>
  );
}

function Disable2FADialog({
  hasPassword,
  onDisable,
  onClose,
}: {
  hasPassword: boolean;
  onDisable: (arg: { code?: string; password?: string }) => Promise<unknown>;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"code" | "password">("code");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = value.trim();
    if (mode === "code" && !/^\d{6}$/.test(trimmed)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    if (mode === "password" && !trimmed) {
      setError("Enter your account password.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const arg = mode === "code" ? { code: trimmed } : { password: trimmed };
      await onDisable(arg);
      mutate(endpoint.profile);
      toast.success("2FA disabled successfully");
      onClose();
    } catch (err: unknown) {
      const message =
        (err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : null) ?? "Something went wrong. Please try again.";
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setMode((m) => (m === "code" ? "password" : "code"));
    setValue("");
    setError("");
  };

  return (
    <FormDialog
      title="Turn off 2FA"
      description="Confirm your identity to turn off two-factor authentication."
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={handleSubmit}>
        {mode === "code" ? (
          <FormDialogField
            label="Authenticator code"
            htmlFor="disable-2fa-code"
            error={error}
          >
            <FormDialogInput
              id="disable-2fa-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={value}
              onChange={(e) => {
                setValue(e.target.value.replace(/\D/g, "").slice(0, 6));
                setError("");
              }}
            />
          </FormDialogField>
        ) : (
          <FormDialogField
            label="Account password"
            htmlFor="disable-2fa-password"
            error={error}
          >
            <FormDialogInput
              id="disable-2fa-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError("");
              }}
            />
          </FormDialogField>
        )}
        {hasPassword ? (
          <button
            type="button"
            className="mt-2 text-sm text-text-neutral-weaker hover:text-text-neutral-strong"
            onClick={switchMode}
          >
            {mode === "code"
              ? "Use your password instead"
              : "Use your authenticator code instead"}
          </button>
        ) : null}
        <FormDialogFooter
          submitLabel="Turn off 2FA"
          busyLabel="Turning off"
          busy={busy}
          disabled={!value.trim()}
          onDismiss={onClose}
          destructive
        />
      </form>
    </FormDialog>
  );
}
