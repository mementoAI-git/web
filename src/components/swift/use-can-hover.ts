import { useSyncExternalStore } from "react";

const QUERY = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function read() {
  return typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;
}

/** True with a mouse or trackpad; false on touch screens, which can't hover. */
export function useCanHover() {
  return useSyncExternalStore(subscribe, read, () => false);
}
