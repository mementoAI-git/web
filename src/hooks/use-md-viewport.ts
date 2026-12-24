import { useEffect, useState } from "react";

const query = () =>
  typeof window === "undefined" || typeof window.matchMedia !== "function"
    ? null
    : window.matchMedia("(min-width: 768px)");

/** True on computers and tablets, where the page sits in its own panel beside the sidebar. */
export function useMdViewport() {
  const [mdUp, setMdUp] = useState(() => query()?.matches ?? false);
  useEffect(() => {
    const mq = query();
    if (!mq) return;
    const sync = () => setMdUp(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return mdUp;
}
