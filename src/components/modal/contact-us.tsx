import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  FormDialog,
  FormDialogField,
  FormDialogFooter,
  FormDialogTextarea,
} from "@/components/modal/form-dialog";
import { useModal } from "@/hooks/use-modal";
import { useStore } from "@/hooks/use-store";
import { CONTACT_ENDPOINT, SUPPORT_EMAIL } from "@/utility/community-links";

const MAX_MESSAGE = 5000;

/**
 * Contact us, inside the app: the website's contact form, sent to the same place.
 * The account already knows who is writing, so only the message is asked for.
 */
export function ContactUs() {
  const id = useId();
  const { close } = useModal();
  const { user } = useStore();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const email = user?.email ?? "";
  const name =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
    user?.nickname?.trim() ||
    email;

  const onClose = () => close("contact-us");

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const text = message.trim();
    if (!text) {
      setError("Please write a message.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message: text }),
        signal: AbortSignal.timeout(20000),
      });
      const result = (await response.json().catch(() => null)) as { ok?: boolean } | null;
      if (!response.ok || result?.ok !== true) throw new Error("Delivery not confirmed");
      toast.success("Message sent. We’ll reply by email.");
      close("contact-us", { force: true });
    } catch {
      // Keep the draft so nothing is lost.
      toast.error(`We couldn’t send your message. Try again, or email ${SUPPORT_EMAIL}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormDialog
      title="Contact us"
      description="Send the Memento team a message. We reply by email."
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <FormDialogField label="How can we help?" htmlFor={`${id}-message`} error={error}>
          <FormDialogTextarea
            id={`${id}-message`}
            name="message"
            value={message}
            maxLength={MAX_MESSAGE}
            readOnly={busy}
            onChange={(event) => {
              setMessage(event.target.value);
              if (error) setError(null);
            }}
            placeholder="A question, a problem, an idea…"
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-reply${error ? ` ${id}-message-error` : ""}`}
            className="min-h-32"
          />
        </FormDialogField>
        <p id={`${id}-reply`} className="-mt-2 text-[13px] leading-5 text-text-neutral-weak">
          {email ? <>We’ll reply to {email}. </> : null}
          Prefer email?{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="text-text-neutral-strong underline underline-offset-2"
          >
            {SUPPORT_EMAIL}
          </a>
        </p>
        <FormDialogFooter
          submitLabel="Send message"
          busyLabel="Sending…"
          busy={busy}
          onDismiss={onClose}
        />
      </form>
    </FormDialog>
  );
}
