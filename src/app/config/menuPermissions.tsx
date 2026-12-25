import { purchasePermissions } from "@/modules/purchase/pages/purchase";
import type { MenuRole } from "@/shared/types";
import {
  Banknote,
  BookOpen,
  Box,
  Briefcase,
  Building,
  Building2,
  CalendarOff,
  ContactRound,
  CreditCard,
  GitBranch,
  Handshake,
  Landmark,
  LayoutDashboard,
  ReceiptText,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  // Boxes,
  Tag,
  TrendingUp,
  Users,
  Wallet,
  Warehouse,
  PlugZap,
  Boxes,
  BadgeDollarSign,
  SlidersHorizontal,
  Percent,
  KeyRound,
  UserCheck,
  FileSignature,
  ChartColumnBig,
  Factory,
  Hash,
  FolderTree,
  Ruler,
  Printer,
  ListTree,
  Activity,
  ScrollText,
} from "lucide-react";
import { productionDocs } from "@/modules/production/constants";
import { salePermissions } from "@/modules/sale";
import { retailSalePermissions } from "@/modules/sale/pages/retail-sale/constants/permissions";
import { productPermissions } from "@/modules/warehouse/pages/products/constants/permissions";
import {
  inventoryAdjustmentPermissions,
  inventoryCountPermissions,
  warehouseTransferPermissions,
} from "@/modules/warehouse";
import { bankPermissions } from "@/modules/bank";
import { settingsBankPermissions } from "@/modules/settings/pages/bank/constants/permissions";
import { pricingConditionPermissions } from "@/modules/settings/pages/pricingCondition/constants/permissions";
import { saleConditionPermissions } from "@/modules/settings/pages/saleCondition/constants/permissions";
import { contractPermissions } from "@/modules/contract/constants/permissions";
import { contractTemplatePermissions } from "@/modules/settings/pages/contractTemplates/constants";
import { openingBalancePermissions } from "@/modules/settings/pages/openingBalance/constants/permissions";
import { openingInventoryPermissions } from "@/modules/settings/pages/openingInventory/constants/permissions";
import { integrationPermissions } from "@/modules/settings/pages/integrations/constants/permissions";
import {
  payrollDocumentPermissions,
  payrollPaymentPermissions,
  payrollPeriodPermissions,
  payrollReportPermissions,
  payrollTimesheetPermissions,
} from "@/modules/payroll/constants/permissions";
import {
  hrAbsencePermissions,
  hrEmployeePermissions,
  hrOrderPermissions,
} from "@/modules/hr/constants/permissions";
import { payrollComponentPermissions } from "@/modules/settings/pages/payrollComponents/constants/permissions";
import { payrollTaxDefinitionPermissions } from "@/modules/settings/pages/payrollTaxDefinitions/constants/permissions";
import { fiscalCashRegisterPermissions } from "@/modules/settings/pages/fiscalCashRegister/constants/permissions";
import { cashCollectionPermissions } from "@/modules/cashoperation/pages/cash-collection/constants/permissions";
import { cashDocumentPermissions } from "@/modules/cashoperation/pages/cash-document/constants/permissions";
import { paymentAcceptancePointOperationPermissions } from "@/modules/cashoperation/pages/payment-acceptance-point-operation/constants/permissions";
import { cashFiscalTransferPermissions } from "@/modules/cashoperation/pages/cash-fiscal-transfer/constants/permissions";
import { cashBookPermissions } from "@/modules/cashoperation";
import {
  faAssetPermissions,
  faDisposalPermissions,
  faDepreciationPermissions,
  faMovementPermissions,
  faReceiptPermissions,
  faRevaluationPermissions,
  faCommissioningPermissions,
  faModernizationPermissions,
  faInventoryPermissions,
} from "@/modules/fa";
import { accountingReportPermissions } from "@/modules/accountings/pages/accounting-report/constants/permissions";
import { ledgerPermissions } from "@/modules/accountings/pages/ledger/constants/permissions";
import { trialBalancePermissions } from "@/modules/accountings/pages/trial-balance/constants/permissions";
import {
  currencyRatePermissions,
  currencyRevaluationPermissions,
} from "@/modules/accountings/pages/currency/constants";
import { paymentAcceptancePointPermissions } from "@/modules/cashoperation/pages/paymentAcceptancePoint/constants/permissions";
import { rentalContractPermissions } from "@/modules/rental/pages/contracts/constants/permissions";
import { rentalAccrualPermissions } from "@/modules/rental/pages/accruals/constants/permissions";
import { dashboardPermissions } from "@/modules/dashboard/constants/permissions";
import { regulatedObligationSettingPermissions } from "@/modules/settings/pages/regulatedObligationSettings/constants/permissions";
import { accountingPolicyPermissions } from "@/modules/settings/pages/accountingPolicy/constants/permissions";
import { operationalReportPermissions } from "@/modules/reports";

