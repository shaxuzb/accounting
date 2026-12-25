import type { ManualSection } from "../types";

/**
 * The manual's sections in the order of the app's menu, with every article planned. An
 * article listed here without content (see articles/index.ts) shows as «tez orada».
 */
export const manualSections: ManualSection[] = [
  {
    id: "start",
    title: "Asosiy boşlaniş",
    icon: "rocket",
    articles: [
      { id: "start/interface", title: "Tizimga kiriş va interfeys" },
      { id: "start/organization", title: "Taşkilot ma'lumotlari" },
      { id: "start/accounting-policy", title: "Hisob siyosati" },
      { id: "start/chart-of-accounts", title: "Hisoblar rejasi" },
      { id: "start/document-accounts", title: "Hujjat hisoblari sozlamasi" },
      { id: "start/opening-balances", title: "Boşlanğiç qoldiqlar" },
    ],
  },
  {
    id: "purchases",
    title: "Xaridlar",
    icon: "cart",
    articles: [
      { id: "purchases/purchase", title: "Sotib oliş (tovar va xizmat kirimi)" },
      { id: "purchases/supplier-return", title: "Yetkazib beruvçiga qaytariş" },
      { id: "purchases/extra-costs", title: "Qöşimça xarajatlar" },
      { id: "purchases/customs", title: "Bojxona deklaratsiyasi" },
      { id: "purchases/contracts", title: "Şartnomalar" },
    ],
  },
  {
    id: "warehouse",
    title: "Ombor",
    icon: "box",
    articles: [
      { id: "warehouse/products", title: "Tovarlar va xizmatlar" },
      { id: "warehouse/stock", title: "Ombordagi qoldiqlar" },
      { id: "warehouse/transfers", title: "Omborlararo köçiriş" },
      { id: "warehouse/inventory", title: "Inventarizatsiya" },
      { id: "warehouse/adjustment", title: "Ortiqça va kamomadni rasmiylaştiriş" },
    ],
  },
  {
    id: "sales",
    title: "Sotuv",
    icon: "bag",
    articles: [
      { id: "sales/sale", title: "Sotuv" },
      { id: "sales/retail", title: "Çakana sotuv" },
      { id: "sales/customer-return", title: "Xaridordan qaytariş" },
      { id: "sales/retail-return", title: "Çakana xaridordan qaytariş" },
    ],
  },
  {
    id: "bank",
    title: "Bank",
    icon: "bank",
    articles: [
      { id: "bank/operations", title: "Bank operatsiyalari" },
      { id: "bank/statement-import", title: "Bank köçirmasini import qiliş" },
      { id: "bank/currency", title: "Valyutadagi tölovlar va kurs farqi" },
    ],
  },
  {
    id: "cash",
    title: "Kassa",
    icon: "cash",
    articles: [
      { id: "cash/income", title: "Kirim orderi" },
      { id: "cash/expense", title: "Çiqim orderi" },
      { id: "cash/book", title: "Kassa kitobi" },
      { id: "cash/collection", title: "Inkassatsiya" },
      { id: "cash/expense-report", title: "Bönak hisoboti" },
      { id: "cash/acceptance-points", title: "Tölov qabul qiliş nuqtalari" },
    ],
  },
  {
    id: "accounting",
    title: "Buxgalteriya",
    icon: "book",
    articles: [
      { id: "accounting/journal", title: "Provodkalar jurnali" },
      { id: "accounting/ledger", title: "Boş kitob va hisob kartoçkasi" },
      { id: "accounting/trial-balance", title: "Aylanma-saldo vedomosti" },
      { id: "accounting/manual-entry", title: "Qölda provodka" },
      { id: "accounting/deferred-expenses", title: "Kelgusi davr xarajatlari" },
      { id: "accounting/period-close", title: "Oyni yopiş" },
      { id: "accounting/revaluation", title: "Valyuta qayta baholaş" },
      { id: "accounting/repost", title: "Hujjatlarni qayta ötkaziş" },
    ],
  },
  {
    id: "reports",
    title: "Hisobotlar",
    icon: "chart",
    articles: [
      { id: "reports/sales", title: "Sotuv hisoboti" },
      { id: "reports/purchases", title: "Xarid hisoboti" },
      { id: "reports/settlements", title: "Debitor va kreditor qarzlar" },
      { id: "reports/money", title: "Bank va kassa hisobotlari" },
      { id: "reports/warehouse", title: "Ombor hisobotlari" },
    ],
  },
  {
    id: "fixed-assets",
    title: "Asosiy vositalar",
    icon: "building",
    articles: [
      { id: "fixed-assets/receipt", title: "Asosiy vosita kirimi" },
      { id: "fixed-assets/commissioning", title: "Foydalanişga topşiriş" },
      { id: "fixed-assets/depreciation", title: "Amortizatsiya" },
      { id: "fixed-assets/revaluation", title: "Qayta baholaş" },
      { id: "fixed-assets/disposal", title: "Hisobdan çiqariş va sotiş" },
    ],
  },
  {
    id: "payroll",
    title: "Kadrlar va iş haqi",
    icon: "users",
    articles: [
      { id: "payroll/employees", title: "Xodimlar va buyruqlar" },
      { id: "payroll/timesheet", title: "Tabel" },
      { id: "payroll/calculation", title: "Iş haqi hisoblaş" },
      { id: "payroll/payment", title: "Iş haqi tölaş" },
      { id: "payroll/taxes", title: "Soliqlar va komponentlar" },
    ],
  },
  {
    id: "rental",
    title: "Ijara",
    icon: "key",
    articles: [
      { id: "rental/contracts", title: "Ijara şartnomalari" },
      { id: "rental/accruals", title: "Ijara hisoblaş" },
    ],
  },
  {
    id: "faq",
    title: "Tez-tez söraladigan savollar",
    icon: "help",
    articles: [{ id: "faq/general", title: "Umumiy savollar" }],
  },
];
