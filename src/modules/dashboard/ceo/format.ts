/** A sum in short: «186,4 mln», «2,450 mlrd», «950 400» (the unit word from the translations). */
export function compact(value: number, units: { mln: string; mlrd: string }, digits?: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  const fmt = (n: number, d: number) =>
    n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\s/g, " ");
  if (abs >= 1e9) return `${sign}${fmt(abs / 1e9, digits ?? 3)} ${units.mlrd}`;
  if (abs >= 1e6) return `${sign}${fmt(abs / 1e6, digits ?? 1)} ${units.mln}`;
  return `${sign}${fmt(abs, 0)}`;
}

/** Millions with the given digits: «95,43». */
export function millions(value: number, digits = 1): string {
  return (value / 1e6).toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace(/\s/g, " ");
}

/** The change against the previous period in percent; null when there is nothing to compare with. */
export function change(current: number, previous: number): number | null {
  if (!previous) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function percent(value: number, digits = 1): string {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}
