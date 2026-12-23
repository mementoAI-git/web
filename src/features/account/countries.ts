function flag(code: string) {
  return String.fromCodePoint(
    ...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );
}

/** Countries with their flags, saved by English name as the mobile app does. */
export const COUNTRIES = (() => {
  if (typeof Intl === "undefined" || !("DisplayNames" in Intl)) return [];
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const found = new Map<string, string>();
  for (const a of letters) for (const b of letters) {
    const code = a + b;
    // Q* and X* are private-use codes; EU, EZ and UN aren't countries.
    if (/^[QX]/.test(code) || ["EU", "EZ", "UN", "ZZ"].includes(code)) continue;
    const name = names.of(code);
    if (name && name !== code && !found.has(name)) found.set(name, code);
  }
  return [...found]
    .sort(([x], [y]) => x.localeCompare(y))
    .map(([name, code]) => ({ value: name, label: `${flag(code)}  ${name}` }));
})();

