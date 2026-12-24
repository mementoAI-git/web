import { toast } from "sonner";
import { translatePhrase } from "./phrases";

type ToastMethod = (message: unknown, options?: { description?: unknown }) => string | number;

const methods = ["success", "error", "info", "warning", "message", "loading"] as const;
const translated = (value: unknown) => (typeof value === "string" ? translatePhrase(value) : value);

/** Shows fixed pop-up messages in the chosen language. Runs once at startup. */
export function translateToasts() {
  for (const name of methods) {
    const show = toast[name] as unknown as ToastMethod;
    (toast as unknown as Record<string, ToastMethod>)[name] = (message, options) =>
      show(translated(message), options && { ...options, description: translated(options.description) });
  }
}
