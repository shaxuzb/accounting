import { Alert, Button, Col, DatePicker, Form, InputNumber, Modal, Popconfirm, Row, Segmented, Spin, Statistic, Table, Tag, Upload } from "antd";
import type { TableColumnsType } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormik } from "formik";
import { Calculator, FileSpreadsheet, Plus, Save, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import * as XLSX from "xlsx";
import dayjs from "@/config/dayjs";
import SelectCustom from "@/components/fields/SelectCustom";
import { chartAccountSelectDisplayConfig, selectListEndpoints } from "@/shared/constants/selectLists";
import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { contractPermissions } from "../constants/permissions";

type Method = "ANNUITY" | "EQUAL" | "MANUAL";
type RowStatus = "PAID" | "PARTIAL" | "OVERDUE" | "DUE";

interface LoanRow {
  lineNo: number;
  paymentDate: string;
  principal: number;
  interest: number;
  balance: number;
  principalPaid: number;
  interestPaid: number;
  principalPaidUzs: number;
  interestPaidUzs: number;
  status: RowStatus;
}

interface LoanMovement {
  date: string;
  docNumber?: string | null;
  source: "BANK" | "CASH" | "OPENING" | "TERMS";
  operationKindId: number;
  amountUzs: number;
  amountInCurrency?: number | null;
  rate?: number | null;
}

interface LoanSibling {
  contractId: number;
  contractNumber?: string | null;
  contractDate: string;
  receivedUzs: number;
  principalPaidUzs: number;
}

interface Loan {
  exists: boolean;
  /** Where the suggested amount is from: the contract, the receipt, or what was still owed when the books started. */
  amountSource?: "CONTRACT" | "RECEIVED" | "OPENING" | null;
  receiptMissing: boolean;
  otherContracts: LoanSibling[];
  contractNumber?: string | null;
  lenderName?: string | null;
  currencyId: number;
  currencyCode?: string | null;
  amount: number;
  annualRate: number;
  termMonths: number;
  issueDate: string;
  firstPaymentDate: string;
  scheduleMethod: Method;
  principalAccountId?: number | null;
  interestPayableAccountId?: number | null;
  interestExpenseAccountId?: number | null;
  conversionAccountId?: number | null;
  comment?: string | null;
  totalPrincipal: number;
  totalInterest: number;
  received: number;
  principalPaid: number;
  interestPaid: number;
  principalLeft: number;
  receivedUzs: number;
  principalPaidUzs: number;
  interestPaidUzs: number;
  rateDifferenceUzs: number;
  movements: LoanMovement[];
  uncountedPayments: number;
  payments: LoanRow[];
}

interface Terms {
  amount: number | null;
  annualRate: number | null;
  termMonths: number | null;
  issueDate: string;
  firstPaymentDate: string;
  scheduleMethod: Method;
  principalAccountId: number | null;
  interestPayableAccountId: number | null;
  interestExpenseAccountId: number | null;
  conversionAccountId: number | null;
  comment: string;
}

interface EditRow {
  key: number;
  paymentDate: string;
  principal: number;
  interest: number;
}

const L = "contract.loan";
const money = (value: number | null | undefined) =>
  value === null || value === undefined ? "—" : Number(value).toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const statusColor: Record<RowStatus, string> = { PAID: "green", PARTIAL: "gold", OVERDUE: "red", DUE: "default" };

/** Chart accounts of the given prefixes (68/78 for the debt, 69 the interest, 96 the expenses). */
function AccountField({
  formik,
  fieldName,
  label,
  prefixes,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formik: any;
  fieldName: string;
  label: string;
  prefixes: string[];
}) {
  return (
    <SelectCustom
      formik={formik}
      fieldName={fieldName}
      label={label}
      path={selectListEndpoints.chartAccountsSelectList}
      displayConfig={chartAccountSelectDisplayConfig}
      search
      clearable
      optional
      getFirst={false}
      autoSelectSingle={false}
      filterOption={(item) => {
        const number = String(item.number ?? "");
        if (!number || (item as { isGroup?: boolean }).isGroup) return false;
        return prefixes.some((prefix) => number.startsWith(prefix));
      }}
    />
  );
}

/** Reads a bank's schedule from Excel: the first sheet, a date column and the principal and interest columns. */
function readSchedule(file: File): Promise<EditRow[]> {
  return file.arrayBuffer().then((buffer) => {
    const book = XLSX.read(buffer, { cellDates: true });
    const sheet = book.Sheets[book.SheetNames[0]];
    const table = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true });
    const rows: EditRow[] = [];
    const number = (value: unknown) => {
      if (typeof value === "number") return value;
      const parsed = Number(String(value ?? "").replace(/\s/g, "").replace(",", "."));
      return Number.isFinite(parsed) ? parsed : NaN;
    };
    const date = (value: unknown) => {
      if (value instanceof Date) return dayjs(value);
      const text = String(value ?? "").trim();
      const parsed = dayjs(text, ["DD.MM.YYYY", "D.M.YYYY", "YYYY-MM-DD", "DD/MM/YYYY"], true);
      return parsed.isValid() ? parsed : null;
    };
    for (const line of table) {
      if (!Array.isArray(line)) continue;
      // the row's date is its first date cell; the two numbers after it are the principal and the interest
      const at = line.findIndex((cell) => date(cell) !== null);
      if (at < 0) continue;
      const numbers = line.slice(at + 1).map(number).filter((value) => !Number.isNaN(value));
      if (numbers.length < 2) continue;
      rows.push({ key: rows.length + 1, paymentDate: date(line[at])!.format("YYYY-MM-DD"), principal: numbers[0], interest: numbers[1] });
    }
    return rows;
  });
}

