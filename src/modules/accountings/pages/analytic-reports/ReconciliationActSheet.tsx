import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import * as XLSX from "xlsx";
import { documentRoute } from "@/shared/constants/documentRoutes";
import type { ReconciliationAct, ReconciliationActRow } from "./api";

export type ActLanguage = "uz" | "ru" | "en";
type Translate = (key: string, options?: Record<string, unknown>) => string;

const KEY = "app.analyticReports.reconciliation.";
const date = (value: string) => dayjs(value).format("DD.MM.YYYY");
const shortDate = (value: string) => dayjs(value).format("DD.MM.YY");

/** «233 872 800,00» as 1C prints a sum; nothing for zero. */
const sum = (value: number) => (value ? value.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : "");
const debitOf = (balance: number) => (balance > 0 ? balance : 0);
const creditOf = (balance: number) => (balance < 0 ? -balance : 0);

const documentName = (row: ReconciliationActRow, t: Translate) =>
  `${row.printKind ? t(`${KEY}documents.${row.printKind}`) : (row.documentType ?? "")} № ${row.printNumber ?? row.number ?? row.documentId}`;

const contractName = (contract: ReconciliationAct["contracts"][number], t: Translate) =>
  contract.number ? t(`${KEY}contractOf`, { number: contract.number, date: contract.date ? date(contract.date) : "" }) : t(`${KEY}noContract`);

const conclusionOf = (act: ReconciliationAct, language: ActLanguage, t: Translate) => {
  if (!act.closingBalance) return t(`${KEY}noDebt`, { date: date(act.dateTo) });
  const words = language === "ru" ? act.closingInWordsRu : language === "uz" ? act.closingInWordsUz : "";
  return t(`${KEY}debtInFavour`, {
    date: date(act.dateTo),
    name: act.closingBalance > 0 ? act.organizationName : act.counterpartyName,
    amount: sum(Math.abs(act.closingBalance)),
    words: words ? ` (${words.charAt(0).toUpperCase()}${words.slice(1)})` : "",
  });
};

