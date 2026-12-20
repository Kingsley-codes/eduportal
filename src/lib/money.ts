const currency = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
});

export function decimalNaira(kobo: number) {
  const exact = BigInt(kobo);
  const unit = BigInt(100);
  return `${exact / unit}.${String(exact % unit).padStart(2, "0")}`;
}

export function naira(kobo: number) {
  const [whole, fraction] = decimalNaira(kobo).split(".");
  return currency
    .formatToParts(BigInt(whole))
    .map((part) => (part.type === "fraction" ? fraction : part.value))
    .join("");
}

export function parseKobo(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim()))
    throw new Error(
      "Each amount needs a nonnegative naira value with up to two decimal places.",
    );
  const [whole, fraction = ""] = value.trim().split(".");
  const exact = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
  if (exact > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error("A fee amount exceeds the supported limit.");
  return Number(exact);
}
