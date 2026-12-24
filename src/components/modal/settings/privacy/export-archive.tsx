import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import endpoint from "@/api/endpoint";
import { getFetcher, postFetcher } from "@/api/fetcher";
import { FormDialog, FormDialogFooter } from "@/components/modal/form-dialog";

type ExportStatus = "pending" | "processing" | "complete" | "failed" | "expired";

interface ArchiveExportStatus {
  id: string;
  status: ExportStatus;
  progress?: {
    stories_total: number;
    stories_exported: number;
    capsules_total: number;
    capsules_exported: number;
    attachments_total: number;
    attachments_exported: number;
  };
  warnings: string[];
  error?: string | null;
}

const POLL_INTERVAL_MS = 2000;
const POLL_ATTEMPTS = 120;
const STATUS_LABELS: Record<ExportStatus, string> = {
  pending: "Queued",
  processing: "Preparing",
  complete: "Ready",
  failed: "Failed",
  expired: "Expired",
};

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** Starts the browser download of a ready archive from its short-lived link. */
function startDownload(url: string, filename: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Export your archive, like the app: a ZIP of every story and readable attachment. */
export default function ExportArchive({ close }: { close: () => void }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<ArchiveExportStatus | null>(null);
  const [download, setDownload] = useState<{ url: string; filename: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    // Set again on mount: React's development double-mount runs the cleanup once first.
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const pollUntilComplete = async (exportId: string) => {
    for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
      if (!mounted.current) throw new Error("closed");
      const response = await getFetcher(endpoint.archiveExportById.replace(":id", exportId));
      const next = response.data as ArchiveExportStatus;
      if (mounted.current) setStatus(next);
      if (next.status === "complete") return next;
      if (next.status === "failed" || next.status === "expired") {
        throw new Error(next.error || "Your archive couldn’t be completed. Please try again.");
      }
      await wait(POLL_INTERVAL_MS);
    }
    throw new Error("Your archive is taking longer than expected. Please try again.");
  };

  const handleExport = async () => {
    setBusy(true);
    setError(null);
    setDownload(null);
    try {
      const created = await postFetcher(endpoint.archiveExport, { arg: {} });
      const job = created.data as ArchiveExportStatus;
      if (mounted.current) setStatus(job);
      const complete = await pollUntilComplete(job.id);
      const link = await postFetcher(endpoint.archiveExportDownload.replace(":id", complete.id), { arg: {} });
      const file = link.data as { url: string; filename: string };
      if (!mounted.current) return;
      setDownload(file);
      startDownload(file.url, file.filename);
      if (complete.warnings.length > 0) {
        toast.info(
          `Archive ready with ${complete.warnings.length} attachment warning${complete.warnings.length === 1 ? "" : "s"}.`,
        );
      } else {
        toast.success("Your complete archive is ready.");
      }
    } catch (caught) {
      if (!mounted.current) return;
      const message =
        caught instanceof Error && caught.message !== "closed"
          ? caught.message
          : "Couldn’t export your archive. Please try again.";
      setError(message);
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  const progress = status?.progress;
  const total = progress ? progress.stories_total + progress.capsules_total + progress.attachments_total : 0;
  const completed = progress
    ? progress.stories_exported + progress.capsules_exported + progress.attachments_exported
    : 0;

  return (
    <FormDialog
      title="Export your archive"
      description="Create a ZIP of every story and readable attachment in your account"
      onClose={close}
    >
      <div className="flex flex-col gap-6">
        <p className="text-base leading-6 text-text-neutral-weak">
          Create a complete ZIP with every story, capsule, and readable attachment in your vault.
        </p>

        <div className="rounded-3xl border border-stroke-neutral-weaker bg-fill-neutral-weaker p-5" aria-live="polite">
          <p className="text-xs font-medium uppercase tracking-wider text-text-neutral-weaker">
            {status ? STATUS_LABELS[status.status] : "Ready to prepare"}
          </p>
          <p className="mt-2 text-base font-semibold text-text-neutral-strong">
            {!status
              ? "Your export runs securely in the background."
              : status.status === "complete" && total === 0
                ? "Your archive is ready."
                : `${completed} of ${total || "—"} archive items prepared`}
          </p>
          <p className="mt-2 text-sm leading-5 text-text-neutral-weak">
            The download link expires after 24 hours. Any unavailable attachments are listed as warnings in the export
            status.
          </p>
          {download ? (
            <a
              href={download.url}
              download={download.filename}
              rel="noopener"
              className="mt-3 inline-block text-sm font-semibold text-text-neutral-strong underline"
            >
              Download didn’t start? Download your archive
            </a>
          ) : null}
          {error ? (
            <p role="alert" className="mt-3 text-sm text-text-error-strong">
              {error}
            </p>
          ) : null}
        </div>

        <FormDialogFooter
          submitLabel={status?.status === "complete" ? "Export again" : "Create & download archive"}
          busyLabel="Preparing"
          busy={busy}
          onDismiss={close}
          onSubmit={() => void handleExport()}
        />
      </div>
    </FormDialog>
  );
}
