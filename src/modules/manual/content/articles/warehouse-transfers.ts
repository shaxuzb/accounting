import type { ManualArticle } from "../../types";
import { px } from "./px";

const list = px(1568, 250);
const editor = px(1568, 665);
const posted = px(1338, 330);

/**
 * «Omborlararo ko'chirish»: goods moved from one warehouse to another at their cost. It follows
 * WarehouseTransferListPage, WarehouseTransferDetailPage, WarehouseTransferLifecycleService and
 * WarehouseTransferContextBuilder; the example is the demo organization's transfer of 40 kettles
 * and 10 vacuum cleaners to its Chilonzor shop.
 */
export const transfersArticle: ManualArticle = {
  id: "warehouse/transfers",
  sectionId: "warehouse",
  title: "Omborlararo köçiriş",
  summary:
    "Tovarni bir ombordan boşqasiga köçiriş: hujjatni töldiriş, tasdiqlaş, tannarx bilan provodka va bekor qiliş.",
  routes: ["/main/warehouses/transfers"],
  screenshots: [
    {
      src: "/manual/warehouse/transfer-list.jpg",
      alt: "Köçirişlar röyxati",
      caption: "Ombor → Omborlar orasida köçiriş. Raqam ustiga boring — izoh şu yerda çiqadi.",
      width: 1568,
      height: 250,
      markers: [
        list(1, 1430, 96, [1430, 96, 1521, 121]),
        list(2, 390, 146, [283, 165, 405, 235]),
        list(3, 570, 146, [405, 165, 577, 235]),
        list(4, 1282, 146, [1265, 165, 1388, 235]),
        list(5, 1458, 146, [1390, 165, 1462, 235]),
        list(6, 1540, 146, [1464, 165, 1540, 235]),
      ],
    },
    {
      src: "/manual/warehouse/transfer-editor.jpg",
      alt: "Yangi köçiriş hujjati",
      caption: "«Qöşiş» bosilganda oçiladigan hujjat.",
      width: 1568,
      height: 665,
      markers: [
        editor(7, 520, 196, [256, 212, 527, 242]),
        editor(8, 798, 196, [538, 212, 806, 242]),
        editor(9, 1080, 196, [819, 212, 1088, 242]),
        editor(10, 1080, 271, [256, 288, 1088, 318]),
        editor(11, 1529, 213, [1127, 213, 1529, 239]),
        editor(12, 1529, 249, [1127, 249, 1529, 275]),
        editor(13, 1529, 285, [1127, 285, 1529, 311]),
        editor(14, 955, 390, [962, 378, 1087, 403]),
        editor(15, 657, 472, [270, 488, 664, 517]),
        editor(16, 862, 472, [678, 488, 869, 518]),
        editor(17, 1066, 472, [882, 488, 1073, 518]),
        editor(18, 300, 609, [270, 624, 347, 644]),
        editor(19, 470, 609, [448, 624, 660, 644]),
        editor(20, 1035, 440, [1052, 430, 1068, 450]),
      ],
    },
    {
      src: "/manual/warehouse/transfer-posted.jpg",
      alt: "Tasdiqlangan köçiriş",
      caption: "Tasdiqlangan köçiriş: maydonlar qulflanadi, «Qoldiq» endi köçirişdan keyingi miqdorni körsatadi.",
      width: 1338,
      height: 330,
      markers: [
        posted(21, 1100, 38, [1117, 26, 1205, 50]),
        posted(22, 1299, 195, [897, 195, 1299, 221]),
        posted(23, 1299, 287, [897, 287, 1299, 313]),
      ],
    },
  ],
  purpose:
    "Tovarni bir ombordan (masalan, markaziy ombor) boşqasiga (dökon) ötkaziş. Tovar öz tannarxi bilan köçadi, foyda yoki zarar yuzaga kelmaydi.",
  why:
    "Har ombor qoldiği alohida yuritiladi: dökonda sotiş uçun tovar avval öşa omborga köçirilişi kerak, aks holda sotuvda «yetarli emas» xatosi çiqadi.",
  prerequisites: [
    { title: "Kamida ikkita faol ombor bor", route: "/main/settings/warehouse" },
    { title: "Manba omborda tovar qoldiği bor", articleId: "warehouse/stock" },
    { title: "Hujjat hisoblari sozlamasida «Omborlararo köçiriş» uçun 2910", articleId: "start/document-accounts" },
    { title: "Ikkala omborda ham faol inventarizatsiya yöq", articleId: "warehouse/inventory" },
  ],
  related: {
    center: "Köçiriş",
    items: [
      { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
      { title: "Sotuv", articleId: "sales/sale" },
      { title: "Inventarizatsiya", articleId: "warehouse/inventory" },
      { title: "Provodkalar jurnali", articleId: "accounting/journal" },
    ],
  },
  steps: [
    {
      title: "Omborlarni tanlang",
      text: "«Qöşiş» → sana, manba ombor (qayerdan) va qabul qiluvçi ombor (qayerga).",
    },
    {
      title: "Tovarlarni kiriting",
      text: "Har qatorda tovar va miqdor. «Qoldiq» belgisi manba omborda hujjat sanasida qança borligini körsatadi.",
    },
    {
      title: "Saqlang",
      text: "«Saqlaş» — hujjat qoralama sifatida yoziladi va oçiq qoladi.",
    },
    {
      title: "Tasdiqlang",
      text: "«Tasdiqlaş» — tovar köçadi va provodka yoziladi.",
    },
  ],
  fieldGroups: [
    {
      title: "Röyxat",
      fields: [
        { n: 1, name: "Qöşiş", enter: "Yangi köçiriş hujjatini oçadi." },
        { n: 2, name: "Hujjat raqami", enter: "Saqlaşda avtomatik beriladi. Bosilsa, hujjat oçiladi." },
        { n: 3, name: "Provodkalar hisoboti", enter: "Tasdiqlangan hujjat provodkalarini oçadi (qoralamada öçiq)." },
        {
          n: 4,
          name: "Holati",
          enter: "Qoralama, Ötkazilgan yoki Bekor qilingan.",
          affects: "Faqat ötkazilgan köçiriş qoldiqqa ta'sir qiladi.",
        },
        {
          n: 5,
          name: "Faolligi",
          enter: "Aktiv yoki Passiv. Öçirilgan qoralama röyxatda «Passiv» bölib qoladi.",
        },
        {
          n: 6,
          name: "Amallar",
          enter: "Tahrirlaş va öçiriş — faqat qoralama uçun.",
        },
      ],
    },
    {
      title: "Hujjat sarlavhasi",
      fields: [
        {
          n: 7,
          name: "Sana",
          required: true,
          enter: "Köçiriş sanasi. Standart — bugun.",
          onChange: "Qatorlardagi «Qoldiq» şu sana böyiça qayta hisoblanadi.",
          affects: "Tovar şu sanada mavjud partiyalardan çiqadi; yopilgan oyga tasdiqlab bölmaydi.",
        },
        {
          n: 8,
          name: "Manba ombor",
          required: true,
          enter: "Tovar çiqadigan ombor.",
          onChange: "Tovarlar röyxati va qoldiqlar şu ombor böyiça yuklanadi. Tanlanmagunça tovar tanlab bölmaydi.",
          affects: "Provodkada kredit tomondagi ombor analitikasi.",
        },
        {
          n: 9,
          name: "Qabul qiluvçi ombor",
          required: true,
          enter: "Tovar kiradigan ombor. Manba ombordan farqli bölişi şart.",
          affects: "Provodkada debet tomondagi ombor; bu yerda yangi partiya oçiladi.",
        },
        { n: 10, name: "Izoh", enter: "Ixtiyoriy: sabab, mas'ul şaxs va hokazo." },
      ],
    },
    {
      title: "Amallar",
      fields: [
        {
          n: 11,
          name: "Saqlaş",
          enter: "Qoralamani saqlaydi. Yangi hujjat saqlangaç, şu hujjat oçiq qoladi.",
          affects: "Qoldiq va provodkaga ta'sir qilmaydi.",
        },
        {
          n: 12,
          name: "Tasdiqlaş",
          enter: "Saqlangan qoralamani ötkazadi (saqlanmagan özgarişlar avval saqlanadi).",
          affects: "Tovar manba ombordan çiqib qabul qiluvçi omborga kiradi, provodka yoziladi.",
        },
        {
          n: 13,
          name: "Bekor qiliş",
          enter: "Qoralamani «Bekor qilingan» holatiga ötkazadi (tasdiqlaş söralmaydi).",
        },
      ],
    },
    {
      title: "Mahsulot qatorlari",
      fields: [
        { n: 14, name: "Qator qöşiş", enter: "Yangi qator qöşadi." },
        {
          n: 15,
          name: "Mahsulot nomi",
          required: true,
          enter: "Manba ombordagi tovar.",
          onChange: "Qoldiq bölsa miqdor 1 qöyiladi, birlik özi töladi; markirovkali tovarda kod tanlaş oynasi oçiladi.",
        },
        {
          n: 16,
          name: "Miqdor",
          required: true,
          enter: "Köçiriladigan miqdor. Markirovkali tovarda — tanlangan kodlar soni.",
          affects: "Qoldiqdan köp bölsa, tasdiqlaşda xato çiqadi.",
        },
        { n: 17, name: "Birlik", enter: "Tovardan özi töladi." },
        {
          n: 18,
          name: "Qoldiq",
          enter: "Manba omborda hujjat sanasidagi qoldiq.",
        },
        {
          n: 19,
          name: "Markirovka",
          enter:
            "Markirovkali tovar uçun kodlarni tanlaş oynasi. Markirovkasiz tovarda öçiq — «Bu mahsulot markirovkasiz».",
          affects: "Tanlangan kodlar qabul qiluvçi omborga ötadi.",
        },
        { n: 20, name: "Qatorni öçiriş", enter: "Qatorni olib taşlaydi (oxirgi qatorni öçirib bölmaydi)." },
      ],
    },
    {
      title: "Tasdiqlangan hujjat",
      fields: [
        { n: 21, name: "Holat", enter: "«Ötkazilgan» — hujjat qulflangan." },
        {
          n: 22,
          name: "Köçirişni bekor qiliş",
          enter: "Tasdiqlaş söraladi.",
          onChange: "Provodkalar storno qilinadi, tovar va markirovkali donalar manba omborga qaytadi, hujjat «Bekor qilingan» böladi.",
          affects: "Köçirilgan markirovkali dona keyin sotilgan yoki yana köçirilgan bölsa, bekor qilib bölmaydi.",
        },
        { n: 23, name: "Provodkalar hisoboti", enter: "Hujjat provodkalarini oçadi." },
      ],
    },
  ],
  postings: {
    intro: "Misol: 40 ta çoynak (tannarx 105 735) va 10 ta çangyutgiç (659 060) Markaziy ombordan Çilonzor dökoniga.",
    entries: [
      {
        when: "Tovar köçdi",
        debit: "2910 (Çilonzor dökoni)",
        credit: "2910 (Markaziy ombor)",
        amount: "Çoynak 4 229 400; çangyutgiç 6 590 600",
        note: "Bir xil hisob, farq faqat ombor analitikasida. Summa — manba partiyalarning FIFO böyiça tannarxi; qabul qiluvçi omborda şu tannarx bilan yangi partiya oçiladi.",
      },
    ],
    cancel:
      "provodkalar storno qilinadi, tovar manba omborga qaytadi. Köçirilgan tovar qabul qiluvçi omborda sotilgan bölsa, avval öşa sotuvni bekor qiling.",
  },
  errors: [
    {
      message: "Majburiy maydonlarni töldiring",
      cause: "Sana, ombor, tovar, birlik yoki miqdor böş.",
      fix: "Böş maydonlarni töldiring.",
    },
    {
      message: "Jönatuvçi va qabul qiluvçi omborlar turli bölişi kerak.",
      cause: "Ikkala ombor bir xil tanlangan.",
      fix: "Qabul qiluvçi omborni özgartiring.",
    },
    {
      message: "«…» omborida «…» yetarli emas (hujjat sanasidagi qoldiq): kerak …, mavjud …",
      cause: "Miqdor manba ombordagi qoldiqdan köp yoki sana tovar kirimidan oldin.",
      fix: "Miqdorni kamaytiring yoki sanani tekşiring.",
    },
    {
      message: "… xizmat mahsulotini omborlararo köçirişda işlatib bölmaydi.",
      cause: "Qatorda xizmat tanlangan.",
      fix: "Faqat tovarlarni köçiring.",
    },
    {
      message: "Köçiriş uçun zaxira hisobi sozlanmagan. …",
      cause: "Hujjat hisoblari sozlamasida «Omborlararo köçiriş» uçun hisob yöq.",
      fix: "Sozlamalar → Hujjat-hisob sozlamalarida 2910 ni tanlang.",
    },
    {
      message: "…-omborda faol inventarizatsiya mavjud. …",
      cause: "Manba yoki qabul qiluvçi omborda inventarizatsiya ötkazilmoqda.",
      fix: "Inventarizatsiyani yakunlang, keyin tasdiqlang.",
    },
    {
      message: "… hisob davri yopilgan",
      cause: "Sana yopilgan oyda.",
      fix: "Sanani oçiq oyga özgartiring.",
    },
  ],
  tips: [
    "Köçiriş faqat ombor analitikasini özgartiradi: 2910 hisobining umumiy qoldiği va tannarx özgarmaydi.",
    "Dökonda sotişdan oldin tovarni köçiring — sotuv faqat tanlangan ombor qoldiğidan çiqadi.",
  ],
  topics: [
    { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
    { title: "Inventarizatsiya", articleId: "warehouse/inventory" },
    { title: "Sotuv", articleId: "sales/sale" },
    { title: "Hujjat hisoblari sozlamasi", articleId: "start/document-accounts" },
  ],
};
