import { BarChart3, BookOpen, FilePlus2, Wrench } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { type ChartAccountItem, resolveAccountByCode, useChartAccounts } from "@/shared/hooks/useChartAccountByCode";

/**
 * 1C's section desktop («Рабочий стол» of Банк, Касса, Продажа, Покупка, Склад): under the
 * section's journal, the catalogs it uses («Справочные данные»), its documents to enter
 * («Ввести новый»), its reports by the section's accounts («Подсистемные отчеты») and its
 * service actions («Дополнительно») — so the bookkeeper never leaves the section to find them.
 */
interface DesktopLink {
  /** i18n key of the link's text */
  label: string;
  to: string;
  /** router state, e.g. a bank payment opened as an outgoing one */
  state?: unknown;
}

interface DesktopSection {
  catalogs: DesktopLink[];
  create: DesktopLink[];
  reports: DesktopLink[];
  extra?: DesktopLink[];
}

export type SectionDesktopKey = "bank" | "cash" | "sale" | "purchase" | "warehouse" | "fa" | "intangible" | "production" | "hr" | "payroll";

/** «ОСВ / Карточка / Анализ счета NNNN»: the account's analysis page, opened on that view */
const accountReport = (account: string, tab: "subkonto" | "entries" | "corr" | "months") =>
  `/main/accountings/account-analysis?account=${account}&tab=${tab}`;

const trialBalance = (account: string): DesktopLink => ({
  label: `sectionDesktop.reports.trialBalance|${account}`,
  to: accountReport(account, "subkonto"),
});
const accountCard = (account: string): DesktopLink => ({
  label: `sectionDesktop.reports.accountCard|${account}`,
  to: accountReport(account, "entries"),
});
const accountAnalysis = (account: string): DesktopLink => ({
  label: `sectionDesktop.reports.accountAnalysis|${account}`,
  to: accountReport(account, "corr"),
});

const counterparties: DesktopLink = { label: "sectionDesktop.catalogs.counterparties", to: "/main/settings/counterparty" };
const products: DesktopLink = { label: "sectionDesktop.catalogs.products", to: "/main/warehouses/products" };
const warehouses: DesktopLink = { label: "sectionDesktop.catalogs.warehouses", to: "/main/settings/warehouses" };
// 1C «Статьи движения денежных средств»
const cashFlowItems: DesktopLink = { label: "sectionDesktop.catalogs.cashFlowItems", to: "/main/accountings/reports/form-4?items=1" };
const currencyRates: DesktopLink = { label: "sectionDesktop.catalogs.currencyRates", to: "/main/accountings/currency-rates" };

const departments: DesktopLink = { label: "sectionDesktop.catalogs.departments", to: "/main/settings/departments" };
const positions: DesktopLink = { label: "sectionDesktop.catalogs.positions", to: "/main/settings/positions" };
const employees: DesktopLink = { label: "sectionDesktop.catalogs.employees", to: "/main/hr/employees" };

