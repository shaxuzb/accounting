import { roundMoney } from "./pricing";

/** What «Oʻzgartirish» does to the chosen lines (1C «Изменить», «Заполнить цены: себестоимость + %»). */
export type LineChange =
  | { kind: "costPlus"; percent: number }
  | { kind: "percent"; percent: number }
  | { kind: "round"; step: number }
  | { kind: "vatRate"; vatRateId: number };

/**
 * The line's new price without VAT, or null when the change leaves it: no cost to add to, nothing left
 * after the discount. `cost` is in the document's currency.
 */
export const changedPrice = (change: LineChange, price: number, cost: number): number | null => {
  let next: number;
  switch (change.kind) {
    case "costPlus":
      if (!(cost > 0)) return null;
      next = cost * (1 + change.percent / 100);
      break;
    case "percent":
      next = price * (1 + change.percent / 100);
      break;
    case "round":
      if (!(change.step > 0)) return null;
      next = Math.round(price / change.step) * change.step;
      break;
    default:
      return null;
  }
  const rounded = roundMoney(next);
  return rounded > 0 ? rounded : null;
};
