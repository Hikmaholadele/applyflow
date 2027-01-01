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
