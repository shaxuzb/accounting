/** The list with the line one place up (-1) or down (1), as 1C's arrows over a document's table. */
export const moveLine = <T extends { rowKey?: string }>(lines: T[], rowKey: string | undefined, step: -1 | 1): T[] => {
  const from = lines.findIndex((line) => line.rowKey === rowKey);
  const to = from + step;
  if (from < 0 || to < 0 || to >= lines.length) return lines;
  const next = [...lines];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
};
