import { Button, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useFormik } from "formik";
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpenText,
  Scale,
} from "lucide-react";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { documentRoute } from "@/shared/constants/documentRoutes";
import { useLinkHighlight } from "@/shared/hooks/useLinkHighlight";
import SelectCustom from "@/components/fields/SelectCustom";
import {
  chartAccountOptionLabel,
  chartAccountSelectedLabel,
  selectListEndpoints,
} from "@/shared/constants/selectLists";
import { customDate, numberSpacing } from "@/utils/utils";
import { usePersistedState, useScopedStorageKey } from "@/shared/persistence/usePersistedState";
import AccountingReportFilterBar from "../components/AccountingReportFilterBar";
import { exportReportTable, printReportTable, reportPeriodText, type ReportTable } from "../utils/reportOutput";
import { accountingReportService } from "../api";
import AccountingReportPageShell from "../components/AccountingReportPageShell";
import AccountingReportSectionCard from "../components/AccountingReportSectionCard";
import AccountingReportSummaryGrid from "../components/AccountingReportSummaryGrid";
import { useGetAccountCard } from "../hooks";
import type { AccountCardQuery, AccountCardTransaction } from "../types/type";

const initialValues: AccountCardQuery = {
  accountId: null,
  dateFrom: "",
  dateTo: "",
  page: 1,
  pageSize: 50,
};
const money = (value: number) => numberSpacing(value, undefined, true);

/** Money (50–57) and stock (10, 28, 29) accounts never stand below zero: a minus there is an error. */
const goesBelowZeroWrongly = (code?: string | null) => Boolean(code && /^(10|28|29|5[0-7])/.test(code));

