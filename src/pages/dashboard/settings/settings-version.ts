/** "Memento web · build abc1234 · 18 Dec 2026", like the app's version footer. */
export function webVersionDetails(): { label: string; details: string } {
  const build = typeof __APP_BUILD__ === "undefined" ? undefined : __APP_BUILD__;
  const commit = build?.commit ?? "dev";
  const built = build?.builtAt ? new Date(build.builtAt) : null;
  const date = built
    ? built.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : null;
  const label = `Memento web · build ${commit}`;
  const details = [
    label,
    date ? `Built ${date}` : null,
    typeof navigator !== "undefined" ? navigator.userAgent : null,
  ].filter(Boolean).join("\n");
  return { label, details };
}
