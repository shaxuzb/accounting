import { useMemo, useState } from "react";
import { Button, DatePicker, Table } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Printer } from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import type { Dayjs } from "dayjs";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import { documentRoute } from "@/shared/constants/documentRoutes";
import { getJson } from "@/modules/accountings/services/request";

interface BookDocument {
  date: string;
  documentTypeId: number;
  documentId: number;
  docNumber?: string | null;
  depositedAmount: number;
  paidAmount: number;
}

interface BookRow {
  employeeId?: number | null;
  employeeName: string;
  openingAmount: number;
  depositedAmount: number;
  paidAmount: number;
  closingAmount: number;
  documents: BookDocument[];
}

const sums = ["openingAmount", "depositedAmount", "paidAmount", "closingAmount"] as const;
type Line = Partial<Record<(typeof sums)[number], number>> & {
  key: string;
  name: string;
  to?: string | null;
  level: "employee" | "document" | "total";
  children?: Line[];
};

const money = (value?: number) =>
  value ? value.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";

/**
 * The printed form of 1C «Книга аналитического учета депонированной заработной платы»: what went to
 * the depositors' account by the pay sheet, and what was paid out of it by the month.
 */
function BookForm({ rows, from, to }: { rows: BookRow[]; from: Dayjs; to: Dayjs }) {
  const { t } = useTranslation();
  const organization = useAppSelector((state) => state.organization.name);
  const k = (key: string) => t(`payroll.depositBook.bookForm.${key}`);
  const cell = "border border-black px-1 py-0.5";
  const months = Array.from({ length: 12 }, (_, month) => dayjs().month(month).date(1).format("MMMM"));
  const closing = rows.reduce((sum, row) => sum + row.closingAmount, 0);
  return (
    <div className="deposit-book-print hidden bg-white p-4 text-[10px] text-black print:block">
      <style>{`@media print {
        @page { size: A4 landscape; margin: 8mm; }
        body * { visibility: hidden; }
        .deposit-book-print, .deposit-book-print * { visibility: visible; }
        .deposit-book-print { position: absolute; left: 0; top: 0; width: 100%; padding: 0; }
        .deposit-book-print tr { break-inside: avoid; }
      }`}</style>
      <h1 className="text-center text-sm font-bold">{k("form")}</h1>
      <div className="mb-2 text-center font-semibold">{from.format("DD.MM.YYYY")} — {to.format("DD.MM.YYYY")}</div>
      <div className="mb-2 font-semibold">{organization}</div>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={cell} rowSpan={2}>№</th>
            <th className={cell} rowSpan={2}>{k("fullName")}</th>
            <th className={cell} colSpan={3}>{k("credit")}</th>
            <th className={cell} colSpan={13}>{k("debit")}</th>
          </tr>
          <tr>{["month", "statement", "sum", "cashOrder"].map((x) => <th key={x} className={cell}>{k(x)}</th>)}
            {months.map((x) => <th key={x} className={cell}>{x}</th>)}</tr>
        </thead>
        <tbody>
          {rows.flatMap((row, index) => {
            const lines = [
              ...(row.openingAmount ? [{ key: "opening", month: t("payroll.depositBook.openingAmount"), statement: "", deposited: row.openingAmount, order: "", paid: 0, paidMonth: -1 }] : []),
              ...row.documents.map((doc) => ({
                key: `${doc.documentTypeId}-${doc.documentId}`,
                month: doc.depositedAmount ? dayjs(doc.date).format("MM.YYYY") : "",
                statement: doc.depositedAmount ? (doc.docNumber ?? `№${doc.documentId}`) : "",
                deposited: doc.depositedAmount,
                order: doc.paidAmount ? (doc.docNumber ?? `№${doc.documentId}`) : "",
                paid: doc.paidAmount,
                paidMonth: dayjs(doc.date).month(),
              })),
            ];
            return lines.map((line, lineIndex) => (
              <tr key={`${row.employeeId ?? `n${index}`}-${line.key}`}>
                {lineIndex === 0 && <td className={cell} rowSpan={lines.length}>{index + 1}</td>}
                {lineIndex === 0 && <td className={cell} rowSpan={lines.length}>{row.employeeName || t("payroll.depositBook.noEmployee")}</td>}
                <td className={cell}>{line.month}</td>
                <td className={cell}>{line.statement}</td>
                <td className={`${cell} text-right`}>{money(line.deposited)}</td>
                <td className={cell}>{line.order}</td>
                {months.map((x, month) => <td key={x} className={`${cell} text-right`}>{month === line.paidMonth ? money(line.paid) : ""}</td>)}
              </tr>
            ));
          })}
          <tr className="font-bold">
            <td className={cell} colSpan={4}>{k("balanceEnd")}</td>
            <td className={`${cell} text-right`}>{money(closing) || "-"}</td>
            <td className={cell} colSpan={13} />
          </tr>
        </tbody>
      </table>
      <div className="mt-6 flex gap-16"><span>{k("executor")} ____________________</span><span>{k("chief")} ____________________</span></div>
    </div>
  );
}

