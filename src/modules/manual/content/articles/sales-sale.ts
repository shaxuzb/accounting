import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 650);
const pricing = px(1568, 500);
const posted = px(1568, 385);

/**
 * «Sotuv» (1C «Реализация товаров и услуг»): the wholesale sale in two steps — the goods are
 * picked and reserved, then priced and posted. It follows SaleAddEditPage, SaleProductSelection,
 * SalePricingEditor, SaleLifecycleService and SaleDocContextBuilder; the example is the demo
 * organization's sale of two fridges and an air conditioner to BARAKA MARKET.
 */
export const saleArticle: ManualArticle = {
  id: "sales/sale",
  sectionId: "sales",
  title: "Sotuv",
  summary:
    "Mijozga ulgurji sotuv: tovarlarni tanlaş va band qiliş, narx va QQSni belgilaş, tasdiqlaş — tuşum, QQS, tannarx va mijoz qarzi özi yoziladi.",
  routes: ["/main/sales/sale"],
  screenshots: [
    {
      src: "/manual/sales/sale-editor.jpg",
      alt: "Yangi sotuv",
      caption:
        "Sotuv → Sotuvlar → «Qöşiş». Raqam ustiga boring — izoh şu yerda çiqadi; bossangiz, oçiq qoladi.",
      width: 1568,
      height: 650,
      markers: [
        editor(1, 448, 114, [253, 130, 456, 160]),
        editor(2, 662, 114, [468, 130, 670, 160]),
        editor(3, 877, 114, [684, 130, 885, 160]),
        editor(4, 1092, 114, [899, 130, 1100, 160]),
        editor(5, 1308, 114, [1115, 130, 1316, 160]),
        editor(6, 1524, 114, [1330, 130, 1532, 160]),
        editor(7, 447, 189, [253, 205, 455, 236]),
        editor(8, 409, 286, [304, 286, 409, 312]),
        editor(9, 520, 286, [416, 286, 520, 312]),
        editor(10, 985, 299, [834, 288, 970, 310]),
        editor(11, 1394, 286, [1394, 286, 1531, 312]),
        editor(12, 650, 346, [299, 372, 665, 446]),
        editor(13, 1010, 346, [815, 372, 1020, 446]),
        editor(14, 1130, 346, [1120, 372, 1218, 446]),
        editor(15, 1310, 346, [1219, 372, 1318, 446]),
        editor(16, 1330, 346, [1319, 372, 1445, 446]),
        editor(17, 1447, 323, [1447, 372, 1540, 446]),
        editor(18, 1528, 587, [257, 587, 1528, 642]),
      ],
    },
    {
      src: "/manual/sales/sale-pricing.jpg",
      alt: "Narxlaş va tasdiqlaş",
      caption: "«Rasmiylaştiriş» dan keyin hujjat «Kutilmoqda»: tovar band qilingan, narxni tekşirib tasdiqlaysiz.",
      width: 1568,
      height: 500,
      markers: [
        pricing(20, 250, 220, [243, 212, 1291, 303]),
        pricing(21, 1308, 222, [1308, 222, 1437, 253]),
        pricing(22, 1537, 222, [1444, 222, 1537, 253]),
        pricing(23, 1425, 262, [1308, 262, 1425, 292]),
        pricing(24, 1060, 337, [838, 350, 1068, 380]),
        pricing(25, 1180, 392, [1079, 355, 1274, 380]),
        pricing(26, 1548, 350, [1285, 350, 1548, 380]),
        pricing(27, 785, 418, [690, 450, 790, 486]),
        pricing(28, 880, 418, [790, 450, 885, 486]),
      ],
    },
    {
      src: "/manual/sales/sale-posted.jpg",
      alt: "Ötkazilgan sotuv",
      caption: "Ötkazilgan sotuv: hujjat faqat öqiladi; undan qaytariş va şartnoma hujjati yaratiladi.",
      width: 1568,
      height: 385,
      markers: [
        posted(29, 342, 108, [243, 96, 331, 120]),
        posted(30, 1245, 132, [1200, 96, 1291, 121]),
        posted(31, 1370, 88, [1298, 96, 1442, 121]),
        posted(32, 1555, 96, [1449, 96, 1555, 121]),
        posted(33, 1395, 144, [1403, 131, 1555, 157]),
        posted(34, 282, 250, [252, 282, 282, 372]),
      ],
    },
  ],
  purpose:
    "Mijozga (yuridik şaxs yoki tadbirkor) tovar va xizmat sotişni rasmiylaştiriş: tovar ombordan çiqadi, tuşum va QQS yoziladi, mijoz qarzi paydo böladi.",
  why:
    "Sotuv — daromad, QQS deklaratsiyasi, tannarx va debitor qarz manbai. Ikki bosqiç (band qiliş → narxlaş) tovarni boşqa sotuvga ketib qolişdan saqlaydi va narxni alohida xodim tasdiqlaşiga imkon beradi.",
  prerequisites: [
    { title: "Mijoz va sotuv şartnomasi bor", articleId: "purchases/contracts" },
    { title: "Omborda tovar qoldiği bor", articleId: "warehouse/stock" },
    { title: "Sotuv qoidasi (narx va QQS şartlari) kiritilgan" },
    { title: "Hujjat hisoblari: 4010, 9020, 6410, 9120", articleId: "start/document-accounts" },
  ],
  related: {
    center: "Sotuv",
    items: [
      { title: "Şartnomalar", articleId: "purchases/contracts" },
      { title: "Ombor qoldiği", articleId: "warehouse/stock" },
      { title: "Xaridordan qaytariş", articleId: "sales/customer-return" },
      { title: "Bank: tölov qabul qiliş", articleId: "bank/operations" },
    ],
  },
  steps: [
    {
      title: "Mijoz va ombor",
      text: "Sana, mijoz, şartnoma va omborni tanlang. Hisobvaraqlar sozlamadan özi qöyiladi.",
    },
    {
      title: "Tovarlar",
      text: "«Tovar qöşiş» yoki «Ombor» bilan tovarlarni tanlang, miqdor va sotuv narxini (QQSsiz) kiriting.",
    },
    {
      title: "Rasmiylaştiring",
      text: "«Rasmiylaştiriş» — tovar omborda band qilinadi, hujjat «Kutilmoqda» böladi.",
    },
    {
      title: "Narxni tasdiqlang",
      text: "Hujjatni oçib marja va narxlarni tekşiring, «Tasdiqlaş» — sotuv ötkaziladi.",
    },
  ],
  fieldGroups: [
    {
      title: "Hujjat sarlavhasi",
      fields: [
        {
          n: 1,
          name: "Sana",
          required: true,
          enter: "Sotuv sanasi. Standart — bugun.",
          onChange: "Şartnoma tozalanadi — şartnomalar şu sanada amal qilişi böyiça tanlanadi.",
          affects: "Tovar şu sanadagi qoldiqdan çiqadi; yopilgan oyga tasdiqlab bölmaydi.",
        },
        {
          n: 2,
          name: "Mijoz",
          required: true,
          enter: "Xaridor kontragent. «+» bilan yangisini qöşiş mumkin.",
          onChange: "Şartnoma va (yangi hujjatda) tovar qatorlari tozalanadi.",
          affects: "Debitor qarz (4010) şu mijoz böyiça; avansi bölsa, özi hisobga olinadi.",
        },
        {
          n: 3,
          name: "Şartnoma",
          required: true,
          enter: "Mijozning sotuv şartnomasi (avval mijozni tanlang). «+» bilan yaratiş mumkin.",
          affects: "Qarz va avans şu şartnoma böyiça yuritiladi.",
        },
        {
          n: 4,
          name: "Ombor",
          required: true,
          enter: "Tovar çiqadigan ombor. Tahrirlaşda özgartirilmaydi.",
          onChange: "Yangi hujjatda tovar qatorlari tozalanadi.",
          affects: "Faqat şu ombordagi qoldiq sotiladi.",
        },
        {
          n: 5,
          name: "Mijoz hisobvaraği",
          required: true,
          enter: "Odatda 4010 — sozlamadan özi qöyiladi.",
          affects: "Tuşum va QQS provodkalarining debeti.",
        },
        {
          n: 6,
          name: "QQS hisobvaraği",
          required: true,
          enter: "Odatda 6410. Faqat QQS tölovçi taşkilotda.",
          affects: "Sotuv QQSi şu hisobga.",
        },
        {
          n: 7,
          name: "Valyuta",
          required: true,
          enter: "Standart — söm. Xorijiy valyutada «Kurs» maydoni çiqadi.",
        },
      ],
    },
    {
      title: "Tovarlar paneli",
      fields: [
        { n: 8, name: "Ombor", enter: "Ombordagi tovarlar röyxatidan bir neçtasini birdan tanlaş oynasi." },
        { n: 9, name: "Tovar qöşiş", enter: "Böş qator qöşadi. Böş qolgan qator saqlaşda e'tiborga olinmaydi." },
        {
          n: 10,
          name: "Markirovka bilan",
          enter:
            "Yoqilgan (standart): tovar darhol band qilinadi va hujjat «Kutilmoqda» böladi; markirovkali tovar kodlari skanerlanadi. Öçiq: qoralama — omborçi keyin yiğib tasdiqlaydi.",
          affects:
            "Markirovkalar töliq bölmasa, hujjatni qoralama qilib saqlaş taklif qilinadi. Xizmat bor sotuvni qoralama qilib bölmaydi.",
        },
        { n: 11, name: "Rasmiylaştiriş", enter: "Hujjatni saqlaydi (band qiladi). Provodka hali yozilmaydi." },
      ],
    },
    {
      title: "Tovar qatorlari",
      fields: [
        {
          n: 12,
          name: "Mahsulot",
          required: true,
          enter: "Ombordagi tovar (yonida qoldiği). Bir tovar ikki marta tanlanmaydi.",
          onChange: "MXIK, birlik, tannarx, narx va QQS stavkasi özi töladi.",
        },
        { n: 13, name: "Markirovka", enter: "Markirovkali tovarda kodlar soni / kerakli miqdor; bosilsa, skanerlaş oynasi." },
        { n: 14, name: "Qoldiq", enter: "Ombordagi qoldiq; 0 bölsa qizil." },
        { n: 15, name: "Miqdor", required: true, enter: "Sotiladigan miqdor (qoldiqdan oşmaydi)." },
        {
          n: 16,
          name: "Tannarx",
          enter: "Ombor partiyalaridan (FIFO) hisoblangan tannarx — özgartirilmaydi.",
          affects: "Provodka: Dt 9120 Kt 2910.",
        },
        {
          n: 17,
          name: "Sotuv narxi (QQSsiz)",
          required: true,
          enter: "Bir birlik narxi QQSsiz. Narx belgilangan bölsa özi töladi, bölmasa tannarx qöyiladi.",
          onChange: "QQS va Jami qayta hisoblanadi. Jami (QQS bilan) ni yozsangiz, narx teskari hisoblanadi.",
          affects: "Tuşum: Dt 4010 Kt 9020.",
        },
        {
          n: 18,
          name: "QQSsiz summa · QQS summasi · Jami",
          enter: "Barça qatorlar yiğindisi.",
          affects: "Jami — mijoz qarzi.",
        },
        { name: "«+» (jadval ostida)", enter: "Yangi qator qöşadi." },
        {
          name: "QQS (stavka va summa), Hisobvaraqlar, Xizmatlar",
          enter:
            "QQS stavkasi sotuv qoidasidan; qalam belgisi bilan qator hisoblari (2910 / 9020 / 9120) özgartiriladi; pastdagi «Xizmatlar» blokida xizmat qatorlari (omborga ta'sir qilmaydi).",
        },
      ],
    },
    {
      title: "Narxlaş va tasdiqlaş",
      fields: [
        { n: 20, name: "Jamlanma", enter: "Mijoz, tovar turlari, jami miqdor va summa." },
        {
          n: 21,
          name: "Tasdiqlaş",
          enter: "Sotuvni ötkazadi (CONFIRM_SALE huquqi bilan).",
          affects: "Band olib taşlanadi, tovar ombordan çiqadi, provodkalar va mijoz qarzi yoziladi.",
        },
        {
          n: 22,
          name: "Saqlaş",
          enter: "Narxlarni ötkazmasdan saqlaydi — boşqa xodim ham köradi.",
        },
        {
          n: 23,
          name: "Bekor qiliş",
          enter: "Hujjatni bekor qiladi (tasdiqlaş söraladi).",
          affects: "Band qilingan tovar böşaydi.",
        },
        { n: 24, name: "Barçasi uçun QQS", enter: "Guruhdagi barça qatorlarga bitta QQS stavkasini qöyadi." },
        { n: 25, name: "Marja, % / Marja / Sotuv narxi", enter: "Ommaviy narxlaş usuli: foiz ustama, summa ustama yoki tayyor narx." },
        { n: 26, name: "Qiymat va «Qöllaş»", enter: "Tanlangan usul qiymatini guruhning barça qatorlariga qöllaydi." },
        {
          n: 27,
          name: "Marja, %",
          enter: "Qatordagi ustama foizi: (narx − tannarx) ÷ tannarx.",
          onChange: "Sotuv narxi qayta hisoblanadi.",
        },
        { n: 28, name: "Sotuv narxi (QQSsiz)", enter: "Qator narxi.", onChange: "Marja qayta hisoblanadi." },
      ],
    },
    {
      title: "Ötkazilgan sotuv",
      fields: [
        { n: 29, name: "Holat", enter: "Qoralama, Kutilmoqda (band qilingan), Ötkazilgan yoki Bekor qilingan." },
        { n: 30, name: "Provodkalar", enter: "Sotuv yozgan provodkalar (faqat ötkazilganda faol)." },
        {
          n: 31,
          name: "Qaytariş yaratiş",
          enter: "Şu sotuv asosida xaridordan qaytariş hujjatini oçadi.",
          affects: "Qatorlar, narx va QQS sotuvdan olinadi.",
        },
        { n: 32, name: "Şartnoma", enter: "Şablon asosida şartnoma yoki hisob hujjatini Word/PDF qilib çiqaradi." },
        {
          n: 33,
          name: "Sotuvni bekor qiliş",
          enter: "Ötkazilgan sotuvni bekor qiladi (CANCEL_SALE huquqi, tasdiqlaş söraladi).",
          affects: "Provodkalar storno, tovar omborga qaytadi, mijoz qarzi kamayadi.",
        },
        { n: 34, name: "CH", enter: "Qatordagi markirovka kodlari röyxati." },
      ],
    },
  ],
  postings: {
    intro: "Misol: 2 ta muzlatgiç × 4 200 000 va 1 ta konditsioner × 5 300 000, QQS 12%.",
    entries: [
      { when: "Tuşum", debit: "4010", credit: "9020", amount: "8 400 000 va 5 300 000", note: "QQSsiz summa, tovar va QQS stavkasi böyiça." },
      { when: "Sotuv QQSi", debit: "4010", credit: "6410", amount: "1 008 000 va 636 000", note: "Faqat QQS tölovçida." },
      {
        when: "Tannarx",
        debit: "9120",
        credit: "2910",
        amount: "6 584 615,38 va 4 218 269,23",
        note: "Partiyalar böyiça (FIFO) haqiqiy çiqqan tannarx.",
      },
      { when: "Mijozning avansi bölsa", debit: "6310", credit: "4010", amount: "Avans va qarzning kiçigi" },
    ],
    cancel:
      "provodkalar storno qilinadi, tovar omborga qaytadi, mijoz qarzi kamayadi. Asosida ötkazilgan qaytariş bölsa, avval uni bekor qiling.",
  },
  errors: [
    {
      message: "Sotuv qoidasi kiritilmagan",
      cause: "Taşkilotda amaldagi sotuv qoidasi yöq.",
      fix: "Sozlamalar → Sotuv qoidalarida qoida kiriting.",
    },
    {
      message: "«…» omborida «…» yetarli emas (hujjat sanasidagi qoldiq): kerak …, mavjud …",
      cause: "Miqdor qoldiqdan köp yoki tovar boşqa sotuvda band.",
      fix: "Miqdorni kamaytiring yoki tovarni köçiring.",
    },
    {
      message: "Barça mahsulotlar uçun sotuv narxini kiriting",
      cause: "Narxlaş bosqiçida narxi yöq qator bor.",
      fix: "Narxni yozing yoki marja qöllang.",
    },
    {
      message: "Xizmat bor sotuvni qoralama qilib bölmaydi …",
      cause: "Xizmatli sotuvda markirovkalar töliq kiritilmagan.",
      fix: "Kodlarni kiriting yoki «Markirovkasiz» deb belgilang.",
    },
    {
      message: "…-omborda faol inventarizatsiya mavjud. …",
      cause: "Omborda inventarizatsiya yakunlangan, lekin tasdiqlanmagan.",
      fix: "Inventarizatsiyani tasdiqlang yoki bekor qiling.",
    },
    {
      message: "… hisob davri yopilgan.",
      cause: "Sana yopilgan oyda.",
      fix: "Sanani oçiq oyga özgartiring.",
    },
    {
      message: "Bu hujjat asosida ötkazilgan qaytariş bor — avval qaytarişni bekor qiling.",
      cause: "Sotuvni bekor qilmoqçisiz, unga qaytariş ötkazilgan.",
      fix: "Avval qaytarişni bekor qiling.",
    },
  ],
  tips: [
    "Narxni bir guruh tovarga birdan qöyiş uçun «Marja, %» ni tanlab, foizni yozing va «Qöllaş» ni bosing.",
    "Ötkazilgan sotuvdan «Qaytariş yaratiş» va «Şartnoma» (Word hujjat) tugmalari bilan davom eting.",
  ],
  topics: [
    { title: "Xaridordan qaytariş", articleId: "sales/customer-return" },
    { title: "Şartnomalar", articleId: "purchases/contracts" },
    { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
    { title: "Bank operatsiyalari", articleId: "bank/operations" },
  ],
};
