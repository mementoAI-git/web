import { Check } from "lucide-react";
import streakFlame from "@/assets/image/streak-flame.webp";
import { FormDialog, FormDialogFooter } from "@/components/modal/form-dialog";

const UNLOCKED = ["More voice mode time", "Bigger storage (10 GB)"];

/** The mobile app's Pro celebration, shown once a Pro checkout is confirmed. */
export function ProWelcomeDialog({ onClose }: { onClose: () => void }) {
  return (
    <FormDialog
      title="Welcome to Memento Pro"
      description="Your archive is fully unlocked. Here’s what’s new for you."
      onClose={onClose}
    >
      <div className="flex flex-col gap-5">
        <img src={streakFlame} alt="" aria-hidden className="mx-auto size-24 object-contain" />
        <ul aria-label="What’s new" className="flex flex-col gap-3 rounded-2xl bg-fill-neutral-weak p-4">
          {UNLOCKED.map((feature) => (
            <li key={feature} className="flex items-center gap-3 font-inter text-sm font-medium text-text-neutral-strong">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-fill-brand-weak text-text-brand-strong">
                <Check className="size-3.5" strokeWidth={2.4} aria-hidden />
              </span>
              {feature}
            </li>
          ))}
        </ul>
        <FormDialogFooter submitLabel="Continue" busyLabel="Continue" dismissLabel={null} onDismiss={onClose} onSubmit={onClose} />
      </div>
    </FormDialog>
  );
}
