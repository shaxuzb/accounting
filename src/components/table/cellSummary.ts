export interface CellSummary {
  sum: number;
  /** How many of the marked cells hold a number. */
  numbers: number;
  min: number;
  max: number;
}

/**
 * The number a cell shows: «1 878 093.94», «-5 000,5», «1 200 so'm», «120 Dt». A date, a document number
 * or an account code with letters around is no amount, and an empty cell counts for nothing.
 */
export const cellNumber = (text: string): number | null => {
  const match = /^([-−–]?)\s*(\d{1,3}(?:[\s\u00a0\u202f]\d{3})+|\d+)(?:[.,](\d{1,6}))?\s*(?:%|so'm|so‘m|сум|sum|UZS|USD|EUR|RUB|Dt|Kt|Дт|Кт)?$/i.exec(text.trim());
  if (!match) return null;
  const value = Number(`${match[2].replace(/\D/g, "")}.${match[3] ?? "0"}`);
  return match[1] ? -value : value;
};

/** The «Σ» of the marked cells, as 1C counts it: the numbers among them only. */
export const summarize = (texts: string[]): CellSummary => {
  const numbers = texts.map(cellNumber).filter((x): x is number => x !== null);
  return {
    // in hundredths: adding fractions one by one leaves a tail
    sum: Math.round(numbers.reduce((total, x) => total + x, 0) * 100) / 100,
    numbers: numbers.length,
    min: numbers.length ? Math.min(...numbers) : 0,
    max: numbers.length ? Math.max(...numbers) : 0,
  };
};
