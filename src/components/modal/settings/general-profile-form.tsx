import { useId, useRef, useState, type FormEvent } from "react";
import dayjs from "dayjs";
import { mutate } from "swr";
import { toast } from "sonner";
import endpoint from "@/api/endpoint";
import useFetcher from "@/hooks/use-fetcher";
import { useStore } from "@/hooks/use-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Spinner from "@/components/spinner";
import { ChevronDown } from "lucide-react";
import { PhoneField } from "./phone-field";
import { browserCountry, countryCodeFromName } from "@/features/account/phone-country";
import type { CountryCode } from "libphonenumber-js";
import { SettingsFieldRow } from "@/pages/dashboard/settings/settings-field-row";

type FieldKey =
  | "first_name"
  | "last_name"
  | "nickname"
  | "dob"
  | "email"
  | "phone_number"
  | "country"
  | "location";

type Field = {
  key: FieldKey;
  label: string;
  placeholder?: string;
  type?: string;
  autoComplete: string;
  readOnly?: boolean;
  /** A note under the field. */
  hint?: string;
  /** Picked from a list rather than typed. */
  options?: { value: string; label: string }[];
  /** Fills the row on wide screens instead of sharing it. */
  wide?: boolean;
};

function flag(code: string) {
  return String.fromCodePoint(
    ...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );
}