interface MainMenu {
  TOP: MenuRole[];
  BOTTOM: MenuRole[];
  SETTINGS: MenuRole[];
}

export const settingsViewPermissions = [
  "ROLE_VIEW",
  "USER_VIEW",
  "USER_ACTIVITY_VIEW",
  "AUDIT_LOG_VIEW",
  "ORGANIZATION_VIEW",
  "COUNTERPARTY_CARD_VIEW",
  "DEPARTMENT_VIEW",
  "BRANCH_VIEW",
  "CHART_ACCOUNT_VIEW",
  // the settings cards of document numbers, units, product accounts and FA groups
  "ORGANIZATION_UPDATE",
  "PRODUCT_VIEW",
  "DOCUMENT_ACCOUNT_SETTING_VIEW",
  "FA_ASSET_VIEW",
  settingsBankPermissions.view,
  bankPermissions.view,
  "COUNTERPARTY_BANK_ACCOUNT_VIEW",
  "ORG_BANK_ACCOUNT_VIEW",
  "POSITION_VIEW",
  "PRODUCT_GROUP_VIEW",
  "CASH_BOX_VIEW",
  fiscalCashRegisterPermissions.view,
  "COUNTERPARTY_CONTACT_VIEW",
  "WAREHOUSE_VIEW",
  purchasePermissions.view,
  pricingConditionPermissions.view,
  saleConditionPermissions.view,
  openingBalancePermissions.view,
  openingInventoryPermissions.view,
  integrationPermissions.view,
  payrollTaxDefinitionPermissions.view,
  payrollComponentPermissions.view,
  regulatedObligationSettingPermissions.view,
  accountingPolicyPermissions.view,
  contractPermissions.view,
  contractTemplatePermissions.view,
] as const;

/** Whether a menu item is shown: by its permission, or any of its permissions. */
export const canSeeMenuItem = (item: { code?: string; codes?: string[] }, permissions: readonly string[]) =>
  (item.codes ?? (item.code ? [item.code] : [])).some((code) => permissions.includes(code));