const SECTIONS: Record<SectionDesktopKey, DesktopSection> = {
  // 1C «Кадры»
  hr: {
    catalogs: [
      employees,
      positions,
      departments,
      { label: "sectionDesktop.catalogs.staffSchedule", to: "/main/hr/staff-schedule" },
    ],
    create: [
      { label: "sectionDesktop.create.hrOrder", to: "/main/hr/orders/add" },
      { label: "sectionDesktop.create.absence", to: "/main/hr/absences" },
      { label: "sectionDesktop.create.vacation", to: "/main/hr/vacations" },
      { label: "sectionDesktop.create.timesheet", to: "/main/payroll/timesheets/add" },
    ],
    reports: [
      { label: "hr.roster.title", to: "/main/hr/roster" },
      { label: "sectionDesktop.reports.payrollRegister", to: "/main/payroll/reports/register" },
      { label: "sectionDesktop.reports.laborStatistics", to: "/main/payroll/reports/tax" },
    ],
  },
  // 1C «Заработная плата»
  payroll: {
    catalogs: [
      employees,
      { label: "sectionDesktop.catalogs.payrollComponents", to: "/main/settings/payroll-components" },
      { label: "sectionDesktop.catalogs.payrollTaxes", to: "/main/settings/payroll-taxes" },
    ],
    create: [
      { label: "sectionDesktop.create.vacation", to: "/main/hr/vacations" },
      { label: "sectionDesktop.create.payroll", to: "/main/payroll/documents" },
      { label: "sectionDesktop.create.payrollPayment", to: "/main/payroll/payments/add" },
      { label: "sectionDesktop.create.timesheet", to: "/main/payroll/timesheets/add" },
    ],
    reports: [
      { label: "sectionDesktop.reports.payrollRegister", to: "/main/payroll/reports/register" },
      // 1C «Структура задолженности перед работниками»
      { label: "payroll.debt.title", to: "/main/payroll/reports/debt" },
      { label: "sectionDesktop.reports.payrollTaxes", to: "/main/payroll/reports/tax" },
      // 1C «Анализ расходов на оплату труда»: the accounts the pay was charged to
      accountAnalysis("6710"),
      trialBalance("6710"),
      // 1C «Книга депонентов»
      { label: "payroll.depositBook.title", to: "/main/payroll/reports/deposit-book" },
    ],
  },
  // 1C «НМА, гудвилл»
  intangible: {
    catalogs: [
      { label: "sectionDesktop.catalogs.intangibles", to: "/main/fa/intangibles" },
      { label: "sectionDesktop.catalogs.faGroups", to: "/main/settings/fa-groups" },
    ],
    create: [
      { label: "sectionDesktop.create.nmaReceipt", to: "/main/fa/receipts/add" },
      { label: "sectionDesktop.create.nmaCommissioning", to: "/main/fa/commissionings/add" },
      { label: "sectionDesktop.create.nmaDisposal", to: "/main/fa/disposals/add" },
    ],
    reports: [
      { label: "sectionDesktop.reports.faStatement", to: "/main/fa/reports?assetKindId=2" },
      trialBalance("0400"),
      trialBalance("0500"),
      trialBalance("0830"),
    ],
  },
  // 1C «Производство»
  production: {
    catalogs: [
      products,
      { label: "sectionDesktop.catalogs.productGroups", to: "/main/settings/product-groups" },
      departments,
      { label: "analyticItems.costItems", to: "/main/settings/analytic-items" },
    ],
    create: [
      { label: "sectionDesktop.create.requisition", to: "/main/production/requisitions/new" },
      { label: "sectionDesktop.create.productionReport", to: "/main/production/reports/new" },
    ],
    reports: [
      accountAnalysis("2000"),
      accountAnalysis("2300"),
      accountAnalysis("2500"),
      accountAnalysis("9400"),
      trialBalance("2100"),
      trialBalance("2800"),
    ],
  },
  // 1C «Основные средства»
  fa: {
    catalogs: [
      { label: "sectionDesktop.catalogs.faAssets", to: "/main/fa/assets" },
      { label: "sectionDesktop.catalogs.faGroups", to: "/main/settings/fa-groups" },
      { label: "sectionDesktop.catalogs.intangibles", to: "/main/fa/intangibles" },
    ],
    create: [
      { label: "sectionDesktop.create.faReceipt", to: "/main/fa/receipts/add" },
      { label: "sectionDesktop.create.faCommissioning", to: "/main/fa/commissionings/add" },
      { label: "sectionDesktop.create.faMovement", to: "/main/fa/movements/add" },
      { label: "sectionDesktop.create.faModernization", to: "/main/fa/modernizations/new" },
      { label: "sectionDesktop.create.faInventory", to: "/main/fa/inventories/new" },
      { label: "sectionDesktop.create.faDisposal", to: "/main/fa/disposals/add" },
    ],
    reports: [
      { label: "sectionDesktop.reports.faDepreciation", to: "/main/fa/depreciation" },
      { label: "sectionDesktop.reports.faStatement", to: "/main/fa/reports" },
      { label: "sectionDesktop.reports.faBook", to: "/main/fa/reports?tab=book" },
      trialBalance("0100"),
      trialBalance("0200"),
      trialBalance("0820"),
    ],
  },
  bank: {
    catalogs: [
      counterparties,
      { label: "sectionDesktop.catalogs.orgBankAccounts", to: "/main/settings/org-bank-accounts" },
      { label: "sectionDesktop.catalogs.counterpartyBankAccounts", to: "/main/settings/counterparty-bank-accounts" },
      cashFlowItems,
      currencyRates,
    ],
    create: [
      { label: "sectionDesktop.create.bankOut", to: "/main/bank/add", state: { prefill: { directionId: -1, operationTypeId: 2 } } },
      { label: "sectionDesktop.create.bankIn", to: "/main/bank/add", state: { prefill: { directionId: 1, operationTypeId: 1 } } },
    ],
    reports: [accountCard("5110"), trialBalance("5110"), accountAnalysis("5110"), { label: "sectionDesktop.reports.bankReport", to: "/main/reports/bank" }],
    extra: [
      { label: "sectionDesktop.extra.bankImport", to: "/main/bank/import" },
      { label: "sectionDesktop.extra.loanContracts", to: "/main/bank/loan-contracts" },
    ],
  },
  cash: {
    catalogs: [
      counterparties,
      employees,
      { label: "sectionDesktop.catalogs.cashBoxes", to: "/main/settings/cash-boxes" },
      // 1C «Статьи движения денежных средств»
      cashFlowItems,
      currencyRates,
    ],
    create: [
      { label: "sectionDesktop.create.pko", to: "/main/cash-operationses/cash-documents/pko/add" },
      { label: "sectionDesktop.create.rko", to: "/main/cash-operationses/cash-documents/rko/add" },
      { label: "sectionDesktop.create.expenseReport", to: "/main/cash-operationses/expense-reports/new" },
      { label: "sectionDesktop.create.cashCollection", to: "/main/cash-operationses/cash-collection/add" },
    ],
    reports: [
      { label: "sectionDesktop.reports.cashBook", to: "/main/cash-operationses/cash-book" },
      { label: "sectionDesktop.reports.cashReport", to: "/main/reports/cash" },
      accountCard("5010"),
      trialBalance("5010"),
      accountAnalysis("5010"),
      trialBalance("4200"),
    ],
  },
  sale: {
    catalogs: [products, counterparties, warehouses, { label: "sectionDesktop.catalogs.saleContracts", to: "/main/sales/contracts" }],
    create: [
      { label: "sectionDesktop.create.sale", to: "/main/sales/sale/add" },
      { label: "sectionDesktop.create.invoice", to: "/main/sales/invoices/new" },
      { label: "sectionDesktop.create.commissionReport", to: "/main/sales/commission-reports/new" },
      { label: "sectionDesktop.create.retailSale", to: "/main/sales/retail-sale/add" },
      { label: "sectionDesktop.create.saleReturn", to: "/main/sales/sale-returns/new" },
    ],
    reports: [
      { label: "sectionDesktop.reports.salesReport", to: "/main/reports/sales" },
      { label: "sectionDesktop.reports.vatRegister", to: "/main/accountings/tax-reports/vat-register" },
      { label: "sectionDesktop.reports.receivable", to: "/main/reports/receivable" },
      trialBalance("4010"),
      trialBalance("2900"),
      trialBalance("2800"),
    ],
  },
  purchase: {
    catalogs: [products, counterparties, warehouses, { label: "sectionDesktop.catalogs.purchaseContracts", to: "/main/purchases/contracts" }],
    create: [
      { label: "sectionDesktop.create.powerOfAttorney", to: "/main/purchases/powers-of-attorney/new" },
      { label: "sectionDesktop.create.purchase", to: "/main/purchases/purchase/import" },
      { label: "sectionDesktop.create.extraCost", to: "/main/purchases/extra-costs/new" },
      { label: "sectionDesktop.create.customs", to: "/main/purchases/customs-declarations/new" },
      { label: "sectionDesktop.create.purchaseReturn", to: "/main/purchases/purchase-returns/new" },
      { label: "sectionDesktop.create.committentReport", to: "/main/purchases/committent-reports/new" },
    ],
    reports: [
      { label: "sectionDesktop.reports.purchaseReport", to: "/main/reports/purchase" },
      // 1C «Журнал учета полученных счетов-фактур»: table 1 of the register is the received invoices
      { label: "sectionDesktop.reports.vatRegister", to: "/main/accountings/tax-reports/vat-register" },
      { label: "sectionDesktop.reports.payable", to: "/main/reports/payable" },
      trialBalance("6010"),
      trialBalance("2900"),
      trialBalance("1000"),
    ],
  },
  warehouse: {
    catalogs: [products, warehouses],
    create: [
      { label: "sectionDesktop.create.inventoryCount", to: "/main/warehouses/inventory-counts/add" },
      // 1C «Оприходование товаров» and «Списание товаров»: one document with the kind chosen
      { label: "sectionDesktop.create.goodsReceipt", to: "/main/warehouses/inventory-adjustments/add?type=POSITIVE_ADJUSTMENT" },
      { label: "sectionDesktop.create.goodsWriteOff", to: "/main/warehouses/inventory-adjustments/add?type=WRITE_OFF" },
      { label: "sectionDesktop.create.transfer", to: "/main/warehouses/transfers/add" },
      { label: "sectionDesktop.create.assembly", to: "/main/warehouses/assemblies/new" },
    ],
    reports: [
      { label: "sectionDesktop.reports.stockTurnover", to: "/main/warehouses/stock-turnover" },
      trialBalance("1000"),
      trialBalance("2900"),
      trialBalance("2800"),
    ],
  },
};

