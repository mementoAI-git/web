import { ErrorState } from "@/components/error-state";
import { TornPhotoArt } from "@/components/error-art";

/**
 * Also the Sentry fallback, which renders outside the router, so it uses the
 * browser's history and a full load instead of router navigation. A full load
 * also clears whatever state crashed.
 */
export default function ErrorPage() {
  return (
    <ErrorState
      art={<TornPhotoArt />}
      // An app error, not an HTTP one, so no code: the old "505" was the wrong number.
      title="Something went wrong"
      description="We’ve been told about it and we’re fixing it. Try again in a moment."
      primaryLabel="Overview"
      onBack={() => window.history.back()}
      onPrimary={() => window.location.assign("/overview")}
    />
  );
}
