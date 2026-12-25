import type { ManualArticle } from "../../types";
import { px } from "./px";

const stock = px(1568, 430);

/**
 * «Ombordagi qoldiqlar» (Ombor → Omborxona): what each warehouse holds now, at cost, by product
 * group. It follows ProductSummaryListPage, WarehouseProductsTable, ProductTableService and
 * WarehouseInventoryService; the example is the demo organization's stock after its purchases,
 * the return, the extra cost and the customs declaration.
 */
export const stockArticle: ManualArticle = {
  id: "warehouse/stock",
  sectionId: "warehouse",
  title: "Ombordagi qoldiqlar",
  summary:
    "Omborda hozir nima va qança borligini tannarxi bilan köriş: guruhlar, tovarlar, omborlar böyiça filtr va markirovka kodlari.",
  routes: ["/main/warehouses/warehouse"],
  screenshots: [
    {
      src: "/manual/warehouse/stock.jpg",
      alt: "Omborxona — qoldiqlar",
      caption: "Ombor → Omborxona. Guruh qatorini «+» bilan oçsangiz, har bir tovar qoldiği va tannarxi körinadi.",
      width: 1568,
      height: 430,
      markers: [
        stock(1, 428, 62, [244, 61, 428, 84]),
        stock(2, 1365, 62, [1365, 61, 1521, 84]),
        stock(3, 1542, 95, [1528, 61, 1555, 84]),
        stock(4, 263, 110, [255, 132, 272, 150]),
        stock(5, 1465, 140, [700, 128, 1540, 152]),
        stock(6, 388, 160, [345, 195, 395, 375]),
        stock(7, 1100, 175, [1015, 195, 1115, 375]),
        stock(8, 1218, 175, [1200, 195, 1355, 375]),
        stock(9, 1382, 175, [1356, 195, 1540, 375]),
        stock(10, 1400, 394, [283, 380, 1540, 410], { callout: "2910 hisobi qoldiğiga teng", calloutSide: "left" }),
      ],
    },
  ],
  purpose:
    "Har bir tovarning hozirgi qoldiği, örtaça tannarxi va jami qiymatini köriş — barça omborlar böyiça yoki bitta ombor böyiça.",
  why:
    "Sotişdan oldin tovar bormi, qayerda va qança turibdi, ombor qiymati buxgalteriya (2910) bilan mosmi — şu sahifadan tekşiriladi.",
  prerequisites: [
    { title: "Tovarlar katalogda", articleId: "warehouse/products" },
    { title: "Tovar xarid yoki boşlanğiç qoldiq bilan kirim qilingan", articleId: "purchases/purchase" },
  ],
  related: {
    center: "Ombor qoldiği",
    items: [
      { title: "Sotib oliş", articleId: "purchases/purchase" },
      { title: "Sotuv", articleId: "sales/sale" },
      { title: "Omborlararo köçiriş", articleId: "warehouse/transfers" },
      { title: "Inventarizatsiya", articleId: "warehouse/inventory" },
    ],
  },
  steps: [
    {
      title: "Omborni tanlang",
      text: "Barça omborlar yiğindisi uçun maydonni böş qoldiring yoki bitta omborni tanlang.",
    },
    {
      title: "Guruhni oçing",
      text: "Guruh qatoridagi «+» ni bosing — har bir tovar qoldiği, tannarxi va summasi çiqadi.",
    },
    {
      title: "Qidiring",
      text: "Tovar yoki guruh nomini yozing — mos guruhlar özi oçiladi.",
    },
    {
      title: "Markirovkalarni köring",
      text: "Markirovkali tovarda «Ç» tugmasi omborda turgan har bir kodni körsatadi.",
    },
  ],
  fieldGroups: [
    {
      title: "Filtrlar",
      fields: [
        {
          n: 1,
          name: "Qidiriş",
          enter: "Guruh yoki tovar nomi (tovar içida MXIK kodi böyiça ham).",
          onChange: "Mos kelgan guruhlar özi oçiladi va faqat mos tovarlar körinadi.",
        },
        {
          n: 2,
          name: "Ombor",
          enter: "Bitta ombor. Böş — barça omborlar qöşib körsatiladi.",
          onChange: "Oçilgan guruhlar yopiladi, raqamlar şu ombor böyiça qayta hisoblanadi.",
        },
        {
          n: 3,
          name: "Yangilaş",
          enter: "Ma'lumotni qayta yuklaydi (boşqa oynada hujjat ötkazilgan bölsa).",
        },
      ],
    },
    {
      title: "Guruhlar jadvali",
      fields: [
        {
          n: 4,
          name: "«+» (oçiş)",
          enter: "Guruh tovarlarini şu yerda körsatadi. Guruh nomini bossangiz, alohida sahifada oçiladi.",
        },
        {
          n: 5,
          name: "Miqdori · Tannarx · Umumiy narx",
          enter:
            "Guruhdagi barça tovarlar soni, bir birlikning örtaça tannarxi va qoldiqning tannarx böyiça jami qiymati.",
          affects: "Umumiy narx guruh içidagi tovarlar «Umumiy narx» yiğindisiga teng.",
        },
      ],
    },
    {
      title: "Tovarlar jadvali",
      fields: [
        {
          n: 6,
          name: "Ç (markirovkalar)",
          enter: "Bosilsa, şu tovarning omborda turgan markirovka kodlari röyxati oçiladi (nusxa oliş mumkin).",
          affects: "Markirovkasiz tovarda röyxat böş — «Markirovkalar topilmadi».",
        },
        {
          n: 7,
          name: "Qoldiq",
          enter: "Hozirgi miqdor (bugungi holat; ötgan sanadagi qoldiq hujjatlar içida körinadi).",
          affects: "Sotuv va köçirişda şundan ortiq çiqarib bölmaydi.",
        },
        {
          n: 8,
          name: "Tannarx",
          enter: "Bir birlikning örtaça tannarxi: qoldiq partiyalari qiymati ÷ miqdor.",
          affects:
            "Qöşimça xarajat va bojxona deklaratsiyasi partiya tannarxini oşiradi; tovar hisob siyosatidagi usulda çiqadi: FIFO — eng eski partiyadan, örtaça — har partiyadan qoldiq uluşiga mutanosib (örtaça tannarxda).",
        },
        {
          n: 9,
          name: "Umumiy narx",
          enter: "Qoldiqning tannarx böyiça qiymati: har partiya miqdori × birlik tannarxi.",
          affects: "Barça tovarlar yiğindisi buxgalteriyadagi ombor hisobi (2910) qoldiğiga teng bölişi kerak.",
        },
        {
          n: 10,
          name: "Jami",
          enter: "Guruh böyiça qoldiq qiymati.",
        },
      ],
    },
  ],
  errors: [
    {
      message: "Tovar röyxatda yöq",
      cause: "Tovar hali kirim qilinmagan yoki boşqa ombor tanlangan.",
      fix: "«Ombor» filtrini tozalang; xarid tasdiqlanganini tekşiring.",
    },
    {
      message: "Qiymat 2910 hisobi qoldiğiga teng emas",
      cause: "Ombor hisobiga qölda provodka yozilgan yoki hujjat qayta ötkazilmagan.",
      fix: "Aylanma-saldo vedomostida 2910 ni tovarlar kesimida soliştiring, kerak bölsa hujjatlarni qayta ötkazing.",
    },
    {
      message: "Markirovka raqami '…' bölgan tovar topilmadi.",
      cause: "Qidirilgan kod tizimda yöq.",
      fix: "Kodni töliq va töğri kiriting.",
    },
  ],
  tips: [
    "Bitta ombor qoldiğini tekşiriş uçun avval «Ombor» filtrini tanlang, keyin guruhni oçing.",
    "Tannarx partiyalardan hisoblanadi: qöşimça xarajat yoki boj kiritilgandan keyin bu yerdagi tannarx özi oşadi.",
  ],
  topics: [
    { title: "Tovarlar va xizmatlar", articleId: "warehouse/products" },
    { title: "Omborlararo köçiriş", articleId: "warehouse/transfers" },
    { title: "Qöşimça xarajatlar", articleId: "purchases/extra-costs" },
    { title: "Aylanma-saldo vedomosti", articleId: "accounting/trial-balance" },
  ],
};