function Block({ icon, title, links, chart }: { icon: ReactNode; title: string; links: DesktopLink[]; chart?: ChartAccountItem[] }) {
  const { t } = useTranslation();
  // an account report is named by the account it actually opens; one the chart lacks stays
  // listed as in 1C (muted), its page offering to add the account from the standard chart
  const shown = links.map((link) => {
    const [key, code] = link.label.split("|");
    if (!code) return { link, key, account: undefined as string | undefined, missing: false };
    const found = chart ? resolveAccountByCode(chart, code) : undefined;
    return { link, key, account: found?.number ?? code, missing: Boolean(chart) && !found };
  });
  if (!shown.length) return null;
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary-text">
        {icon}
        {title}
      </div>
      <ul className="space-y-1 border-l border-border pl-3">
        {shown.map(({ link, key, account, missing }) => {
          return (
            <li key={`${link.label}-${link.to}`}>
              <Link
                to={link.to}
                state={link.state}
                title={missing ? t("sectionDesktop.accountMissing", { code: account }) : undefined}
                className={`text-sm hover:underline ${missing ? "text-secondary-text" : "text-primary"}`}
              >
                {t(key, { account })}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function SectionDesktop({ section }: { section: SectionDesktopKey }) {
  const { t } = useTranslation();
  const config = SECTIONS[section];
  const chart = useChartAccounts().data;
  return (
    <div className="grid gap-6 rounded-xl border border-border bg-white p-4 sm:grid-cols-2 xl:grid-cols-4 dark:bg-transparent">
      <Block icon={<BookOpen className="size-4" />} title={t("sectionDesktop.catalogsTitle")} links={config.catalogs} />
      <Block icon={<FilePlus2 className="size-4" />} title={t("sectionDesktop.createTitle")} links={config.create} />
      <Block icon={<BarChart3 className="size-4" />} title={t("sectionDesktop.reportsTitle")} links={config.reports} chart={chart} />
      {config.extra && <Block icon={<Wrench className="size-4" />} title={t("sectionDesktop.extraTitle")} links={config.extra} />}
    </div>
  );
}