/** 1C «Книга депонентов»: the pay the employees did not take — deposited, paid out and still held (account 6720). */
export default function PayrollDepositBookPage() {
  const { t } = useTranslation();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().startOf("year"), dayjs()]);
  const params = { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") };
  const query = useQuery({
    queryKey: ["payroll", "reports", "deposit-book", params],
    queryFn: () => getJson<BookRow[]>("payroll/reports/deposit-book", params),
  });

  const lines = useMemo(() => {
    const rows = query.data ?? [];
    if (rows.length === 0) return [];
    const total = Object.fromEntries(sums.map((field) => [field, rows.reduce((s, r) => s + r[field], 0)]));
    return [
      ...rows.map((row, index): Line => ({
        key: `e${row.employeeId ?? `n${index}`}`,
        name: row.employeeName || t("payroll.depositBook.noEmployee"),
        to: row.employeeId ? `/main/hr/employees/${row.employeeId}` : null,
        level: "employee",
        openingAmount: row.openingAmount,
        depositedAmount: row.depositedAmount,
        paidAmount: row.paidAmount,
        closingAmount: row.closingAmount,
        children: row.documents.length
          ? row.documents.map((doc): Line => ({
              key: `e${row.employeeId ?? `n${index}`}-${doc.documentTypeId}-${doc.documentId}`,
              name: `${doc.docNumber ?? `№${doc.documentId}`} · ${dayjs(doc.date).format("DD.MM.YYYY")}`,
              to: documentRoute(doc.documentTypeId, doc.documentId),
              level: "document",
              depositedAmount: doc.depositedAmount,
              paidAmount: doc.paidAmount,
            }))
          : undefined,
      })),
      { ...total, key: "total", name: t("payroll.debt.total"), level: "total" } as Line,
    ];
  }, [query.data, t]);

  const columns: TableColumnsType<Line> = [
    {
      title: t("payroll.depositBook.employee"), dataIndex: "name",
      render: (name: string, row) => (row.to ? <Link className="text-primary hover:underline" to={row.to}>{name}</Link> : name),
    },
    ...sums.map((field) => ({
      title: t(`payroll.depositBook.${field}`), dataIndex: field, width: 180, align: "right" as const, render: money,
    })),
  ];

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center gap-3 border border-border p-3">
        <DatePicker.RangePicker format="DD.MM.YYYY" allowClear={false} value={range}
          onChange={(value) => value?.[0] && value[1] && setRange([value[0], value[1]])} />
        <Button icon={<Printer className="size-4" />} disabled={!query.data} onClick={() => window.print()}>{t("payroll.depositBook.bookForm.print")}</Button>
      </Card>
      <Card className="overflow-hidden border border-border">
        <Table<Line> key={`${params.from}-${params.to}-${query.dataUpdatedAt}`} rowKey="key" size="small" bordered loading={query.isFetching}
          columns={columns} dataSource={lines} pagination={false} expandable={{ defaultExpandAllRows: true }}
          scroll={{ x: 900, y: "calc(100vh - 280px)" }}
          rowClassName={(row) => (row.level === "document" ? "" : "bg-surface-secondary font-semibold")}
          locale={{ emptyText: t("payroll.depositBook.empty") }} />
      </Card>
      {query.data && <BookForm rows={query.data} from={range[0]} to={range[1]} />}
    </div>
  );
}
