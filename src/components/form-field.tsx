"use client";

import {
  useId,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type InputHTMLAttributes,
} from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { parseDigits } from "libphonenumber-js";
import InternationalPhoneInput, {
  getCountryCallingCode,
  parsePhoneNumber,
  type Country,
} from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import { inputClass } from "@/lib/api";

type InputProps = InputHTMLAttributes<HTMLInputElement>;
type FieldProps = InputProps & {
  label: string;
  fieldClassName?: string;
  hint?: string;
};

const defaultCountry = "NG";

type CountryPickerProps = Pick<
  ComponentProps<"select">,
  "aria-label" | "disabled" | "onFocus" | "onBlur"
> & {
  value?: Country;
  options: { value: Country; label: string }[];
  onChange: (country: Country) => void;
};

function CountryPicker({
  value = defaultCountry,
  options,
  onChange,
  "aria-label": ariaLabel,
  disabled,
  onFocus,
  onBlur,
}: CountryPickerProps) {
  const Flag = flags[value];

  return (
    <div className="relative flex items-center gap-2 rounded-l-lg border-r border-border px-3 has-[:focus-visible]:bg-tint">
      <select
        aria-label={ariaLabel}
        disabled={disabled}
        onFocus={onFocus}
        onBlur={onBlur}
        value={value}
        onChange={(event) => onChange(event.target.value as Country)}
        className="absolute inset-0 size-full cursor-pointer bg-surface text-foreground opacity-0 disabled:cursor-default"
      >
        {options.map(({ value, label }) => (
          <option key={value} value={value}>
            {label} (+{getCountryCallingCode(value)})
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className="flex items-center gap-2 whitespace-nowrap tabular-nums"
      >
        {Flag && (
          <span className="w-5 overflow-hidden rounded-xs [&>svg]:h-auto [&>svg]:w-full">
            <Flag title="" />
          </span>
        )}
        +{getCountryCallingCode(value)}
        <ChevronDown size={14} className="text-muted" />
      </span>
    </div>
  );
}

function exceedsNigerianSubscriberLength(nationalDigits: string) {
  // Service numbers can have different lengths from mobile and fixed lines.
  return nationalDigits.length > 10 && !/^[78]00/.test(nationalDigits);
}

function NationalNumberInput({
  limitNigerianLength,
  onChange,
  ...props
}: ComponentProps<"input"> & { limitNigerianLength: boolean }) {
  return (
    <input
      {...props}
      onChange={(event) => {
        if (limitNigerianLength) {
          const digits = parseDigits(event.currentTarget.value);
          if (exceedsNigerianSubscriberLength(digits.replace(/^0/, ""))) {
            event.currentTarget.value = digits.slice(
              0,
              digits.startsWith("0") ? 11 : 10,
            );
          }
        }
        onChange?.(event);
      }}
    />
  );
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
  const [phone, setPhone] = useState<string | undefined>(
    () => parsePhoneNumber(String(defaultValue ?? ""), defaultCountry)?.number,
  );
  const [country, setCountry] = useState(() =>
    (phone && parsePhoneNumber(phone)?.country) || defaultCountry,
  );

  return (
    <>
      <InternationalPhoneInput
        id={id}
        defaultCountry={defaultCountry}
        international={false}
        addInternationalOption={false}
        limitMaxLength
        value={phone}
        onChange={setPhone}
        onCountryChange={(nextCountry) =>
          setCountry(nextCountry ?? defaultCountry)
        }
        countrySelectComponent={CountryPicker}
        countrySelectProps={{ "aria-label": `${label} country calling code` }}
        inputComponent={NationalNumberInput}
        numberInputProps={{
          limitNigerianLength: country === defaultCountry,
          className:
            "min-w-0 rounded-r-lg bg-transparent px-3 py-2.5 focus-visible:outline-none!",
        }}
        inputMode="numeric"
        autoComplete="tel-national"
        required={required}
        disabled={disabled}
        form={form}
        onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
          const text = event.clipboardData.getData("text").trim();
          const international = text.replace(/^00/, "+");
          if (!international.startsWith("+")) return;

          const parsed = parsePhoneNumber(international);
          if (!parsed?.isPossible()) return;

          event.preventDefault();
          if (
            parsed.country === defaultCountry &&
            exceedsNigerianSubscriberLength(parsed.nationalNumber)
          ) {
            setPhone(`+234${parsed.nationalNumber.slice(0, 10)}`);
          } else {
            setPhone(parsed.number);
          }
        }}
        className="grid min-h-11 min-w-0 grid-cols-[auto_minmax(0,1fr)] rounded-lg border border-border bg-surface text-foreground transition focus-within:border-primary focus-within:ring-1 focus-within:ring-primary has-[:disabled]:opacity-60"
      />
      <input
        type="hidden"
        name={name}
        value={phone ?? ""}
        disabled={disabled}
        form={form}
      />
    </>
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