/**
 * A loan kept by its contract: the terms, the schedule — the bank's, entered by hand or from Excel,
 * or worked out (an annuity or equal parts) and corrected — and what the posted bank payments have
 * paid of each row. The month close books each row's interest (Dt 9610 Kt 6920 / 6925); a loan in a
 * foreign currency is revalued at each month end (NSBU 22).
 */
export default function LoanScheduleModal({ contractId, open, onClose }: { contractId: number | null; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const queryKey = ["contract-loan", contractId];
  const { data, isLoading, dataUpdatedAt } = useQuery({
    queryKey,
    queryFn: () => $axiosPrivate.get<Loan>(`contracts/${contractId}/loan`).then((res) => res.data),
    enabled: open && contractId !== null,
  });
  return (
    <Modal
      title={`${t(`${L}.title`)}${data?.contractNumber ? ` — ${data.contractNumber}` : ""}${data?.lenderName ? ` (${data.lenderName})` : ""}`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={1150}
      destroyOnHidden
    >
      <Spin spinning={isLoading}>
        {data && contractId !== null && <LoanEditor key={dataUpdatedAt} contractId={contractId} data={data} />}
      </Spin>
    </Modal>
  );
}

const rowsOf = (loan: Loan): EditRow[] | null =>
  loan.exists || loan.payments.length > 0
    ? loan.payments.map((row) => ({ key: row.lineNo, paymentDate: row.paymentDate, principal: Number(row.principal), interest: Number(row.interest) }))
    : null;

function LoanEditor({ contractId, data }: { contractId: number; data: Loan }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions ?? []);
  const canChange = permissions.includes(contractPermissions.update);
  const path = `contracts/${contractId}/loan`;
  const queryKey = ["contract-loan", contractId];
  const [rows, setRows] = useState<EditRow[] | null>(() => rowsOf(data));
  const [preview, setPreview] = useState<Loan | null>(null);

  const formik = useFormik<Terms>({
    initialValues: {
      amount: data.exists || Number(data.amount) > 0 ? Number(data.amount) : null,
      annualRate: Number(data.annualRate),
      termMonths: Number(data.termMonths),
      issueDate: data.issueDate,
      firstPaymentDate: data.firstPaymentDate,
      scheduleMethod: data.scheduleMethod,
      principalAccountId: data.principalAccountId ?? null,
      interestPayableAccountId: data.interestPayableAccountId ?? null,
      interestExpenseAccountId: data.interestExpenseAccountId ?? null,
      conversionAccountId: data.conversionAccountId ?? null,
      comment: data.comment ?? "",
    },
    onSubmit: () => undefined,
  });

  const payload = (withRows: boolean) => ({
    ...formik.values,
    amount: Number(formik.values.amount ?? 0),
    annualRate: Number(formik.values.annualRate ?? 0),
    termMonths: Number(formik.values.termMonths ?? 0),
    payments: withRows && rows ? rows.map(({ paymentDate, principal, interest }) => ({ paymentDate, principal, interest })) : null,
  });

  const calculate = useMutation({
    mutationFn: (withRows: boolean) => $axiosPrivate.post<Loan>(`${path}/preview`, payload(withRows)).then((res) => res.data),
    onSuccess: (result, withRows) => {
      setPreview(result);
      if (!withRows)
        setRows(result.payments.map((row) => ({ key: row.lineNo, paymentDate: row.paymentDate, principal: Number(row.principal), interest: Number(row.interest) })));
    },
    onError: errorHandlers,
  });
  const save = useMutation({
    mutationFn: () => $axiosPrivate.put(path, payload(true)),
    onSuccess: async () => {
      toast.success(t("settings.messages.updated"));
      await queryClient.invalidateQueries({ queryKey });
    },
    onError: errorHandlers,
  });
  const remove = useMutation({
    mutationFn: () => $axiosPrivate.delete(path),
    onSuccess: async () => {
      toast.success(t("settings.messages.deleted"));
      await queryClient.invalidateQueries({ queryKey });
    },
    onError: errorHandlers,
  });

  const shown = preview ?? data;
  const currency = shown?.currencyCode ?? "";
  const repaidOver = Number(shown.principalLeft) < 0;
  const isCurrencyLoan = Number(shown?.currencyId ?? 1) > 1;
  const statusByLine = useMemo(() => new Map((shown?.payments ?? []).map((row) => [row.lineNo, row])), [shown]);
  const editable = canChange && rows !== null;
  const principalSum = (rows ?? []).reduce((sum, row) => sum + Number(row.principal || 0), 0);
  const interestSum = (rows ?? []).reduce((sum, row) => sum + Number(row.interest || 0), 0);
  const amount = Number(formik.values.amount ?? 0);
  const mismatch = rows !== null && amount > 0 && Math.abs(principalSum - amount) >= 0.005;

  const setRow = (key: number, patch: Partial<EditRow>) => setRows((current) => (current ?? []).map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const sorted = [...(rows ?? [])].sort((a, b) => a.paymentDate.localeCompare(b.paymentDate));
  const tableRows = sorted.map((row, index) => ({
    ...row,
    lineNo: index + 1,
    balance: amount - sorted.slice(0, index + 1).reduce((sum, x) => sum + Number(x.principal || 0), 0),
    state: statusByLine.get(index + 1),
  }));

  const columns: TableColumnsType<(typeof tableRows)[number]> = [
    { title: "№", dataIndex: "lineNo", width: 50, align: "center" },
    {
      title: t(`${L}.date`),
      width: 150,
      render: (_, row) =>
        editable ? (
          <DatePicker
            value={dayjs(row.paymentDate)}
            format="DD.MM.YYYY"
            allowClear={false}
            onChange={(value) => value && setRow(row.key, { paymentDate: value.format("YYYY-MM-DD") })}
          />
        ) : (
          dayjs(row.paymentDate).format("DD.MM.YYYY")
        ),
    },
    {
      title: `${t(`${L}.principal`)} ${currency}`,
      align: "right",
      render: (_, row) =>
        editable ? (
          <InputNumber className="w-36" min={0} precision={2} value={row.principal} onChange={(value) => setRow(row.key, { principal: Number(value ?? 0) })} />
        ) : (
          money(row.principal)
        ),
    },
    {
      title: `${t(`${L}.interest`)} ${currency}`,
      align: "right",
      render: (_, row) =>
        editable ? (
          <InputNumber className="w-32" min={0} precision={2} value={row.interest} onChange={(value) => setRow(row.key, { interest: Number(value ?? 0) })} />
        ) : (
          money(row.interest)
        ),
    },
    { title: t(`${L}.payment`), align: "right", render: (_, row) => money(Number(row.principal || 0) + Number(row.interest || 0)) },
    { title: t(`${L}.balance`), align: "right", render: (_, row) => money(row.balance) },
    {
      title: isCurrencyLoan ? `${t(`${L}.paid`)} ${currency}` : t(`${L}.paid`),
      align: "right",
      render: (_, row) => (row.state ? money(Number(row.state.principalPaid) + Number(row.state.interestPaid)) : "—"),
    },
    ...(isCurrencyLoan
      ? [
          {
            title: t(`${L}.paidUzs`),
            align: "right" as const,
            render: (_: unknown, row: (typeof tableRows)[number]) =>
              row.state ? money(Number(row.state.principalPaidUzs) + Number(row.state.interestPaidUzs)) : "—",
          },
        ]
      : []),
    {
      title: t(`${L}.status`),
      align: "center",
      render: (_, row) => (row.state ? <Tag color={statusColor[row.state.status]}>{t(`${L}.statuses.${row.state.status}`)}</Tag> : null),
    },
    ...(editable
      ? [
          {
            title: "",
            width: 50,
            render: (_: unknown, row: (typeof tableRows)[number]) => (
              <Button type="text" danger icon={<Trash2 size={16} />} onClick={() => setRows((current) => (current ?? []).filter((x) => x.key !== row.key))} />
            ),
          },
        ]
      : []),
  ];

  return (
    <>
        <p className="mb-3 text-sm text-secondary-text">{t(`${L}.intro`)}</p>
        <Form layout="vertical">
          <Row gutter={[12, 0]}>
            <Col span={6}>
              <Form.Item label={`${t(`${L}.amount`)} ${currency}`} required
                extra={data.amountSource && Number(formik.values.amount) === Number(data.amount) ? t(`${L}.amountFrom.${data.amountSource}`) : undefined}>
                <InputNumber style={{ width: "100%" }} min={0} precision={2} disabled={!canChange} value={formik.values.amount}
                  onChange={(value) => void formik.setFieldValue("amount", value)} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item label={t(`${L}.annualRate`)}>
                <InputNumber style={{ width: "100%" }} min={0} max={100} precision={4} addonAfter="%" disabled={!canChange} value={formik.values.annualRate}
                  onChange={(value) => void formik.setFieldValue("annualRate", value)} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item label={t(`${L}.termMonths`)}>
                <InputNumber style={{ width: "100%" }} min={1} max={600} precision={0} disabled={!canChange} value={formik.values.termMonths}
                  onChange={(value) => {
                    void formik.setFieldValue("termMonths", value);
                    // the suggested debt account follows the term (over a year — 7810 / 7815): left empty, the save picks it
                    if (!data.exists && formik.values.principalAccountId === data.principalAccountId && (Number(value) > 12) !== (Number(data.termMonths) > 12))
                      void formik.setFieldValue("principalAccountId", null);
                    else if (!data.exists && formik.values.principalAccountId === null && (Number(value) > 12) === (Number(data.termMonths) > 12))
                      void formik.setFieldValue("principalAccountId", data.principalAccountId ?? null);
                  }} />
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item label={t(`${L}.issueDate`)}>
                <DatePicker className="w-full" format="DD.MM.YYYY" allowClear={false} disabled={!canChange} value={dayjs(formik.values.issueDate)}
                  onChange={(value) => value && void formik.setFieldValue("issueDate", value.format("YYYY-MM-DD"))} />
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item label={t(`${L}.firstPaymentDate`)}>
                <DatePicker className="w-full" format="DD.MM.YYYY" allowClear={false} disabled={!canChange} value={dayjs(formik.values.firstPaymentDate)}
                  onChange={(value) => value && void formik.setFieldValue("firstPaymentDate", value.format("YYYY-MM-DD"))} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <AccountField formik={formik} fieldName="principalAccountId" label={`${L}.principalAccount`} prefixes={["68", "78"]} />
            </Col>
            <Col span={6}>
              <AccountField formik={formik} fieldName="interestPayableAccountId" label={`${L}.interestPayableAccount`} prefixes={["69"]} />
            </Col>
            <Col span={6}>
              <AccountField formik={formik} fieldName="interestExpenseAccountId" label={`${L}.interestExpenseAccount`} prefixes={["96"]} />
            </Col>
            <Col span={6}>
              <AccountField formik={formik} fieldName="conversionAccountId" label={`${L}.conversionAccount`} prefixes={["96"]} />
            </Col>
          </Row>
        </Form>

        {canChange && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Segmented<Method>
              value={formik.values.scheduleMethod === "MANUAL" ? "ANNUITY" : formik.values.scheduleMethod}
              options={[
                { value: "ANNUITY", label: t(`${L}.methods.ANNUITY`) },
                { value: "EQUAL", label: t(`${L}.methods.EQUAL`) },
              ]}
              onChange={(value) => void formik.setFieldValue("scheduleMethod", value)}
            />
            <Button icon={<Calculator size={16} />} loading={calculate.isPending} disabled={!formik.values.amount}
              onClick={() => calculate.mutate(false)}>
              {t(`${L}.calculate`)}
            </Button>
            <Upload
              accept=".xlsx,.xls,.csv"
              showUploadList={false}
              beforeUpload={(file) => {
                void readSchedule(file).then((read) => {
                  if (read.length === 0) {
                    toast.error(t(`${L}.excelEmpty`));
                    return;
                  }
                  setRows(read);
                  void formik.setFieldValue("scheduleMethod", "MANUAL");
                  if (!formik.values.amount) void formik.setFieldValue("amount", read.reduce((sum, row) => sum + row.principal, 0));
                  setPreview(null);
                  toast.success(t(`${L}.excelRead`, { count: read.length }));
                });
                return false;
              }}
            >
              <Button icon={<FileSpreadsheet size={16} />}>{t(`${L}.fromExcel`)}</Button>
            </Upload>
            <Button icon={<Plus size={16} />}
              onClick={() => {
                const last = sorted[sorted.length - 1];
                setRows([...(rows ?? []), {
                  key: Date.now(),
                  paymentDate: (last ? dayjs(last.paymentDate).add(1, "month") : dayjs(formik.values.firstPaymentDate)).format("YYYY-MM-DD"),
                  principal: 0,
                  interest: 0,
                }]);
                void formik.setFieldValue("scheduleMethod", "MANUAL");
              }}>
              {t(`${L}.addRow`)}
            </Button>
            <Button type="primary" icon={<Save size={16} />} loading={save.isPending} disabled={!rows || rows.length === 0 || mismatch}
              onClick={() => save.mutate()}>
              {t(`${L}.save`)}
            </Button>
            {data?.exists && (
              <Popconfirm title={t(`${L}.deleteConfirm`)} onConfirm={() => remove.mutate()}>
                <Button danger icon={<Trash2 size={16} />} loading={remove.isPending}>{t(`${L}.delete`)}</Button>
              </Popconfirm>
            )}
          </div>
        )}

        {mismatch && (
          <Alert className="mb-3" type="warning" showIcon
            message={t(`${L}.mismatch`, { rows: money(principalSum), amount: money(amount) })} />
        )}
        {Boolean(shown?.uncountedPayments) && (
          <Alert className="mb-3" type="info" showIcon message={t(`${L}.uncounted`, { count: shown?.uncountedPayments })} />
        )}

        {repaidOver && (
          <Alert style={{ marginBottom: 16 }} type="warning" showIcon
            message={t(shown.receiptMissing ? `${L}.receiptMissing` : `${L}.receiptShort`)}
            description={
              shown.otherContracts.length === 0 ? t(`${L}.noOtherContracts`) : (
                <>
                  <p className="mb-2">{t(`${L}.otherContracts`)}</p>
                  <Table<LoanSibling>
                    size="small"
                    rowKey="contractId"
                    dataSource={shown.otherContracts}
                    pagination={false}
                    columns={[
                      { title: t(`${L}.contract`), render: (_, row) => `№ ${row.contractNumber ?? "—"} (${dayjs(row.contractDate).format("DD.MM.YYYY")})` },
                      { title: `${t(`${L}.received`)}, UZS`, align: "right", render: (_, row) => money(row.receivedUzs) },
                      { title: `${t(`${L}.principalPaid`)}, UZS`, align: "right", render: (_, row) => money(row.principalPaidUzs) },
                    ]}
                  />
                </>
              )
            } />
        )}

        {shown?.exists !== undefined && (
          <Row gutter={16} className="mb-3">
            <Col span={4}><Statistic title={t(`${L}.totalPrincipal`)} value={money(principalSum)} suffix={currency} valueStyle={{ fontSize: 16 }} /></Col>
            <Col span={4}><Statistic title={t(`${L}.totalInterest`)} value={money(interestSum)} suffix={currency} valueStyle={{ fontSize: 16 }} /></Col>
            <Col span={4}><Statistic title={t(`${L}.received`)} value={money(shown.received)} suffix={currency} valueStyle={{ fontSize: 16 }} /></Col>
            <Col span={4}><Statistic title={t(`${L}.principalPaid`)} value={money(shown.principalPaid)} suffix={currency} valueStyle={{ fontSize: 16 }} /></Col>
            <Col span={4}><Statistic title={t(`${L}.interestPaid`)} value={money(shown.interestPaid)} suffix={currency} valueStyle={{ fontSize: 16 }} /></Col>
            <Col span={4}><Statistic title={t(`${L}.principalLeft`)} value={shown.receiptMissing ? "—" : money(shown.principalLeft)} suffix={shown.receiptMissing ? undefined : currency} valueStyle={{ fontSize: 16, fontWeight: 600 }} /></Col>
          </Row>
        )}
        {isCurrencyLoan && shown?.exists !== undefined && (
          <Row gutter={16} className="mb-3">
            <Col span={6}><Statistic title={t(`${L}.receivedUzs`)} value={money(shown.receivedUzs)} suffix="UZS" valueStyle={{ fontSize: 16 }} /></Col>
            <Col span={6}><Statistic title={t(`${L}.principalPaidUzs`)} value={money(shown.principalPaidUzs)} suffix="UZS" valueStyle={{ fontSize: 16 }} /></Col>
            <Col span={6}><Statistic title={t(`${L}.interestPaidUzs`)} value={money(shown.interestPaidUzs)} suffix="UZS" valueStyle={{ fontSize: 16 }} /></Col>
            <Col span={6}>
              <Statistic
                title={t(`${L}.rateDifference`)}
                value={money(shown.rateDifferenceUzs)}
                suffix="UZS"
                valueStyle={{ fontSize: 16, fontWeight: 600, color: Number(shown.rateDifferenceUzs) > 0 ? "#cf1322" : Number(shown.rateDifferenceUzs) < 0 ? "#389e0d" : undefined }}
              />
            </Col>
          </Row>
        )}

        <Table
          size="small"
          rowKey="key"
          columns={columns}
          dataSource={tableRows}
          pagination={false}
          scroll={{ y: 420, x: "max-content" }}
          locale={{ emptyText: t(`${L}.empty`) }}
        />

        {(shown?.movements?.length ?? 0) > 0 && (
          <>
            <h4 className="mb-2 mt-4 font-semibold">{t(`${L}.movements`)}</h4>
            <Table<LoanMovement>
              size="small"
              rowKey={(row, index) => `${row.source}-${row.docNumber}-${index}`}
              dataSource={shown?.movements ?? []}
              pagination={false}
              columns={[
                { title: t(`${L}.date`), render: (_, row) => dayjs(row.date).format("DD.MM.YYYY"), width: 110 },
                { title: t(`${L}.docNumber`), dataIndex: "docNumber", width: 110 },
                { title: t(`${L}.source`), render: (_, row) => t(`${L}.sources.${row.source}`), width: 220 },
                { title: t(`${L}.kind`), render: (_, row) => t(row.source === "OPENING" && row.operationKindId === 4 ? `${L}.principalLeft` : `${L}.kinds.${row.operationKindId}`) },
                { title: t(`${L}.amountUzs`), align: "right", render: (_, row) => money(row.amountUzs) },
                ...(isCurrencyLoan
                  ? [
                      { title: `${t(`${L}.amountInCurrency`)} ${currency}`, align: "right" as const, render: (_: unknown, row: LoanMovement) => money(row.amountInCurrency) },
                      { title: t(`${L}.rate`), align: "right" as const, render: (_: unknown, row: LoanMovement) => (row.rate ? Number(row.rate).toLocaleString("ru-RU", { maximumFractionDigits: 4 }) : "—") },
                    ]
                  : []),
              ]}
            />
          </>
        )}
    </>
  );
}