export default function AccountCardPage() {
  const { t } = useTranslation();
  const filtersKey = useScopedStorageKey("report-state", "account-card");
  const [savedFilters, setSavedFilters] = usePersistedState<AccountCardQuery>(
    filtersKey,
    {},
    { debounceMs: 0 },
  );
  // opened from a link (a dashboard warning: «the account from the day it went below zero») — the link's
  // account and dates win until the user sets other filters
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedAccountId = Number(searchParams.get("accountId"));
  const filters = useMemo<AccountCardQuery>(
    () =>
      linkedAccountId > 0
        ? {
            accountId: linkedAccountId,
            // a date the link does not give stays unset (an empty one reads as an invalid date)
            ...(searchParams.get("dateFrom") ? { dateFrom: searchParams.get("dateFrom")! } : {}),
            // up to today when the link does not say
            dateTo: searchParams.get("dateTo") || dayjs().format("YYYY-MM-DD"),
            page: 1,
            pageSize: 50,
          }
        : savedFilters,
    [linkedAccountId, searchParams, savedFilters],
  );
  const setFilters = useCallback(
    (next: AccountCardQuery | ((current: AccountCardQuery) => AccountCardQuery)) => {
      const value = typeof next === "function" ? next(filters) : next;
      if (linkedAccountId > 0) setSearchParams({}, { replace: true });
      setSavedFilters(value);
    },
    [filters, linkedAccountId, setSearchParams, setSavedFilters],
  );
  const query = useGetAccountCard(filters.accountId ? filters : undefined);
  const accountCode = query.data?.accountCode;
  const formik = useFormik<AccountCardQuery>({
    initialValues: { ...initialValues, ...filters },
    enableReinitialize: true,
    onSubmit: (values) => setFilters(values.accountId ? values : {}),
  });

  const columns = useMemo<ColumnsType<AccountCardTransaction>>(
    () => [
      {
        title: t("app.reports.fields.postingDate"),
        dataIndex: "postingDate",
        width: 150,
        render: (value) => customDate(value),
      },
      {
        title: t("app.reports.fields.journalNumber"),
        dataIndex: "journalNumber",
        width: 150,
        render: (value) => value || "-",
      },
      {
        title: t("app.reports.fields.documentType"),
        dataIndex: "documentType",
        width: 190,
        render: (value, record) => {
          const path = record.documentTypeId && record.documentId ? documentRoute(record.documentTypeId, record.documentId) : null;
          return path && value ? <Link to={path}>{value}</Link> : value || "-";
        },
      },
      {
        title: t("app.reports.fields.description"),
        dataIndex: "description",
        width: 240,
        render: (value) => value || "-",
      },
      {
        title: t("openingBalance.fields.debit"),
        dataIndex: "debit",
        align: "right",
        width: 150,
        render: (value) => (
          <span className="font-medium text-brand-text tabular-nums">
            {money(value)}
          </span>
        ),
      },
      {
        title: t("openingBalance.fields.credit"),
        dataIndex: "credit",
        align: "right",
        width: 150,
        render: (value) => (
          <span className="font-medium text-warning tabular-nums">
            {money(value)}
          </span>
        ),
      },
      {
        title: t("app.reports.fields.runningBalance"),
        dataIndex: "runningBalance",
        align: "right",
        width: 170,
        // a money or stock account below zero (issued beyond what it had): red; elsewhere a credit balance is normal
        render: (value: number) => (
          <span className={`font-semibold tabular-nums ${value < 0 && goesBelowZeroWrongly(accountCode) ? "text-danger" : ""}`}>
            {money(value)}
          </span>
        ),
      },
      {
        title: t("app.reports.fields.currency"),
        dataIndex: "currency",
        width: 90,
        render: (value) => value || "-",
      },
      {
        title: t("app.reports.fields.counterparty"),
        dataIndex: "counterparty",
        width: 230,
        render: (value) => value || "-",
      },
      {
        // 1C «Карточка счета» by «Документ расчетов»: a click shows that document alone
        title: t("accountings.ledger.settlementDocument"),
        dataIndex: "settlementDocument",
        width: 240,
        render: (value: string | null, item) =>
          value && item.settlementDocumentId ? (
            <Button
              type="link"
              size="small"
              className="h-auto! p-0! whitespace-normal! text-left!"
              title={t("accountings.ledger.settlementDocumentFilter")}
              onClick={() =>
                setFilters((current) => ({
                  ...current,
                  settlementDocumentId: item.settlementDocumentId,
                  settlementDocumentName: value,
                  page: 1,
                }))
              }
            >
              {value}
            </Button>
          ) : (
            "-"
          ),
      },
    ],
    [accountCode, setFilters, t],
  );

  const data = query.data;
  const { flashing } = useLinkHighlight(Boolean(data));

  /** The whole card, not only the page shown: every entry of the period. */
  const outputTable = async (): Promise<ReportTable | null> => {
    if (!data || !filters.accountId) return null;
    const all = await accountingReportService.accountCard({ ...filters, page: 1, pageSize: 100000 });
    const rows: (string | number | null)[][] = [
      [t("app.reports.summary.openingBalance"), "", "", "", null, null, all.openingBalance],
      ...all.transactions.map((x) => [
        customDate(x.postingDate),
        `${x.documentType ?? ""} ${x.documentNumber ?? x.journalNumber ?? ""}`.trim(),
        x.description ?? "",
        x.counterparty ?? "",
        x.debit,
        x.credit,
        x.runningBalance,
      ]),
      [t("app.reports.summary.closingBalance"), "", "", "", all.totalDebit, all.totalCredit, all.closingBalance],
    ];
    return {
      fileName: `kartochka-${all.accountCode ?? ""}-${filters.dateFrom ?? ""}-${filters.dateTo ?? ""}.xlsx`,
      title: `${t("app.reports.card.title")}: ${all.accountCode ?? ""} ${all.accountName}`,
      headerLines: [reportPeriodText(all.dateFrom, all.dateTo)],
      columns: [
        t("app.reports.fields.postingDate"),
        t("app.reports.fields.documentNumber"),
        t("app.reports.fields.description"),
        t("app.reports.fields.counterparty"),
        t("app.analyticReports.debit"),
        t("app.analyticReports.credit"),
        t("app.reports.fields.runningBalance"),
      ],
      rows,
      boldRows: [0, rows.length - 1],
    };
  };

  return (
    <AccountingReportPageShell>
      <AccountingReportFilterBar 
        formik={formik}
        loading={query.isFetching}
        refreshDisabled={!filters?.accountId}
        onDateChange={(dateFrom, dateTo) => {
          const accountId = formik.values.accountId;
          if (accountId) {
            setFilters({ accountId, dateFrom, dateTo, page: 1, pageSize: 50 });
          }
        }}
        onRefresh={() => void query.refetch()}
        outputDisabled={!data}
        onExcel={() => void outputTable().then((table) => table && exportReportTable(table))}
        onPrint={() => void outputTable().then((table) => table && printReportTable(table))}
      >
        <div>
          <SelectCustom
            formik={formik}
            placeholder="app.reports.fields.account"
            fieldName="accountId"
            path={selectListEndpoints.chartAccountsSelectList}
            clearable
            search
            marginBottom="mb-0!"
            optionLabel={chartAccountOptionLabel}
            selectedLabel={chartAccountSelectedLabel}
            onChange={(value) => {
              const accountId = typeof value === "number" ? value : null;
              setFilters(
                accountId
                  ? {
                      accountId,
                      dateFrom: formik.values.dateFrom,
                      dateTo: formik.values.dateTo,
                      page: 1,
                      pageSize: 50,
                    }
                  : {},
              );
            }}
          />
        </div>
        {filters.settlementDocumentId && (
          <Tag
            closable
            color="blue"
            onClose={() =>
              setFilters((current) => ({
                ...current,
                settlementDocumentId: null,
                settlementDocumentName: null,
                page: 1,
              }))
            }
          >
            {t("accountings.ledger.settlementDocument")}:{" "}
            {filters.settlementDocumentName ?? filters.settlementDocumentId}
          </Tag>
        )}
      </AccountingReportFilterBar>

      {data && (
        <>
          <AccountingReportSummaryGrid
            items={[
              {
                label: t("app.reports.summary.openingBalance"),
                value: money(data.openingBalance),
                icon: <BookOpenText className="size-4" />,
                tone: "primary",
              },
              {
                label: t("app.reports.summary.totalDebit"),
                value: money(data.totalDebit),
                icon: <ArrowDownRight className="size-4" />,
                tone: "primary",
              },
              {
                label: t("app.reports.summary.totalCredit"),
                value: money(data.totalCredit),
                icon: <ArrowUpRight className="size-4" />,
                tone: "warning",
              },
              {
                label: t("app.reports.summary.closingBalance"),
                value: money(data.closingBalance),
                icon: <Scale className="size-4" />,
                tone: "success",
              },
            ]}
          />

          <AccountingReportSectionCard
            title={[data.accountCode, data.accountName]
              .filter(Boolean)
              .join(" — ")}
            total={t("app.reports.card.transactionsCount", {
              count: data.totalCount,
            })}
            columns={columns}
            dataSource={data.transactions}
            loading={query.isFetching}
            emptyText={t("app.reports.card.empty")}
            tone="primary"
            rowKey="id"
            // ?highlight=d18059 (a dashboard warning: the document that took the account below zero)
            onRow={(record) => ({ "data-flash": `d${record.documentId}` }) as React.HTMLAttributes<HTMLElement>}
            rowClassName={(record) => (flashing(`d${record.documentId}`) ? "row-flash" : "")}
            pagination={{
              current: data.page,
              pageSize: data.pageSize,
              total: data.totalCount,
              showSizeChanger: true,
              onChange: (page, pageSize) =>
                setFilters((current) =>
                  current ? { ...current, page, pageSize } : current,
                ),
            }}
          />
        </>
      )}
    </AccountingReportPageShell>
  );
}
