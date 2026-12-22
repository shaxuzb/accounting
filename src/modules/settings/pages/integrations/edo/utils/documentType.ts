import type { TFunction } from "i18next";

/** The operator's document type (Didox codes) in words; an unknown one stays as it came. */
export const documentTypeName = (t: TFunction, code?: string | null) => {
  if (!code) return "—";
  // a document stored here keeps our own name of the invoice
  const key = code === "FACTURA" ? "002" : code;
  return t(`edoIncoming.types.${key}`, { defaultValue: code });
};
