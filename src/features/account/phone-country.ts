import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

/** Mirrors mobile's `features/account/phone-country` so both apps save numbers alike. */
export interface CountryOption {
  /** ISO 3166-1 alpha-2, e.g. "NG". */
  code: CountryCode;
  name: string;
  flag: string;
  /** Without the plus, e.g. "234". */
  dialCode: string;
}

export function flagFor(code: string) {
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );
}

const names =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

/** Every country with a phone numbering plan, A to Z by name. */
export const PHONE_COUNTRIES: readonly CountryOption[] = getCountries()
  .map((code) => ({
    code,
    name: names?.of(code) ?? code,
    flag: flagFor(code),
    dialCode: getCountryCallingCode(code),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const BY_CODE = new Map(PHONE_COUNTRIES.map((option) => [option.code, option]));

export function countryByCode(code?: string | null): CountryOption | undefined {
  return code ? BY_CODE.get(code.toUpperCase() as CountryCode) : undefined;
}

/** The profile stores the country by name; match it back to a code (a code works too). */
export function countryCodeFromName(name?: string | null): CountryCode | undefined {
  const needle = name?.trim().toLowerCase();
  if (!needle) return undefined;
  return (
    countryByCode(needle)?.code ??
    PHONE_COUNTRIES.find((option) => option.name.toLowerCase() === needle)?.code
  );
}

/** The browser's region, e.g. "NG" from "en-NG". */
export function browserCountry(): CountryCode | undefined {
  if (typeof navigator === "undefined") return undefined;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const region = tag?.split("-")[1];
    const match = countryByCode(region);
    if (match) return match.code;
  }
  return undefined;
}

/** Split a saved number ("+234 803 123 4567") into its country and the national part. */
export function splitPhone(
  stored: string | null | undefined,
  fallback?: CountryCode,
): { country?: CountryCode; national: string } {
  const value = stored?.trim() ?? "";
  if (!value) return { country: fallback, national: "" };
  const parsed = parsePhoneNumberFromString(value, fallback);
  if (parsed?.country) return { country: parsed.country, national: parsed.formatNational() };
  // A number we can't place is shown exactly as saved, so it can still be edited.
  return { country: fallback, national: value };
}

/** Format the national part as it's typed, for the chosen country. */
export function formatNational(country: CountryCode | undefined, digits: string): string {
  if (!digits) return "";
  return country ? new AsYouType(country).input(digits) : digits;
}

/** Join the country and national part into the saved form, e.g. "+234 803 123 4567". */
export function composePhone(country: CountryCode | undefined, national: string): string {
  const digits = national.replace(/\D/g, "");
  if (!digits) return "";
  // Typed or saved with its own +code: that code wins over the picked country.
  if (national.trim().startsWith("+"))
    return parsePhoneNumberFromString(national.trim())?.formatInternational() ?? national.trim();
  if (!country) return national.trim();
  const parsed = parsePhoneNumberFromString(digits, country);
  if (parsed) return parsed.formatInternational();
  return `+${getCountryCallingCode(country)} ${digits}`;
}
