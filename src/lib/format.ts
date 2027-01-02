/** Today as the person's own calendar shows it, in the form a date field wants. Only right in the browser. */
export function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Formats a calendar day ("2027-01-31") without moving it into another time zone. */
export function formatDay(day: string): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

export function formatSalary(v: {
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
}): string | null {
  const { salaryMin: min, salaryMax: max, salaryCurrency } = v;
  if (!salaryCurrency || (min === null && max === null)) return null;
  const money = new Intl.NumberFormat("en", {
    style: "currency",
    currency: salaryCurrency,
    currencyDisplay: "code",
    maximumFractionDigits: 0,
  });
  // Intl puts a no-break space after the code; a plain one is easier to search and copy.
  const format = (n: number) => money.format(n).replace(/\u00a0/g, " ");
  if (min === null) return `Up to ${format(max!)}`;
  if (max === null) return `From ${format(min)}`;
  return min === max ? format(min) : `${format(min)} to ${format(max)}`;
}

export const plural = (count: number, noun: string) => `${count.toLocaleString("en")} ${noun}${count === 1 ? "" : "s"}`;

/** A link that calls the number, or null when there is none to call. Leaves out "(0)" after a country code and extensions. */
export function phoneLink(phone: string): string | null {
  const [number] = phone.trim().split(/[a-z,;/#]/i);
  const international = number.startsWith("+");
  const digits = (international ? number.replace("(0)", "") : number).replace(/\D/g, "");
  return digits ? `tel:${international ? "+" : ""}${digits}` : null;
}
