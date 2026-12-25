const GTIN_LENGTHS = [8, 12, 13, 14];

/** Digits that end in their own check digit (GS1): a barcode, not the start of an MXIK code. */
export const isGtin = (text: string) => {
  if (!/^\d+$/.test(text) || !GTIN_LENGTHS.includes(text.length)) return false;
  const digits = [...text].map(Number).reverse();
  const sum = digits.slice(1).reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === digits[0];
};

const significant = (code: string) => code.replace(/^0+/, "");

/**
 * The product's barcode when its code is chosen: the one it was looked up by, else the one the
 * classifier keeps with the code; null when there is neither.
 */
export const barcodeOf = (query: string, item: { code: string; gtin: string | null }) => {
  const text = query.trim();
  const own = item.gtin && isGtin(item.gtin) ? item.gtin : null;
  if (/^\d+$/.test(text)) {
    if (own && significant(own) === significant(text)) return text;
    if (!own && isGtin(text) && !item.code.includes(text)) return text;
  }
  return own;
};
