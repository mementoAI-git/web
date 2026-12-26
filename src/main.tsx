import { captureReferral } from "@/features/referrals/attribution";
import { captureWebsiteReflection } from "@/features/website-reflection/handoff";
import "@/lib/posthog";
import { PostHogIdentity } from "@/components/posthog-identity";
import "../instrument";
import * as Sentry from "@sentry/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import "./index.css";
import "dialkit/styles.css";
import "react-spring-bottom-sheet/dist/style.css";
import { router } from "./router";
import { ModalProvider } from "./hooks/use-modal";
import { SWRConfig } from "swr";
import { AppToaster } from "@/components/app-toaster/app-toaster";
import { shouldRetryApiError } from "@/api/retry-policy";
import { fetcher } from "@/api/fetcher";
import { StoreProvider } from "@/hooks/use-store";
import { ChatProvider } from "@/hooks/use-chat";
import { BackgroundMusicProvider } from "@/hooks/use-background-music";
import { ErrorPage } from "./pages";
import { RootAppShell } from "@/components/layouts/root-app-shell";
import { SubscriptionProvider } from "@/contexts/subscription";
import { FeatureFlagsProvider } from "@/contexts/feature-flags";
import { ThemeProvider } from "@/contexts/theme";
import { initializeTheme } from "@/lib/theme";
import { LingoProvider } from "@lingo.dev/compiler/react";
import { Phrasebook } from "@/i18n/phrasebook";
import { ToastPhrasebook } from "@/i18n/toast-phrasebook.generated";
import { translateToasts } from "@/i18n/translate-toasts";

// Dev-only: admin tools for previewing empty states.
// Gated behind import.meta.env.DEV — Vite tree-shakes this from production.
// eslint-disable-next-line react-refresh/only-export-components
let DevAdminProvider: React.FC<{
  children: React.ReactNode;
  router?: typeof router;
}> = ({ children }) => <>{children}</>;
if (import.meta.env.DEV) {
  DevAdminProvider = (await import("@/dev/admin-tools")).DevAdminProvider;
}

const sentryHandler = {
  // Callback called when an error is thrown and not caught by an ErrorBoundary.
  onUncaughtError: Sentry.reactErrorHandler((error, errorInfo) => {
    console.warn("Uncaught error", error, errorInfo.componentStack);
  }),
  // Callback called when React catches an error in an ErrorBoundary.
  onCaughtError: Sentry.reactErrorHandler(),
  // Callback called when React automatically recovers from errors.
  onRecoverableError: Sentry.reactErrorHandler(),
};

initializeTheme();
translateToasts();

captureReferral();
captureWebsiteReflection();

createRoot(document.getElementById("root")!, sentryHandler).render(
  <StrictMode>
    {/* The app's language. Outermost, so every page and pop-up can read it. No Lingo.dev badge while developing. */}
    <LingoProvider devWidget={{ enabled: false }}>
    <Phrasebook />
    <ToastPhrasebook />
    <Sentry.ErrorBoundary fallback={({ error }) => <ErrorPage error={error} />}>
      <ThemeProvider>
        <StoreProvider>
          <PostHogIdentity />
          <SWRConfig
            value={{
              fetcher,
              shouldRetryOnError: shouldRetryApiError,
              errorRetryCount: 3,
            }}
          >
            <DevAdminProvider router={router}>
              <BackgroundMusicProvider>
                <ModalProvider>
                  <ChatProvider>
                    <SubscriptionProvider>
                      <FeatureFlagsProvider>
                        <RootAppShell>
                          <RouterProvider router={router} />
                        </RootAppShell>
                      </FeatureFlagsProvider>
                    </SubscriptionProvider>
                    <AppToaster />
                  </ChatProvider>
                </ModalProvider>
              </BackgroundMusicProvider>
            </DevAdminProvider>
          </SWRConfig>
        </StoreProvider>
      </ThemeProvider>
    </Sentry.ErrorBoundary>
    </LingoProvider>
  </StrictMode>,
);