export const menuPermissions: MainMenu = {
  TOP: [
    {
      code: dashboardPermissions.view,
      linkData: {
        path: "dashboard",
        title: "menu.dashboard",
      },
      iconName: <LayoutDashboard className="size-5" />,
    },
    {
      code: "PUBLIC",
      linkData: {
        path: "manual",
        title: "manual.title",
      },
      iconName: <BookOpen className="size-5" />,
    },
    {
      code: "DROPDOWN",
      iconName: <ShoppingCart className="size-5" />,
      dropdown: true,
      dropdownName: "purchase.title",
      linkData: {
        path: "purchases",
        title: "purchase.title",
      },
      items: [
        {
          code: purchasePermissions.view,
          linkData: {
            path: "purchase",
            title: "purchase.title",
          },
        },
        {
          code: "RETURN_DOC_VIEW",
          linkData: { path: "purchase-returns", title: "returnDoc.kinds.toSupplier" },
        },
        {
          code: "PURCHASE_EXTRA_COST_VIEW",
          linkData: { path: "extra-costs", title: "extraCost.title" },
        },
        {
          code: "CORRECTION_DOC_VIEW",
          linkData: { path: "corrections", title: "correction.purchase.title" },
        },
        {
          code: "CUSTOMS_DECLARATION_VIEW",
          linkData: { path: "customs-declarations", title: "customs.title" },
        },
        {
          // 1C keeps «Акт сверки» in both «Покупка» and «Продажа»; it reads the ledger, as the analytic reports do
          code: accountingReportPermissions.accountTurnover,
          linkData: { path: "reconciliation-act", title: "app.menu.reconciliationAct" },
        },
        {
          code: "POWER_OF_ATTORNEY_VIEW",
          linkData: { path: "powers-of-attorney", title: "powerOfAttorney.title" },
        },
        {
          code: "COMMISSION_REPORT_VIEW",
          linkData: { path: "committent-reports", title: "commissionReport.toCommittentTitle" },
        },
        {
          code: contractPermissions.view,
          linkData: {
            path: "contracts",
            title: "contract.purchaseTitle",
          },
        },
      ],
    },

    {
      code: "DROPDOWN",
      iconName: <Box className="size-5" />,
      dropdown: true,
      dropdownName: "app.menu.warehouseGroup",
      linkData: {
        path: "warehouses",
        title: "app.menu.warehouseGroup",
      },
      items: [
        {
          // the stock list (the route asks for the stock summary, not the products' view)
          code: "PRODUCT_STOCK_GET_PRODUCT_SUMMARY",
          linkData: {
            path: "warehouse",
            title: "app.menu.warehouse",
          },
        },
        {
          code: productPermissions.view,
          linkData: {
            path: "products",
            title: "products.title",
          },
        },
        {
          code: warehouseTransferPermissions.view,
          linkData: {
            path: "transfers",
            title: "app.menu.transfers",
          },
        },
        {
          code: inventoryCountPermissions.view,
          linkData: {
            path: "inventory-counts",
            title: "app.menu.inventory",
          },
        },
        {
          code: inventoryAdjustmentPermissions.view,
          linkData: {
            path: "inventory-adjustments",
            title: "app.menu.adjustment",
          },
        },
        {
          code: "INVENTORY_CONVERSION_VIEW",
          linkData: { path: "assemblies", title: "conversion.assembly.title" },
        },
        {
          code: "INVENTORY_CONVERSION_VIEW",
          linkData: { path: "regradings", title: "conversion.regrading.title" },
        },
        {
          code: "INVENTORY_CONVERSION_VIEW",
          linkData: { path: "account-transfers", title: "conversion.accounts.title" },
        },
        {
          code: "MATERIALS_IN_USE_VIEW",
          linkData: { path: "materials-in-use", title: "materialsInUse.titles.1" },
        },
        {
          code: "MATERIALS_IN_USE_VIEW",
          linkData: { path: "materials-write-offs", title: "materialsInUse.titles.2" },
        },
        {
          code: "MATERIALS_IN_USE_VIEW",
          linkData: { path: "materials-returns", title: "materialsInUse.titles.3" },
        },
        {
          code: "MATERIALS_IN_USE_VIEW",
          linkData: { path: "in-use-balance", title: "materialsInUse.balanceTitle" },
        },
        {
          code: "WAREHOUSE_REPORT_STOCK_TURNOVER",
          linkData: { path: "stock-turnover", title: "stockTurnover.title" },
        },
        {
          code: "PRICE_TYPE_VIEW",
          linkData: { path: "price-types", title: "priceType.title" },
        },
        {
          code: "PRICE_SETTING_VIEW",
          linkData: { path: "price-settings", title: "priceSetting.title" },
        },
        {
          code: "RETAIL_REVALUATION_VIEW",
          linkData: {
            path: "retail-revaluations",
            title: "retailRevaluation.title",
          },
        },
      ],
    },
    {
      // 1C «Производство»: materials to production, products out of it
      code: "DROPDOWN",
      iconName: <Factory className="size-5" />,
      dropdown: true,
      dropdownName: "production.title",
      linkData: {
        path: "production",
        title: "production.title",
      },
      items: [
        {
          code: productionDocs.requisition.permissions.view,
          linkData: { path: "requisitions", title: "production.requisition.title" },
        },
        {
          code: productionDocs.report.permissions.view,
          linkData: { path: "reports", title: "production.report.title" },
        },
      ],
    },
    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "bank.title",
      iconName: <Landmark className="size-5" />,
      linkData: {
        path: "bank",
        title: "bank.title",
      },
      items: [
        {
          code: contractPermissions.view,
          linkData: { path: "loan-contracts", title: "contract.loanTitle" },
        },
        {
          // the bank operations are the section's own page (/main/bank)
          code: "BANK_OPERATION_VIEW",
          linkData: { path: "", title: "bank.operationsTitle" },
        },
      ],
    },
    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "app.menu.cash",
      iconName: <Banknote className="size-5" />,
      linkData: {
        path: "cash-operationses",
        title: "app.menu.cash",
      },
      items: [
        // 1C «Приходный / Расходный кассовый ордер» — every cash movement starts here
        {
          code: cashDocumentPermissions.view,
          linkData: {
            path: "cash-documents/pko",
            title: "app.menu.incomeOrders",
          },
        },
        {
          code: cashDocumentPermissions.view,
          linkData: {
            path: "cash-documents/rko",
            title: "app.menu.expenseOrders",
          },
        },
        {
          code: cashBookPermissions.view,
          linkData: {
            path: "cash-book",
            title: "app.menu.cashBook",
          },
        },
        {
          code: paymentAcceptancePointPermissions.view,
          linkData: {
            path: "payment-acceptance-points",
            title: "app.menu.paymentAcceptancePoints",
          },
        },
        {
          code: cashCollectionPermissions.view,
          linkData: { path: "cash-collection", title: "cash.collection.title" },
        },
        {
          code: "MANUAL_ENTRY_VIEW",
          linkData: { path: "expense-reports", title: "expenseReport.title" },
        },
        {
          code: paymentAcceptancePointOperationPermissions.view,
          linkData: {
            path: "payment-acceptance-point-operations",
            title: "cash.paymentAcceptancePointOperation.title",
          },
        },
        {
          code: cashFiscalTransferPermissions.view,
          linkData: {
            path: "cash-fiscal-transfers",
            title: "cash.fiscalTransfer.title",
          },
        },
      ],
    },

    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "app.accounting.sidebarTitle",
      iconName: <ReceiptText className="size-5" />,
      linkData: {
        path: "accountings",
        title: "app.accounting.sidebarTitle",
      },
      items: [
        {
          // every accounting report has its own permission: the item opens the first one allowed
          code: accountingReportPermissions.balanceSheet,
          codes: Object.values(accountingReportPermissions),
          linkData: {
            path: "reports",
            title: "app.accounting.reports",
          },
        },
        {
          code: ledgerPermissions.view,
          linkData: {
            path: "ledger",
            title: "app.accounting.ledger",
          },
        },
        {
          code: accountingReportPermissions.journal,
          linkData: {
            path: "document-journal",
            title: "app.documentJournal.title",
          },
        },
        {
          code: trialBalancePermissions.view,
          linkData: {
            path: "trial-balance",
            title: "app.accounting.trialBalance",
          },
        },
        {
          code: accountingReportPermissions.incomeStatement,
          linkData: {
            path: "tax-reports/vat-return",
            title: "app.taxReports.title",
          },
        },
        {
          code: "MANUAL_ENTRY_VIEW",
          linkData: {
            path: "manual-entries",
            title: "manualEntries.title",
          },
        },
        {
          code: "ACCOUNTING_PERIOD_CLOSE",
          linkData: {
            path: "deferred-expenses",
            title: "deferredExpenses.title",
          },
        },
        {
          code: "ACCOUNTING_PERIOD_CLOSE",
          linkData: {
            path: "periods",
            title: "periods.title",
          },
        },
        {
          code: currencyRevaluationPermissions.view,
          linkData: {
            path: "currency-revaluation",
            title: "currency.revaluation.title",
          },
        },
        {
          code: currencyRatePermissions.view,
          linkData: {
            path: "currency-rates",
            title: "currency.rates.title",
          },
        },
        // {
        //   code: auditLogPermissions.view,
        //   linkData: {
        //     path: "audit-log",
        //     title: "Audit log",
        //   },
        // },
        // {
        //   code: repostPermissions.update,
        //   linkData: {
        //     path: "repost",
        //     title: "Repost",
        //   },
        // },
      ],
    },
    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "reports.title",
      iconName: <ChartColumnBig className="size-5" />,
      linkData: {
        path: "reports",
        title: "reports.title",
      },
      items: [
        {
          code: accountingReportPermissions.accountTurnover,
          linkData: { path: "manager", title: "reports.pages.manager" },
        },
        {
          code: operationalReportPermissions.sales.view,
          linkData: { path: "sales", title: "reports.pages.sales" },
        },
        {
          code: operationalReportPermissions.purchase.view,
          linkData: { path: "purchase", title: "reports.pages.purchase" },
        },
        {
          code: operationalReportPermissions.receivable.view,
          linkData: { path: "receivable", title: "reports.pages.receivable" },
        },
        {
          code: operationalReportPermissions.payable.view,
          linkData: { path: "payable", title: "reports.pages.payable" },
        },
        {
          code: operationalReportPermissions.receivable.view,
          linkData: { path: "receivable-aging", title: "reports.pages.receivableAging" },
        },
        {
          code: operationalReportPermissions.payable.view,
          linkData: { path: "payable-aging", title: "reports.pages.payableAging" },
        },
        {
          code: operationalReportPermissions.bank.view,
          linkData: { path: "bank", title: "reports.pages.bank" },
        },
        {
          code: operationalReportPermissions.cash.view,
          linkData: { path: "cash", title: "reports.pages.cash" },
        },
        {
          code: operationalReportPermissions.warehouseTransfers.view,
          linkData: {
            path: "warehouse-transfers",
            title: "reports.pages.warehouseTransfers",
          },
        },
        {
          code: operationalReportPermissions.inventoryCounts.view,
          linkData: {
            path: "inventory-counts",
            title: "reports.pages.inventoryCounts",
          },
        },
      ],
    },
    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "fa.title",
      iconName: <Boxes className="size-5" />,
      linkData: {
        path: "fa",
        title: "fa.title",
      },
      items: [
        {
          code: faAssetPermissions.view,
          linkData: {
            path: "assets",
            title: "fa.entities.assets",
          },
        },
        {
          code: faAssetPermissions.view,
          linkData: {
            path: "intangibles",
            title: "fa.entities.intangibles",
          },
        },
        {
          code: faReceiptPermissions.view,
          linkData: {
            path: "receipts",
            title: "fa.entities.receipts",
          },
        },
        {
          code: faCommissioningPermissions.view,
          linkData: {
            path: "commissionings",
            title: "fa.entities.commissionings",
          },
        },
        {
          code: faMovementPermissions.view,
          linkData: {
            path: "movements",
            title: "fa.entities.movements",
          },
        },
        {
          code: faRevaluationPermissions.view,
          linkData: {
            path: "revaluations",
            title: "fa.entities.revaluations",
          },
        },
        {
          code: faModernizationPermissions.view,
          linkData: {
            path: "modernizations",
            title: "fa.entities.modernizations",
          },
        },
        {
          code: faInventoryPermissions.view,
          linkData: {
            path: "inventories",
            title: "fa.entities.inventories",
          },
        },
        {
          code: faDisposalPermissions.view,
          linkData: {
            path: "disposals",
            title: "fa.entities.disposals",
          },
        },
        {
          code: faDepreciationPermissions.view,
          linkData: {
            path: "depreciation",
            title: "fa.entities.depreciation",
          },
        },
        {
          code: faAssetPermissions.view,
          linkData: {
            path: "reports",
            title: "faReports.title",
          },
        },
      ],
    },

    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "app.menu.sales",
      iconName: <ShoppingBag className="size-5" />,
      linkData: {
        path: "sales",
        title: "app.menu.sales",
      },
      items: [
        {
          code: "SALE_INVOICE_VIEW",
          linkData: { path: "invoices", title: "saleInvoice.title" },
        },
        {
          code: salePermissions.view,
          linkData: {
            path: "sale",
            title: "app.menu.salesList",
          },
        },
        {
          // 1C «Оказание услуг»: one service to many counterparties
          code: salePermissions.view,
          linkData: { path: "services", title: "saleService.title" },
        },
        {
          code: retailSalePermissions.view,
          linkData: {
            path: "retail-sale",
            title: "app.menu.retailSales",
          },
        },
        {
          // 1C keeps «Акт сверки» in both «Покупка» and «Продажа»; it reads the ledger, as the analytic reports do
          code: accountingReportPermissions.accountTurnover,
          linkData: { path: "reconciliation-act", title: "app.menu.reconciliationAct" },
        },
        {
          code: "RETURN_DOC_VIEW",
          linkData: { path: "sale-returns", title: "returnDoc.kinds.fromCustomer" },
        },
        {
          code: "RETURN_DOC_VIEW",
          linkData: { path: "retail-returns", title: "returnDoc.kinds.fromRetail" },
        },
        {
          code: "CORRECTION_DOC_VIEW",
          linkData: { path: "corrections", title: "correction.sale.title" },
        },
        {
          code: "COMMISSION_REPORT_VIEW",
          linkData: { path: "commission-reports", title: "commissionReport.fromAgentTitle" },
        },

        {
          code: contractPermissions.view,
          linkData: {
            path: "contracts",
            title: "contract.saleTitle",
          },
        },
      ],
    },

    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "hr.title",
      iconName: <ContactRound className="size-5" />,
      linkData: {
        path: "hr",
        title: "hr.title",
      },
      items: [
        {
          code: hrEmployeePermissions.view,
          linkData: {
            path: "employees",
            title: "hr.employees.title",
          },
        },
        {
          code: hrAbsencePermissions.view,
          iconName: <CalendarOff className="size-4" />,
          linkData: {
            path: "absences",
            title: "hr.absences.title",
          },
        },
        {
          code: payrollDocumentPermissions.view,
          iconName: <CalendarOff className="size-4" />,
          linkData: {
            path: "vacations",
            title: "payroll.leave.vacations",
          },
        },
        {
          code: hrOrderPermissions.view,
          iconName: <ReceiptText className="size-4" />,
          linkData: {
            path: "orders",
            title: "hr.orders.title",
          },
        },
        {
          code: hrEmployeePermissions.view,
          iconName: <ReceiptText className="size-4" />,
          linkData: {
            path: "staff-schedule",
            title: "hr.staff.title",
          },
        },
        {
          code: hrEmployeePermissions.view,
          iconName: <ReceiptText className="size-4" />,
          linkData: {
            path: "roster",
            title: "hr.roster.title",
          },
        },
        {
          code: hrEmployeePermissions.view,
          iconName: <ReceiptText className="size-4" />,
          linkData: {
            path: "changes",
            title: "hr.changes.title",
          },
        },
      ],
    },
    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "payroll.title",
      iconName: <BadgeDollarSign className="size-5" />,
      linkData: {
        path: "payroll",
        title: "payroll.title",
      },
      items: [
        {
          code: payrollPeriodPermissions.view,
          linkData: {
            path: "periods",
            title: "payroll.periods.title",
          },
        },
        {
          code: payrollTimesheetPermissions.view,
          linkData: {
            path: "timesheets",
            title: "payroll.timesheets.title",
          },
        },
        {
          code: payrollDocumentPermissions.view,
          linkData: {
            path: "documents",
            title: "payroll.documents.title",
          },
        },
        {
          code: payrollPaymentPermissions.view,
          linkData: {
            path: "payments",
            title: "payroll.payments.title",
          },
        },
        {
          code: payrollReportPermissions.view,
          linkData: {
            path: "reports/register",
            title: "payroll.reports.registerTitle",
          },
        },
        {
          code: payrollReportPermissions.view,
          linkData: {
            path: "reports/summary",
            title: "payroll.summary.title",
          },
        },
        {
          code: payrollReportPermissions.view,
          linkData: {
            path: "reports/debt",
            title: "payroll.debt.title",
          },
        },
        {
          code: payrollReportPermissions.view,
          linkData: {
            path: "reports/deposit-book",
            title: "payroll.depositBook.title",
          },
        },
        {
          code: payrollReportPermissions.view,
          linkData: {
            path: "reports/tax",
            title: "payroll.taxReports.title",
          },
        },
        // A payslip is always one employee's row of the general register, so it is opened
        // from there (PayrollRegisterReportPage links every employee to it) rather than
        // from the sidebar, where it would ask for a period and an employee again.
      ],
    },
    {
      code: "DROPDOWN",
      dropdown: true,
      dropdownName: "rental.title",
      iconName: <KeyRound className="size-5" />,
      linkData: {
        path: "rentals",
        title: "rental.title",
      },
      items: [
        {
          code: rentalContractPermissions.view,
          linkData: { path: "contracts", title: "rental.contracts.title" },
        },
        {
          code: rentalAccrualPermissions.view,
          linkData: { path: "accruals", title: "rental.accruals.title" },
        },
      ],
    },
    // {
    //   code: "Ss",
    //   linkData: {
    //     path: "dashboard/finan",
    //     title: "Hisobotlar",
    //   },
    //   iconName: <ChartColumnBig className="size-5" />,
    // },
    {
      code: "SETTINGS",
      linkData: {
        path: "settings",
        title: "settings.title",
      },
      iconName: <Settings className="size-5" />,
    },
  ],
  BOTTOM: [
    {
      code: "SETTINGS",
      linkData: {
        path: "settings",
        title: "app.menu.company",
      },
      iconName: <Building2 className="size-5" />,
    },
  ],
  SETTINGS: [
    {
      code: "ROLE_VIEW",
      iconName: <ShieldCheck className="size-5" />,
      linkData: {
        path: "role",
        title: "settings.entities.roles",
        // img: role,
        description: "settings.descriptions.roles",
      },
    },
    {
      code: "USER_VIEW",
      iconName: <Users className="size-5" />,
      linkData: {
        path: "users",
        title: "settings.entities.users",
        // img: role,
        description: "settings.descriptions.users",
      },
    },
    {
      code: "USER_ACTIVITY_VIEW",
      iconName: <Activity className="size-5" />,
      linkData: {
        path: "user-activity",
        title: "activity.title",
        description: "activity.description",
      },
    },
    {
      code: "AUDIT_LOG_VIEW",
      iconName: <ScrollText className="size-5" />,
      linkData: {
        path: "audit-journal",
        title: "audit.journal.title",
        description: "audit.journal.description",
      },
    },
    {
      code: "ORGANIZATION_VIEW",
      iconName: <Building2 className="size-5" />,
      linkData: {
        path: "organizations",
        title: "settings.entities.organizations",
        // img: role,
        description: "settings.descriptions.organizations",
      },
    },
    {
      code: "COUNTERPARTY_CARD_VIEW",
      iconName: <Handshake className="size-5" />,
      linkData: {
        path: "counterparty",
        title: "settings.entities.counterparty",
        // img: role,
        description: "settings.descriptions.counterparty",
      },
    },
    {
      code: "DEPARTMENT_VIEW",
      iconName: <Building className="size-5" />,
      linkData: {
        path: "departments",
        title: "settings.entities.departments",
        // img: role,
        description: "settings.descriptions.departments",
      },
    },
    {
      code: "BRANCH_VIEW",
      iconName: <GitBranch className="size-5" />,
      linkData: {
        path: "branches",
        title: "settings.entities.branches",
        // img: role,
        description: "settings.descriptions.branches",
      },
    },
    {
      code: "CHART_ACCOUNT_VIEW",
      iconName: <ListTree className="size-5" />,
      linkData: {
        path: "chart-accounts",
        title: "settings.entities.chartAccounts",
        // img: role,
        description: "settings.descriptions.chartAccounts",
      },
    },
    {
      code: "CHART_ACCOUNT_VIEW",
      iconName: <ListTree className="size-5" />,
      linkData: {
        path: "analytic-items",
        title: "analyticItems.title",
        description: "analyticItems.description",
      },
    },
    {
      code: regulatedObligationSettingPermissions.view,
      iconName: <BadgeDollarSign className="size-5" />,
      linkData: {
        path: "regulated-obligation-settings",
        title: "settings.entities.regulatedObligationSettings",
        description: "settings.descriptions.regulatedObligationSettings",
      },
    },
    {
      code: accountingPolicyPermissions.view,
      iconName: <SlidersHorizontal className="size-5" />,
      linkData: {
        path: "accounting-policy",
        title: "settings.entities.accountingPolicy",
        description: "settings.descriptions.accountingPolicy",
      },
    },
    {
      code: "CHART_ACCOUNT_VIEW",
      iconName: <BookOpen className="size-5" />,
      linkData: {
        path: "document-account-settings",
        title: "settings.entities.documentAccountSettings",
        description: "settings.descriptions.documentAccountSettings",
      },
    },
    {
      code: "ORGANIZATION_UPDATE",
      iconName: <Hash className="size-5" />,
      linkData: {
        path: "document-numbers",
        title: "settings.entities.documentNumbers",
        description: "settings.descriptions.documentNumbers",
      },
    },
    {
      code: "PRODUCT_VIEW",
      iconName: <Ruler className="size-5" />,
      linkData: {
        path: "units",
        title: "settings.entities.units",
        description: "settings.descriptions.units",
      },
    },
    {
      code: "DOCUMENT_ACCOUNT_SETTING_VIEW",
      iconName: <Boxes className="size-5" />,
      linkData: {
        path: "product-accounts",
        title: "settings.entities.productAccounts",
        description: "settings.descriptions.productAccounts",
      },
    },
    {
      code: "FA_ASSET_VIEW",
      iconName: <FolderTree className="size-5" />,
      linkData: {
        path: "fa-groups",
        title: "settings.entities.faGroups",
        description: "settings.descriptions.faGroups",
      },
    },
    {
      code: openingBalancePermissions.view,
      iconName: <Scale className="size-5" />,
      linkData: {
        path: "opening-balances",
        title: "settings.entities.openingBalance",
        description: "settings.descriptions.openingBalance",
      },
    },
    {
      code: openingInventoryPermissions.view,
      iconName: <Box className="size-5" />,
      linkData: {
        path: "opening-inventory",
        title: "settings.entities.openingInventory",
        description: "settings.descriptions.openingInventory",
      },
    },
    {
      code: openingBalancePermissions.view,
      iconName: <Factory className="size-5" />,
      linkData: {
        path: "opening-assets",
        title: "settings.entities.openingAssets",
        description: "settings.descriptions.openingAssets",
      },
    },

    {
      code: "COUNTERPARTY_BANK_ACCOUNT_VIEW",
      iconName: <Landmark className="size-5" />,
      linkData: {
        path: "counterparty-bank-accounts",
        title: "settings.entities.bankAccounts",
        // img: role,
        description: "settings.descriptions.bankAccounts",
      },
    },
    {
      code: "ORG_BANK_ACCOUNT_VIEW",
      iconName: <Wallet className="size-5" />,
      linkData: {
        path: "org-bank-accounts",
        title: "settings.entities.orgBankAccounts",
        // img: role,
        description: "settings.descriptions.orgBankAccounts",
      },
    },
    {
      code: "POSITION_VIEW",
      iconName: <Briefcase className="size-5" />,
      linkData: {
        path: "positions",
        title: "settings.entities.positions",
        // img: role,
        description: "settings.descriptions.positions",
      },
    },
    {
      code: "PRODUCT_GROUP_VIEW",
      iconName: <FolderTree className="size-5" />,
      linkData: {
        path: "product-groups",
        title: "settings.entities.productGroups",
        // img: role,
        description: "settings.descriptions.productGroups",
      },
    },
    {
      code: "CASH_BOX_VIEW",
      iconName: <CreditCard className="size-5" />,
      linkData: {
        path: "cash-boxes",
        title: "settings.entities.cashBox",
        // img: role,
        description: "settings.descriptions.cashBox",
      },
    },
    {
      code: fiscalCashRegisterPermissions.view,
      iconName: <Printer className="size-5" />,
      linkData: {
        path: "fiscal-cash-registers",
        title: "settings.entities.fiscalCashRegisters",
        description: "settings.descriptions.fiscalCashRegisters",
      },
    },
    {
      code: "COUNTERPARTY_CONTACT_VIEW",
      iconName: <ContactRound className="size-5" />,
      linkData: {
        path: "counterparty-contacts",
        title: "settings.entities.counterpartyContacts",
        // img: role,
        description: "settings.descriptions.counterpartyContacts",
      },
    },
    {
      code: "WAREHOUSE_VIEW",
      iconName: <Warehouse className="size-5" />,
      linkData: {
        path: "warehouses",
        title: "settings.entities.warehouse",
        // img: role,
        description: "settings.descriptions.warehouse",
      },
    },
    {
      code: settingsBankPermissions.view,
      iconName: <Landmark className="size-5" />,
      linkData: {
        path: "banks",
        title: "settings.entities.banks",
        description: "settings.descriptions.banks",
      },
    },
    {
      code: pricingConditionPermissions.view,
      iconName: <Tag className="size-5" />,
      linkData: {
        path: "pricing-conditions",
        title: "settings.entities.pricingConditions",
        description: "settings.descriptions.pricingConditions",
      },
    },
    {
      code: saleConditionPermissions.view,
      iconName: <TrendingUp className="size-5" />,
      linkData: {
        path: "sale-conditions",
        title: "settings.entities.saleConditions",
        description: "settings.descriptions.saleConditions",
      },
    },
    {
      code: payrollComponentPermissions.view,
      iconName: <SlidersHorizontal className="size-5" />,
      linkData: {
        path: "payroll-components",
        title: "payroll.components.title",
        description: "payroll.components.description",
      },
    },
    {
      code: payrollTaxDefinitionPermissions.view,
      iconName: <Percent className="size-5" />,
      linkData: {
        path: "payroll-taxes",
        title: "payroll.taxes.title",
        description: "payroll.taxes.description",
      },
    },
    {
      code: contractTemplatePermissions.view,
      iconName: <FileSignature className="size-5" />,
      linkData: {
        path: "contract-templates",
        title: "contractTemplates.title",
        description: "contractTemplates.description",
      },
    },
    {
      code: contractPermissions.view,
      iconName: <UserCheck className="size-5" />,
      linkData: {
        path: "contract-responsible-persons",
        title: "contract.responsiblePersons.title",
        description: "contract.responsiblePersons.description",
      },
    },
    {
      code: integrationPermissions.view,
      iconName: <PlugZap className="size-5" />,
      linkData: {
        path: "integrations",
        title: "settings.integrations.title",
        description: "settings.integrations.description",
      },
    },
  ],
};
