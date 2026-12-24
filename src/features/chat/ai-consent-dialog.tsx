import { useEffect, useRef, useState } from "react";
import { FormDialog, FormDialogFooter } from "@/components/modal/form-dialog";
import { PRIVACY_URL } from "@/utility/legal-links";
import { registerAiConsentPresenter, type AiConsentPromptHandlers } from "./ai-consent";

/**
 * One-time disclosure before the first chat message or voice call: what is
 * sent, to whom, and how it is used. Closing without a choice counts as Not now.
 */
export function AiConsentDialogHost() {
  const [handlers, setHandlers] = useState<AiConsentPromptHandlers | null>(null);
  const handlersRef = useRef<AiConsentPromptHandlers | null>(null);

  useEffect(
    () =>
      registerAiConsentPresenter((next) => {
        // A second request while one is open would already share the pending answer.
        handlersRef.current?.onDecline();
        handlersRef.current = next;
        setHandlers(next);
        return true;
      }),
    [],
  );

  useEffect(
    () => () => {
      handlersRef.current?.onDecline();
      handlersRef.current = null;
    },
    [],
  );

  if (!handlers) return null;

  const finish = (agreed: boolean) => {
    const current = handlersRef.current;
    handlersRef.current = null;
    setHandlers(null);
    if (agreed) current?.onAgree();
    else current?.onDecline();
  };

  return (
    <FormDialog
      title="Before you talk with Memento"
      description="How Memento uses an AI service to reply to you"
      onClose={() => finish(false)}
    >
      <div className="flex flex-col gap-4 text-base leading-6 text-text-neutral-weak">
        <p>
          To reply, Memento sends your messages, your voice and the memories relevant to the conversation to
          Google’s Gemini AI service.
        </p>
        <p>
          Gemini processes them only to generate Memento’s responses. Under Google’s API terms, it does not use them
          to train its models.
        </p>
        <p>
          You can read more in our{" "}
          <a
            href={PRIVACY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-text-neutral-strong underline"
          >
            Privacy Policy
          </a>
          .
        </p>
      </div>
      <div className="mt-6">
        <FormDialogFooter
          submitLabel="Agree and continue"
          busyLabel="Agree and continue"
          dismissLabel="Not now"
          onDismiss={() => finish(false)}
          onSubmit={() => finish(true)}
        />
      </div>
    </FormDialog>
  );
}
