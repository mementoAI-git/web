import { useRouteError } from "react-router-dom";
import { ErrorState } from "@/components/error-state";
import { TornPhotoArt } from "@/components/error-art";

/** What went wrong, in words, only while developing: production shows the friendly page alone. */
function devDetail(error: unknown): string | undefined {
  if (!import.meta.env.DEV || error == null) return undefined;
  return error instanceof Error ? error.message : String(error);
}

/**
 * Also the Sentry fallback, which renders outside the router, so it uses the
 * browser's history and a full load instead of router navigation. A full load
 * also clears whatever state crashed.
 */
export default function ErrorPage({ error }: { error?: unknown }) {
  return (
    <ErrorState
      art={<TornPhotoArt />}
      // The app broke rather than a page going missing, so it reads as a server-side 500.
      eyebrow="Error 500"
      title="Something went wrong"
      description="We’ve been told about it and we’re fixing it. Try again in a moment."
      detail={devDetail(error)}
      primaryLabel="Overview"
      onBack={() => window.history.back()}
      onPrimary={() => window.location.assign("/overview")}
    />
  );
}

/** The router's error page, which can read the error the router caught. */
export function RouteErrorPage() {
  return <ErrorPage error={useRouteError()} />;
}
