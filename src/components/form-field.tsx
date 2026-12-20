"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  getCountries,
  getCountryCallingCode,
  parseDigits,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import { inputClass } from "@/lib/api";

type InputProps = InputHTMLAttributes<HTMLInputElement>;
type FieldProps = InputProps & {
  label: string;
  fieldClassName?: string;
  hint?: string;
};

const defaultCountry = "NG";
const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countries = getCountries()
  .map((code) => ({
    code,
    name: countryNames.of(code) ?? code,
    prefix: getCountryCallingCode(code),
  }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

function phoneInput(value: string, country: CountryCode) {
  const digits = parseDigits(value);
  const trimmed = value.trim();
  const international = trimmed.startsWith("+")
    ? `+${digits}`
    : trimmed.startsWith("00")
      ? `+${digits.slice(2)}`
      : "";
  const parsed = international && parsePhoneNumberFromString(international);
  if (parsed) {
    const matchingCountry =
      parsed.country ??
      (getCountryCallingCode(country) === parsed.countryCallingCode
        ? country
        : parsed.getPossibleCountries()[0]);
    if (matchingCountry) {
      return { country: matchingCountry, digits: parsed.nationalNumber };
    }
  }
  return { country, digits };
}

function PhoneInput({
  id,
  label,
  defaultValue,
  name,
  required,
  disabled,
  form,
}: Pick<
  InputProps,
  "id" | "defaultValue" | "name" | "required" | "disabled" | "form"
> & { label: string }) {
  const [{ country, digits }, setPhone] = useState(() =>
    phoneInput(String(defaultValue ?? ""), defaultCountry),
  );
  const prefix = getCountryCallingCode(country);
  const parsed = parsePhoneNumberFromString(digits, country);
  const nationalNumber =
    parsed?.countryCallingCode === prefix ? parsed.nationalNumber : digits;

  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
      <select
        aria-label={`${label} country calling code`}
        autoComplete="tel-country-code"
        className={inputClass}
        value={country}
        disabled={disabled}
        onChange={(event) =>
          setPhone({ country: event.target.value as CountryCode, digits })
        }
      >
        {countries.map(({ code, name, prefix }) => (
          <option key={code} value={code}>
            +{prefix} {name}
          </option>
        ))}
      </select>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        pattern="[0-9]+"
        value={digits}
        required={required}
        disabled={disabled}
        form={form}
        className={`${inputClass} min-w-0`}
        onChange={(event) => setPhone(phoneInput(event.target.value, country))}
        onBlur={() => setPhone({ country, digits: nationalNumber })}
      />
      <input
        type="hidden"
        name={name}
        value={nationalNumber ? `+${prefix}${nationalNumber}` : ""}
        disabled={disabled}
        form={form}
      />
    </div>
  );
}

function PasswordInput({ id, label, ...props }: InputProps & { label: string }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <input
        {...props}
        id={id}
        type={visible ? "text" : "password"}
        autoCapitalize="none"
        spellCheck={false}
        className={`${inputClass} pr-12`}
      />
      <button
        type="button"
        aria-controls={id}
        aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
        onClick={() => setVisible((value) => !value)}
        className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-lg text-muted hover:text-foreground"
      >
        <Icon size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

export function Field({
  label,
  fieldClassName = "",
  hint,
  ...props
}: FieldProps) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`grid gap-2 text-sm font-medium ${fieldClassName}`}>
      <label htmlFor={id}>{label}</label>
      {props.type === "tel" ? (
        <PhoneInput {...props} id={id} label={label} />
      ) : props.type === "password" ? (
        <PasswordInput
          {...props}
          id={id}
          label={label}
          aria-describedby={hintId}
        />
      ) : (
        <input {...props} id={id} className={inputClass} />
      )}
      {hint && <span id={hintId} className="text-xs text-muted">{hint}</span>}
    </div>
  );
}
