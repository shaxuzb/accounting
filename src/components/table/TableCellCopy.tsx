import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { numberSpacing } from "@/utils/utils";
import { summarize, type CellSummary } from "./cellSummary";
import "./tableCellCopy.css";

const CELL = ".ant-table-tbody > tr > td";
// an attribute, not a class: the table rewrites a cell's classes when the mouse passes over its row
const SELECTED = "data-cell-selected";

const isTyping = (el: Element | null) =>
  !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || (el as HTMLElement).isContentEditable);

/** What a cell shows, as the user reads it: a field's value when the cell holds one. */
const cellText = (cell: HTMLElement) => {
  const field = cell.querySelector<HTMLInputElement | HTMLTextAreaElement>("input:not([type=checkbox]):not([type=radio]), textarea");
  if (field && field.value) return field.value;
  const select = cell.querySelector<HTMLElement>(".ant-select-selection-item");
  if (select) return select.innerText.trim();
  return cell.innerText.replace(/\s*\n\s*/g, " ").trim();
};

const isDataRow = (row: Element) => !row.classList.contains("ant-table-measure-row") && !row.classList.contains("ant-table-expanded-row");

/** The marked cells as a spreadsheet pastes them: a tab between the cells of a row, a line per row. */
const tabbed = (cells: HTMLElement[]) => {
  const rows = new Map<Element, HTMLElement[]>();
  const inOrder = [...cells].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  for (const cell of inOrder) rows.set(cell.parentElement!, [...(rows.get(cell.parentElement!) ?? []), cell]);
  return [...rows.values()].map((row) => row.map(cellText).join("\t")).join("\n");
};

const LINK = "a[href^='/']:not([download]), .ant-btn-link:not(.ant-btn-dangerous):not([disabled])";
const FIELD = "input:not([type=checkbox]):not([type=radio]), textarea, .ant-select, .ant-picker";

/**
 * What a double click on a cell opens, as in 1C: the object the cell itself names (the counterparty,
 * the document), else the row's own card — the edit action of the list, else the row's first link.
 * A line being edited is left alone: opening another page would lose what was typed.
 */
const openerOf = (cell: HTMLElement) => {
  const row = cell.parentElement;
  if (!row || row.querySelector(FIELD)) return null;
  return cell.querySelector<HTMLElement>(LINK)
    ?? row.querySelector<HTMLElement>("[data-row-open]")
    ?? row.querySelector<HTMLElement>(LINK);
};

/**
 * 1C keeps one cell of a list current: a click marks it, Ctrl+C copies what it shows, the arrows
 * move to the next one, a double click opens it. Several cells are marked by dragging over them, with
 * Shift (up to the cell) or Ctrl (one by one): their sum shows below, as 1C's «Σ», and Ctrl+C copies
 * them all for a spreadsheet. The same for every table of the app, without touching each of them.
 */