/** The act's own look, the same on the screen and on paper. */
const STYLE = `
.act{font-family:Arial,sans-serif;font-size:12px;line-height:1.35;color:#000;background:#fff;max-width:1060px;margin:0 auto;padding:20px}
.act h2{font-size:18px;font-weight:700;text-align:center;margin:0 0 4px}
.act .c{text-align:center}
.act .intro{margin:20px 0 10px;text-align:justify}
.act table{border-collapse:collapse;width:100%;table-layout:fixed}
.act td,.act th{border:1px solid #000;padding:1px 4px;vertical-align:top;overflow-wrap:anywhere}
.act th{font-weight:700;text-align:center}
.act .side{text-align:left;font-weight:400;font-size:13px}
.act .n{text-align:right;white-space:nowrap;overflow-wrap:normal}
.act .r{text-align:right}
.act .u{text-decoration:underline}
.act .band td{background:#f5f0dc;font-weight:700}
.act .group td{font-weight:700;padding-left:28px}
.act a{color:#1d4ed8;text-decoration:none}
.act .end{margin-top:18px;max-width:520px}
.act .end b{display:block}
.act .sign{display:flex;gap:40px;margin-top:24px}
.act .sign>div{flex:1}
.act .sign p{margin:0 0 18px}
.act .line{display:inline-block;border-bottom:1px solid #000;min-width:220px}
@media print{@page{margin:10mm}.act{max-width:none;padding:0}.act a{color:#000}.act tr{break-inside:avoid}.act .band td{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;

/**
 * 1C «Акт сверки»: the settlements by contract on the organization's side, the same documents turned
 * round on the counterparty's, the debt with its sum in words, the signatures of both. The balances of
 * the counterparty's side stay empty: they are for it to confirm.
 */
export default function ReconciliationActSheet({ act, language, fillCounterparty }: { act: ReconciliationAct; language: ActLanguage; fillCounterparty: boolean }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(language) as unknown as Translate;
  const cells = (label: ReactNode, debit: number, credit: number, theirs: ReactNode, mirrored: boolean, className = "u") => (
    <>
      <td colSpan={2} className={className ? `r ${className}` : ""}>{label}</td>
      <td className={`n ${className}`}>{sum(debit)}</td>
      <td className={`n ${className}`}>{sum(credit)}</td>
      <td colSpan={2} className={className ? `r ${className}` : ""}>{theirs}</td>
      <td className={`n ${className}`}>{mirrored ? sum(credit) : ""}</td>
      <td className={`n ${className}`}>{mirrored ? sum(debit) : ""}</td>
    </>
  );
  const band = (label: string, debit: number, credit: number) => <tr className="band">{cells(label, debit, credit, label, false, "")}</tr>;
  const inn = (value: string | null) => (value ? ` (${t(`${KEY}inn`)}: ${value})` : "");
  const signature = (name: string, person: string | null) => (
    <div>
      <p>{t(`${KEY}from`, { name })}</p>
      <p>
        <span className="line" style={{ minWidth: 110 }}>&nbsp;</span>
      </p>
      <p>
        <span className="line">&nbsp;</span> ({person || <span className="line" style={{ minWidth: 140 }}>&nbsp;</span>})
      </p>
      <p>{t(`${KEY}stamp`)}</p>
    </div>
  );

  return (
    <div className="overflow-x-auto">
      <style>{STYLE}</style>
      <div className="act" data-reconciliation-act>
        <h2>{t(`${KEY}title`)}</h2>
        <div className="c">{t(`${KEY}forPeriod`, { from: date(act.dateFrom), to: date(act.dateTo) })}</div>
        <div className="c">{t(`${KEY}betweenOrg`, { name: act.organizationName })}</div>
        <div className="c">{t(`${KEY}betweenCounterparty`, { name: act.counterpartyName })}</div>
        <div className="intro">
          {t(`${KEY}intro`, {
            org: `________________ ${act.organizationName}${inn(act.organizationInn)} ____________________`,
            cp: `________________ ${act.counterpartyName}${inn(act.counterpartyInn)} ____________________`,
          })}
        </div>
        <table>
          <colgroup>
            {[6.5, 21, 11.5, 11, 6.5, 21, 11.5, 11].map((width, index) => (
              <col key={index} style={{ width: `${width}%` }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th colSpan={4} className="side">{t(`${KEY}ourData`, { name: act.organizationName })}</th>
              <th colSpan={4} className="side">{t(`${KEY}theirData`, { name: act.counterpartyName })}</th>
            </tr>
            <tr>
              {[0, 1].flatMap((side) =>
                ["date", "document", "debit", "credit"].map((name) => <th key={`${side}-${name}`}>{t(`app.analyticReports.${name}`)}</th>),
              )}
            </tr>
          </thead>
          <tbody>
            {band(t(`${KEY}opening`), debitOf(act.openingBalance), creditOf(act.openingBalance))}
            {act.contracts.map((contract) => (
              <ContractRows key={contract.contractId ?? 0}>
                <tr className="group">
                  <td colSpan={8}>{contractName(contract, t)}</td>
                </tr>
                <tr>
                  {cells(t(`${KEY}contractOpening`), debitOf(contract.openingBalance), creditOf(contract.openingBalance), t(`${KEY}contractOpening`), false)}
                </tr>
                {contract.rows.map((row) => {
                  const name = documentName(row, t);
                  const path = documentRoute(row.documentTypeId, row.documentId);
                  return (
                    <tr key={`${row.documentTypeId}-${row.documentId}`}>
                      <td>{shortDate(row.printDate)}</td>
                      <td>{path ? <Link to={path}>{name}</Link> : name}</td>
                      <td className="n">{sum(row.debit)}</td>
                      <td className="n">{sum(row.credit)}</td>
                      <td>{fillCounterparty ? shortDate(row.printDate) : ""}</td>
                      <td>{fillCounterparty ? name : ""}</td>
                      <td className="n">{fillCounterparty ? sum(row.credit) : ""}</td>
                      <td className="n">{fillCounterparty ? sum(row.debit) : ""}</td>
                    </tr>
                  );
                })}
                <tr>{cells(t(`${KEY}contractTotal`), contract.totalDebit, contract.totalCredit, t(`${KEY}contractTotal`), fillCounterparty)}</tr>
                <tr>
                  {cells(t(`${KEY}contractClosing`), debitOf(contract.closingBalance), creditOf(contract.closingBalance), t(`${KEY}contractClosing`), false)}
                </tr>
              </ContractRows>
            ))}
            {band(t(`${KEY}turnover`), act.totalDebit, act.totalCredit)}
            {band(t(`${KEY}closing`), debitOf(act.closingBalance), creditOf(act.closingBalance))}
          </tbody>
        </table>
        <div className="end">
          {t(`${KEY}byData`, { name: act.organizationName })}
          <b>{conclusionOf(act, language, t)}</b>
        </div>
        <div className="sign">
          {signature(act.organizationName, act.director)}
          {signature(act.counterpartyName, null)}
        </div>
      </div>
    </div>
  );
}

const ContractRows = ({ children }: { children: ReactNode }) => <>{children}</>;

/** Prints the act shown on the screen, alone on its page. */
// eslint-disable-next-line react-refresh/only-export-components
export const printActSheet = (title: string) => {
  const sheet = document.querySelector("[data-reconciliation-act]");
  const win = sheet && window.open("", "_blank");
  if (!sheet || !win) return;
  const copy = sheet.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("a").forEach((link) => link.replaceWith(link.textContent ?? ""));
  win.document.title = title;
  const style = win.document.createElement("style");
  style.textContent = STYLE;
  win.document.head.append(style);
  win.document.body.append(win.document.importNode(copy, true));
  win.focus();
  win.print();
};

/** The act as a spreadsheet, laid out as it prints. */
// eslint-disable-next-line react-refresh/only-export-components
export const exportActSheet = (act: ReconciliationAct, language: ActLanguage, fillCounterparty: boolean, t: Translate, fileName: string) => {
  type Cell = string | number | null;
  const value = (x: number): Cell => x || null;
  const mirror = (x: number): Cell => (fillCounterparty ? value(x) : null);
  const line = (label: string, debit: number, credit: number, mirrored: boolean): Cell[] => [
    label, null, value(debit), value(credit), label, null, mirrored ? mirror(credit) : null, mirrored ? mirror(debit) : null,
  ];
  const balance = (label: string, amount: number) => line(label, debitOf(amount), creditOf(amount), false);
  const names = ["date", "document", "debit", "credit"].map((name) => t(`app.analyticReports.${name}`));
  const rows: Cell[][] = [
    [t(`${KEY}title`)],
    [t(`${KEY}forPeriod`, { from: date(act.dateFrom), to: date(act.dateTo) })],
    [t(`${KEY}betweenOrg`, { name: act.organizationName })],
    [t(`${KEY}betweenCounterparty`, { name: act.counterpartyName })],
    [],
    [t(`${KEY}ourData`, { name: act.organizationName }), null, null, null, t(`${KEY}theirData`, { name: act.counterpartyName })],
    [...names, ...names],
    balance(t(`${KEY}opening`), act.openingBalance),
    ...act.contracts.flatMap((contract) => [
      [contractName(contract, t)],
      balance(t(`${KEY}contractOpening`), contract.openingBalance),
      ...contract.rows.map((row): Cell[] => [
        date(row.printDate), documentName(row, t), value(row.debit), value(row.credit),
        ...(fillCounterparty ? [date(row.printDate), documentName(row, t), value(row.credit), value(row.debit)] : []),
      ]),
      line(t(`${KEY}contractTotal`), contract.totalDebit, contract.totalCredit, true),
      balance(t(`${KEY}contractClosing`), contract.closingBalance),
    ]),
    line(t(`${KEY}turnover`), act.totalDebit, act.totalCredit, false),
    balance(t(`${KEY}closing`), act.closingBalance),
    [],
    [conclusionOf(act, language, t)],
    [],
    [t(`${KEY}from`, { name: act.organizationName }), null, null, null, t(`${KEY}from`, { name: act.counterpartyName })],
    [`____________________ (${act.director ?? ""})`, null, null, null, "____________________ (____________________)"],
    [t(`${KEY}stamp`), null, null, null, t(`${KEY}stamp`)],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  Object.keys(sheet).forEach((address) => {
    if (sheet[address]?.t === "n") sheet[address].z = "#,##0.00";
  });
  sheet["!cols"] = [12, 34, 18, 18, 12, 34, 18, 18].map((wch) => ({ wch }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Akt");
  XLSX.writeFile(book, fileName);
};
