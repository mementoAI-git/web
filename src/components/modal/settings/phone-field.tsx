import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import type { CountryCode } from "libphonenumber-js";
import { Input } from "@/components/ui/input";
import {
  PHONE_COUNTRIES,
  composePhone,
  countryByCode,
  formatNational,
  splitPhone,
} from "@/features/account/phone-country";

/**
 * A phone number as in the mobile app: the flag and dialling code pick the country,
 * the field holds the national number, and the two are saved together as
 * "+234 803 123 4567".
 */
export function PhoneField({
  id,
  value,
  fallbackCountry,
  placeholder,
  pickedCountry,
  onChange,
}: {
  id: string;
  /** The saved or edited international number. */
  value: string;
  /** Used when the number has no country of its own (saved country, then browser). */
  fallbackCountry?: CountryCode;
  placeholder?: string;
  /** Choosing a Country also switches the number's country, as in the mobile app. */
  pickedCountry?: { code?: CountryCode; pick: number };
  onChange: (value: string) => void;
}) {
  const [initial] = useState(() => splitPhone(value, fallbackCountry));
  const [country, setCountry] = useState(initial.country ?? fallbackCountry);
  const [national, setNational] = useState(initial.national);
  // The last value this field produced, to tell its own edits from outside changes.
  const own = useRef(value);
  useEffect(() => {
    if (value === own.current) return;
    // Cancelled, saved elsewhere or refreshed: show the new number.
    const next = splitPhone(value, country ?? fallbackCountry);
    own.current = value;
    if (next.country) setCountry(next.country);
    setNational(next.national);
  }, [value, country, fallbackCountry]);

  const emit = (nextCountry: CountryCode | undefined, nextNational: string) => {
    const composed = composePhone(nextCountry, nextNational);
    own.current = composed;
    onChange(composed);
  };
  const switchCountry = (code: CountryCode | undefined) => {
    const formatted = formatNational(code, national.replace(/\D/g, ""));
    setCountry(code);
    setNational(formatted);
    // Nothing typed yet: only the flag changes, and there's no edit to save.
    if (formatted) emit(code, formatted);
  };
  const latestSwitch = useRef(switchCountry);
  latestSwitch.current = switchCountry;
  const pick = pickedCountry?.pick ?? 0;
  const pickedCode = pickedCountry?.code;
  useEffect(() => {
    if (pick && pickedCode) latestSwitch.current(pickedCode);
  }, [pick, pickedCode]);
  const selected = countryByCode(country);
  // Room for the flag, the dialling code and the chevron before the number.
  const prefix = { "--phone-prefix": `${(selected?.dialCode.length ?? 0) * 9 + 60}px` } as CSSProperties;

  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 z-[1] flex items-center gap-1 text-[15px] text-text-neutral-strong"
      >
        <span>{selected?.flag ?? "🌐"}</span>
        <span>{selected ? `+${selected.dialCode}` : ""}</span>
        <ChevronDown className="size-3.5 text-text-neutral-weak" />
      </span>
      {/* The native list sits invisibly over the flag, so it opens from there. */}
      <select
        aria-label={
          selected ? `Phone country, ${selected.name}` : "Choose phone country"
        }
        className="settings-phone-country"
        style={prefix}
        value={country ?? ""}
        onChange={(event) =>
          switchCountry((event.target.value || undefined) as CountryCode | undefined)
        }
      >
        <option value="">Choose country</option>
        {PHONE_COUNTRIES.map((option) => (
          <option key={option.code} value={option.code}>
            {`${option.flag}  ${option.name} (+${option.dialCode})`}
          </option>
        ))}
      </select>
      <Input
        id={id}
        name="phone_number"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder={placeholder}
        className="settings-value-input"
        data-phone=""
        style={prefix}
        value={national}
        onChange={(event) => {
          const text = event.target.value;
          // A full international number (pasted or typed with +) is kept as written.
          if (text.trim().startsWith("+")) {
            setNational(text);
            emit(country, text);
            return;
          }
          let digits = text.replace(/\D/g, "");
          // Backspacing over a formatting space removes the digit before it.
          if (digits === national.replace(/\D/g, "") && text.length < national.length)
            digits = digits.slice(0, -1);
          const formatted = formatNational(country, digits);
          setNational(formatted);
          emit(country, formatted);
        }}
      />
    </>
  );
}