export default function TableCellCopy() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState<CellSummary | null>(null);

  useEffect(() => {
    let current: HTMLElement | null = null;
    // the cells marked together with what each showed then (more than one), else empty
    let marked = new Map<HTMLElement, string>();
    // the cell a drag began at
    let dragFrom: HTMLElement | null = null;

    const mark = (cells: HTMLElement[]) => {
      marked.forEach((_, cell) => cell !== current && cell.removeAttribute(SELECTED));
      marked = new Map(cells.length > 1 ? cells.map((cell) => [cell, cellText(cell)]) : []);
      marked.forEach((_, cell) => cell.setAttribute(SELECTED, ""));
      setSummary(marked.size ? summarize([...marked.values()]) : null);
    };

    /** The cells between two of one table, both included. */
    const between = (from: HTMLElement, to: HTMLElement) => {
      const rows = [...(from.closest("tbody")?.children ?? [])].filter(isDataRow) as HTMLTableRowElement[];
      const [top, bottom] = [rows.indexOf(from.parentElement as HTMLTableRowElement), rows.indexOf(to.parentElement as HTMLTableRowElement)].sort((a, b) => a - b);
      const [left, right] = [(from as HTMLTableCellElement).cellIndex, (to as HTMLTableCellElement).cellIndex].sort((a, b) => a - b);
      if (top < 0) return [];
      return rows.slice(top, bottom + 1).flatMap((row) => [...row.cells].slice(left, right + 1)) as HTMLElement[];
    };

    const select = (cell: HTMLElement | null) => {
      if (current === cell) return;
      current?.removeAttribute(SELECTED);
      current = cell;
      current?.setAttribute(SELECTED, "");
    };

    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const cell = target?.closest<HTMLElement>(CELL) ?? null;
      // the sum's own bar keeps the marked cells
      if (target?.closest("[data-cell-summary]")) return;
      dragFrom = null;
      // an expanded row's body or an empty-table placeholder is no cell of the data
      if (cell && (cell.closest(".ant-table-placeholder") || cell.closest(".ant-table-expanded-row"))) {
        mark([]);
        return select(null);
      }
      // a field, a link or a button answers the click itself, with Shift and Ctrl too
      const plain = event.button === 0 && !target?.closest("a, button, input, textarea, label, [draggable=true], .ant-select, .ant-picker, .ant-checkbox-wrapper");
      const together = cell && current && current !== cell && current.closest("tbody") === cell.closest("tbody");
      if (cell && current && together && plain && event.shiftKey) {
        event.preventDefault();
        return mark(between(current, cell));
      }
      if (cell && current && plain && (event.ctrlKey || event.metaKey) && current.closest("tbody") === cell.closest("tbody")) {
        event.preventDefault();
        const cells = new Set(marked.size ? marked.keys() : [current]);
        if (!cells.delete(cell)) cells.add(cell);
        return mark([...cells]);
      }
      // the menu of the marked cells leaves them marked
      if (cell && event.button === 2 && marked.has(cell)) return;
      select(cell);
      mark([]);
      if (cell && plain) dragFrom = cell;
    };

    const onMouseOver = (event: MouseEvent) => {
      if (!dragFrom) return;
      if (!(event.buttons & 1)) {
        dragFrom = null;
        return;
      }
      const cell = (event.target as HTMLElement | null)?.closest<HTMLElement>(CELL) ?? null;
      if (!cell || cell.closest("tbody") !== dragFrom.closest("tbody") || (cell === dragFrom && !marked.size)) return;
      window.getSelection()?.removeAllRanges();
      mark(between(dragFrom, cell));
      if (cell === dragFrom) dragFrom.setAttribute(SELECTED, "");
    };

    /** The browser would mark the texts between the cells: the cells are marked instead. */
    const onSelectStart = (event: Event) => {
      if (dragFrom && marked.size) event.preventDefault();
    };

    const onMouseUp = () => {
      if (dragFrom && marked.size) window.getSelection()?.removeAllRanges();
      dragFrom = null;
    };

    // another page of the list or other filters: the sum would speak of cells no longer shown
    const watch = window.setInterval(() => {
      if (!marked.size) return;
      for (const [cell, text] of marked) {
        if (document.contains(cell) && cellText(cell) === text) continue;
        return mark([]);
      }
    }, 700);

    const onDoubleClick = (event: MouseEvent) => {
      // the table opens its rows itself (onRow with preventDefault)
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      const cell = target?.closest<HTMLElement>(CELL) ?? null;
      // a link or a button has answered the click already; the +/- of a tree too
      if (!cell || target?.closest("a, button, input, label, .ant-dropdown, .ant-table-row-expand-icon")) return;
      if (cell.closest(".ant-table-placeholder") || cell.parentElement?.classList.contains("ant-table-expanded-row")) return;
      const opener = openerOf(cell);
      if (!opener) return;
      window.getSelection()?.removeAllRanges();
      opener.click();
    };

    const move = (dx: number, dy: number) => {
      if (!current) return false;
      const row = current.parentElement as HTMLTableRowElement | null;
      if (!row) return false;
      if (dx) {
        const next = (dx > 0 ? current.nextElementSibling : current.previousElementSibling) as HTMLElement | null;
        if (next?.matches("td")) select(next);
      } else {
        let nextRow = (dy > 0 ? row.nextElementSibling : row.previousElementSibling) as HTMLTableRowElement | null;
        while (nextRow && (nextRow.classList.contains("ant-table-measure-row") || nextRow.classList.contains("ant-table-expanded-row")))
          nextRow = (dy > 0 ? nextRow.nextElementSibling : nextRow.previousElementSibling) as HTMLTableRowElement | null;
        const next = nextRow?.children[(current as HTMLTableCellElement).cellIndex] as HTMLElement | undefined;
        if (next) select(next);
      }
      current?.scrollIntoView({ block: "nearest", inline: "nearest" });
      return true;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!current) return;
      if (!document.contains(current)) {
        mark([]);
        return select(null);
      }
      if (isTyping(document.activeElement)) return;
      if (event.key === "Escape") {
        mark([]);
        return select(null);
      }
      const copy = (event.ctrlKey || event.metaKey) && (event.code === "KeyC" || event.key.toLowerCase() === "c");
      if (copy) {
        // a text the user marked with the mouse is copied as the browser does
        if (window.getSelection()?.toString()) return;
        const text = marked.size ? tabbed([...marked.keys()]) : cellText(current);
        if (!text) return;
        event.preventDefault();
        void navigator.clipboard.writeText(text).then(
          () => toast.success(t("common.copied"), { id: "cell-copy", duration: 1200 }),
          () => undefined,
        );
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const delta: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      const d = delta[event.key];
      if (d) {
        mark([]);
        if (move(d[0], d[1])) event.preventDefault();
      }
    };

    document.addEventListener("mousedown", onMouseDown, true);
    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("selectstart", onSelectStart);
    document.addEventListener("dblclick", onDoubleClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown, true);
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("selectstart", onSelectStart);
      document.removeEventListener("dblclick", onDoubleClick);
      document.removeEventListener("keydown", onKeyDown);
      window.clearInterval(watch);
      marked.forEach((_, cell) => cell.removeAttribute(SELECTED));
      current?.removeAttribute(SELECTED);
    };
  }, [t]);

  if (!summary?.numbers) return null;
  const items: [string, number][] = [
    [t("common.cellSum"), summary.sum],
    [t("common.cellCount"), summary.numbers],
    [t("common.cellAverage"), summary.sum / summary.numbers],
    [t("common.cellMin"), summary.min],
    [t("common.cellMax"), summary.max],
  ];
  return (
    <div
      data-cell-summary
      className="fixed bottom-4 left-1/2 z-[1100] flex -translate-x-1/2 items-center gap-4 rounded-lg border border-border bg-card px-4 py-2 text-sm shadow-lg"
    >
      {items.map(([label, value], index) => (
        <span key={label} className="whitespace-nowrap">
          <span className="text-secondary-text">{label}: </span>
          <span className={`tabular-nums ${index === 0 ? "font-semibold" : ""}`}>{numberSpacing(Math.round(value * 100) / 100, undefined, true)}</span>
        </span>
      ))}
    </div>
  );
}