/** Countries with their flags, saved by English name as the mobile app does. */
const COUNTRIES = (() => {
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

const sections: { label: string; fields: Field[] }[] = [
  {
    label: "Your name and birthday",
    fields: [
      { key: "first_name", label: "First name", placeholder: "Your first name", autoComplete: "given-name" },
      { key: "last_name", label: "Last name", placeholder: "Your last name", autoComplete: "family-name" },
      {
        key: "nickname",
        label: "Display name",
        placeholder: "How we greet you",
        autoComplete: "nickname",
      },
      { key: "dob", label: "Birthday", type: "date", autoComplete: "bday" },
    ],
  },
  {
    label: "Your contact details",
    fields: [
      {
        key: "email",
        label: "Email address",
        type: "email",
        autoComplete: "email",
        readOnly: true,
        hint: "To change your email, contact support.",
      },
      {
        key: "phone_number",
        label: "Phone number",
        type: "tel",
        placeholder: "Phone number",
        autoComplete: "tel",
      },
      {
        key: "country",
        label: "Country",
        placeholder: "Choose your country",
        autoComplete: "country-name",
        options: COUNTRIES,
      },
      {
        key: "location",
        label: "City/Location",
        placeholder: "e.g. New York, USA",
        autoComplete: "address-level2",
      },
    ],
  },
];

function normalizeDate(value: string) {
  return value && dayjs(value).isValid()
    ? dayjs(value).format("YYYY-MM-DD")
    : "";
}

function ProfileSection({ label, fields }: { label: string; fields: Field[] }) {
  const id = useId();
  const { user, setUser } = useStore();
  const { trigger, isMutating } = useFetcher(endpoint.profile, "put");
  // Only retain edited fields: background profile refreshes can update untouched fields.
  const [edits, setEdits] = useState<Partial<Record<FieldKey, string>>>({});
  const [error, setError] = useState<string | null>(null);
  // Each Country choice, so the phone field can switch to it too.
  const [countryPick, setCountryPick] = useState<{ code?: CountryCode; pick: number }>({ pick: 0 });
  const saving = useRef(false);
  const savedValue = (key: FieldKey) => {
    const value = String(user?.[key] ?? "");
    return key === "dob" ? normalizeDate(value) : value;
  };
  const payload: Record<string, string> = {};
  for (const key of Object.keys(edits) as FieldKey[]) {
    const value = edits[key]!.trim();
    if (value === savedValue(key).trim()) continue;
    payload[key] = value;
  }
  const hasChanges = Object.keys(payload).length > 0;
  // A first name is required, as in the mobile app.
  const nameCleared = edits.first_name !== undefined && !edits.first_name.trim();

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !hasChanges || nameCleared || saving.current) return;
    saving.current = true;
    setError(null);
    try {
      const result = await trigger(payload);
      if (!result?.success) {
        setError(
          result?.message || "Could not save your profile. Please try again.",
        );
        return;
      }
      setUser?.({ ...user, ...payload });
      setEdits({});
      toast.success(result.message || "Profile updated");
      void mutate(endpoint.profile).catch(() => undefined);
    } catch {
      setError("Could not save your profile. Please try again.");
    } finally {
      saving.current = false;
    }
  };

  return (
    <form
      aria-label={label}
      onSubmit={save}
      aria-busy={isMutating}
      className="settings-card p-4 sm:p-6"
    >
      <fieldset
        disabled={!user || isMutating}
        className="grid min-w-0 gap-x-4 gap-y-5 sm:grid-cols-2"
      >
        <legend className="sr-only">{label}</legend>
        {fields.map((field) => {
          const value = field.readOnly
            ? savedValue(field.key)
            : (edits[field.key] ?? savedValue(field.key));
          const inputId = `${id}-${field.key}`;
          const change = (next: string) => {
            if (field.readOnly) return;
            setEdits((previous) => ({ ...previous, [field.key]: next }));
            setError(null);
          };
          // A saved value that isn't in the list (typed on an older version) stays choosable.
          const options =
            field.options && value && !field.options.some((o) => o.value === value)
              ? [{ value, label: value }, ...field.options]
              : field.options;
          return (
            <SettingsFieldRow
              key={field.key}
              htmlFor={inputId}
              label={field.label}
              hint={field.hint}
              className={field.wide ? "sm:col-span-2" : undefined}
            >
              {field.key === "phone_number" ? (
                <PhoneField
                  id={inputId}
                  value={value}
                  placeholder={field.placeholder}
                  // The number's own country first, then the profile's country, then the browser's.
                  fallbackCountry={
                    countryCodeFromName(edits.country ?? savedValue("country")) ??
                    browserCountry()
                  }
                  pickedCountry={countryPick}
                  onChange={change}
                />
              ) : options ? (
                <>
                  <select
                    id={inputId}
                    name={field.key}
                    autoComplete={field.autoComplete}
                    className="settings-value-input"
                    data-trailing=""
                    data-empty={value ? undefined : ""}
                    value={value}
                    onChange={(event) => {
                      change(event.target.value);
                      if (field.key === "country") {
                        const code = countryCodeFromName(event.target.value);
                        if (code) setCountryPick((last) => ({ code, pick: last.pick + 1 }));
                      }
                    }}
                  >
                    <option value="">{field.placeholder}</option>
                    {options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    className="settings-field-action pointer-events-none"
                  >
                    <ChevronDown className="size-4" />
                  </span>
                </>
              ) : (
                <Input
                  id={inputId}
                  name={field.key}
                  type={field.type ?? "text"}
                  autoComplete={field.autoComplete}
                  placeholder={field.placeholder}
                  className="settings-value-input"
                  data-empty={value ? undefined : ""}
                  readOnly={field.readOnly}
                  value={value}
                  onClick={(event) => {
                    // The whole date field opens the picker.
                    if (field.type === "date") event.currentTarget.showPicker?.();
                  }}
                  onChange={(event) => change(event.target.value)}
                />
              )}
            </SettingsFieldRow>
          );
        })}
      </fieldset>
      {/* Save appears once something has changed, instead of sitting there disabled. */}
      {hasChanges || isMutating || error ? (
        <div className="flex flex-wrap items-center justify-end gap-3 pt-5">
          {error && (
            <p role="alert" className="mr-auto text-sm text-text-error-strong">
              {error}
            </p>
          )}
          <Button
            type="button"
            variant="ghost"
            className="settings-pill h-9 px-4"
            disabled={isMutating}
            onClick={() => {
              setEdits({});
              setError(null);
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="ghost"
            className="settings-pill settings-pill-primary h-9 px-4"
            disabled={!user || !hasChanges || nameCleared || isMutating}
          >
            {isMutating && (
              <span aria-hidden="true">
                <Spinner loading className="!size-4" />
              </span>
            )}
            {isMutating ? "Saving…" : "Save changes"}
          </Button>
        </div>
      ) : null}
    </form>
  );
}

export function GeneralProfileForm() {
  return (
    <>
      {sections.map((section) => (
        <ProfileSection
          key={section.label}
          label={section.label}
          fields={section.fields}
        />
      ))}
    </>
  );
}
