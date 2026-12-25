export const tableControlHeight = 28;
/** A document's line table is wide: a size smaller than the page, so more of a line is seen at once. */
export const compactTable = {
  token: { fontSize: 12, controlHeight: tableControlHeight },
  components: { Table: { fontSize: 12, cellFontSize: 12, cellPaddingBlock: 3, cellPaddingInline: 6 } },
};
