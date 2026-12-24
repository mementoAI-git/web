import { Toaster } from "sonner";
import { Check, Info, Loader2, TriangleAlert, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTheme } from "@/contexts/theme";
import "./app-toaster.css";

function ToastIcon({ tone, children }: { tone: "success" | "error" | "warning" | "info" | "loading"; children: ReactNode }) {
  return (
    <span data-tone={tone} className="app-toast-icon">
      {children}
    </span>
  );
}

const icons = {
  success: (
    <ToastIcon tone="success">
      <Check strokeWidth={3} aria-hidden />
    </ToastIcon>
  ),
  error: (
    <ToastIcon tone="error">
      <X strokeWidth={3} aria-hidden />
    </ToastIcon>
  ),
  warning: (
    <ToastIcon tone="warning">
      <TriangleAlert strokeWidth={2.5} aria-hidden />
    </ToastIcon>
  ),
  info: (
    <ToastIcon tone="info">
      <Info strokeWidth={2.5} aria-hidden />
    </ToastIcon>
  ),
  loading: (
    <ToastIcon tone="loading">
      <Loader2 strokeWidth={2.5} className="animate-spin motion-reduce:animate-none" aria-hidden />
    </ToastIcon>
  ),
};

/**
 * The app's toasts: a calm card that follows the theme, with neutral text and a small tinted icon
 * that says what happened (saved, failed, a warning, a note, or still working).
 */
export function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      position="top-center"
      closeButton
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      icons={icons}
      toastOptions={{ className: "app-toast" }}
    />
  );
}
