/**
 * Text for searching, the same whichever Uzbek spelling it is in: «tölov», «to'lov» and «tolov»
 * fold to one form, as do «şartnoma» and «shartnoma». People's own data stays in the old spelling.
 */
export const foldUz = (text: unknown): string =>
  String(text ?? "")
    .toLowerCase()
    .replace(/ş/g, "sh")
    .replace(/ç/g, "ch")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['`ʻʼ‘’]/g, "")
    .trim();

/** antd Select's `filterOption`: looks for the typed text in the option's label. */
export const filterByLabel = (input: string, option?: { label?: unknown }): boolean =>
  foldUz(option?.label).includes(foldUz(input));
