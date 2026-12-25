import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 640);
const payment = px(508, 430);
const posted = px(1568, 440);

/**
 * «Chakana sotuv» (1C «Отчёт о розничных продажах» / «Чек ККМ»): a check sold over the counter,
 * with its payments. It follows RetailSaleEditorPage, RetailSalePayments, RetailSaleDocService
 * and RetailSaleDocContextBuilder; the example is the demo organization's cash check at its
 * Chilonzor shop.
 */
export const retailArticle: ManualArticle = {
  id: "sales/retail",
  sectionId: "sales",
  title: "Çakana sotuv",
  summary:
    "Dökondagi çek: tovarlar, fiskal kassa va tölovlar (naqd, karta, Click/Payme, ötkazma). Tasdiqlanganda tuşum, QQS, tannarx va pul tuşumi bir hujjatda yoziladi.",
  routes: ["/main/sales/retail-sale"],
  screenshots: [
    {
      src: "/manual/sales/retail-editor.jpg",
      alt: "Yangi çakana savdo",
      caption: "Sotuv → Çakana savdo → «Qöşiş». Raqam ustiga boring — izoh şu yerda çiqadi.",
      width: 1568,
      height: 640,
      markers: [
        editor(1, 449, 114, [253, 130, 457, 160]),
        editor(2, 664, 114, [468, 130, 672, 160]),
        editor(3, 879, 114, [683, 130, 887, 160]),
        editor(4, 1094, 114, [898, 130, 1102, 160]),
        editor(5, 1308, 114, [1113, 130, 1316, 160]),
        editor(6, 1524, 114, [1328, 130, 1532, 160]),
        editor(7, 1352, 214, [346, 212, 1360, 258]),
        editor(8, 1435, 262, [1374, 222, 1496, 247]),
        editor(9, 567, 284, [257, 284, 567, 434]),
        editor(10, 888, 284, [577, 284, 888, 434]),
        editor(11, 985, 481, [834, 470, 970, 492]),
        editor(12, 1394, 468, [1394, 468, 1531, 495]),
        editor(13, 740, 505, [746, 505, 880, 590]),
        editor(14, 1045, 528, [880, 505, 1100, 590]),
        editor(15, 1365, 528, [1255, 505, 1480, 590]),
      ],
    },
    {
      src: "/manual/sales/retail-payment.jpg",
      alt: "Tölov qöşiş oynasi",
      caption: "«Tölov qöşiş»: bitta çekda bir neçta tölov bölişi mumkin (masalan, bir qismi naqd, qolgani karta).",
      width: 508,
      height: 430,
      markers: [
        payment(16, 488, 58, [19, 75, 488, 104]),
        payment(17, 488, 133, [19, 150, 488, 180]),
        payment(18, 488, 208, [19, 225, 488, 255]),
        payment(19, 488, 284, [19, 301, 488, 331]),
        payment(20, 488, 352, [19, 352, 488, 377]),
        payment(21, 410, 400, [420, 388, 488, 413]),
      ],
    },
    {
      src: "/manual/sales/retail-posted.jpg",
      alt: "Tasdiqlangan çek",
      caption: "Tasdiqlangan çek: tovarlar va tölovlar; undan qaytariş yaratiladi.",
      width: 1568,
      height: 440,
      markers: [
        posted(22, 370, 145, [327, 112, 414, 134]),
        posted(23, 478, 145, [425, 110, 531, 136]),
        posted(24, 1060, 110, [911, 110, 1056, 136]),
        posted(25, 1430, 110, [1436, 110, 1544, 136]),
        posted(26, 320, 345, [243, 330, 1555, 425]),
      ],
    },
  ],
  purpose:
    "Dökonda jismoniy şaxslarga (yoki ixtiyoriy tanlangan mijozga) sotilgan çekni rasmiylaştiriş: tovar ombordan çiqadi, tuşum va QQS yoziladi, pul kassaga yoki tölov nuqtasiga tuşadi.",
  why:
    "Çakana sotuvda qarz qolmaydi — çek töliq tölanadi. Bitta hujjat sotuv, tannarx va pul tuşumini birdan yozadi, fiskal kassa böyiça tuşum hisoboti çiqadi.",
  prerequisites: [
    { title: "Fiskal kassa yaratilgan va omborga biriktirilgan (Sozlamalar → Fiskal kassalar)", route: "/main/settings/fiscal-cash-registers" },
    { title: "Karta va Click/Payme uçun tölov qabul qiliş nuqtasi", articleId: "cash/acceptance-points" },
    { title: "Sotuv qoidasi kiritilgan" },
    { title: "Omborda tovar bor", articleId: "warehouse/stock" },
  ],
  related: {
    center: "Çakana sotuv",
    items: [
      { title: "Çakana qaytariş", articleId: "sales/retail-return" },
      { title: "Kassa", articleId: "cash/book" },
      { title: "Tölov qabul qiliş nuqtalari", articleId: "cash/acceptance-points" },
      { title: "Ombor qoldiği", articleId: "warehouse/stock" },
    ],
  },
  steps: [
    { title: "Ombor va kassa", text: "Ombor va şu omborning fiskal kassasini tanlang; mijoz ixtiyoriy." },
    { title: "Tovarlar", text: "Tovar, miqdor va sotuv narxini (QQSsiz) kiriting — QQS ustiga qöşiladi." },
    { title: "Tölovlar", text: "«Tölov qöşiş»: tölov usuli va summasi; tölangan summa çek jamiga teng bölişi şart." },
    { title: "Rasmiylaştiring", text: "«Rasmiylaştiriş» → «Saqlaş va tasdiqlaş» (yoki qoralama)." },
  ],
  fieldGroups: [
    {
      title: "Çek sarlavhasi",
      fields: [
        { n: 1, name: "Hujjat sanasi", required: true, enter: "Sotuv sanasi. Standart — bugun." },
        {
          n: 2,
          name: "Mijoz (ixtiyoriy)",
          enter: "Odatda böş — röyxatda «Çakana xaridor» körinadi. Ma'lum xaridor bölsa tanlanadi.",
        },
        {
          n: 3,
          name: "Ombor",
          required: true,
          enter: "Tovar çiqadigan ombor (dökon).",
          onChange: "Tovar qatorlari va fiskal kassa tozalanadi.",
        },
        {
          n: 4,
          name: "Fiskal kassa",
          required: true,
          enter: "Şu omborga biriktirilgan kassa (avval omborni tanlang).",
          affects: "Kassa böyiça tuşum hisobotlari.",
        },
        {
          n: 5,
          name: "Debitorlik hisobvaraği",
          required: true,
          enter: "Odatda 4090 — sozlamadan özi qöyiladi.",
          affects: "Çek şu hisob orqali ötadi va tölov bilan yopiladi (qoldiq 0).",
        },
        { n: 6, name: "QQS hisobvaraği", enter: "Odatda 6410; QQS bölsa majburiy. Faqat QQS tölovçida." },
      ],
    },
    {
      title: "Tölovlar",
      fields: [
        { n: 7, name: "Jami sotuv · Tölangan · Qoldiq", enter: "Çek jami, kiritilgan tölovlar va qolgan summa." },
        { n: 8, name: "Holat belgisi", enter: "Tölanmagan, Qisman tölangan yoki Töliq tölangan." },
        { n: 9, name: "Tölov kartoçkasi", enter: "Usul, summa va debet hisobi; qalam — tahrirlaş, savat — öçiriş." },
        { n: 10, name: "Tölov qöşiş", enter: "Tölov oynasini oçadi; summa qolgan summa bilan töladi." },
      ],
    },
    {
      title: "Tovarlar",
      fields: [
        {
          n: 11,
          name: "Markirovka bilan",
          enter: "Yoqilgan — markirovkali tovar kodlari skanerlanadi; öçiq — donalar navbat böyiça çiqadi.",
        },
        { n: 12, name: "Rasmiylaştiriş", enter: "Saqlaş oynasini oçadi: «Qoralama sifatida saqlaş» yoki «Saqlaş va tasdiqlaş»." },
        {
          n: 13,
          name: "Sotuv narxi (QQSsiz)",
          required: true,
          enter: "Bir birlik narxi QQSsiz; QQS ustiga qöşiladi.",
          affects: "Tuşum: Dt 4090 Kt 9020.",
        },
        { n: 14, name: "QQS (stavka va summa)", enter: "Sotuv qoidasidagi stavka; QQS tölovçi bölmasa — QQSsiz." },
        { n: 15, name: "Hisobvaraqlar", enter: "Qator hisoblari (2910 / 9020 / 9120); qalam bilan özgartiriladi." },
      ],
    },
    {
      title: "Tölov oynasi",
      fields: [
        {
          n: 16,
          name: "Tölov usuli",
          required: true,
          enter: "Naqd pul, Bank kartasi, Click, Payme, Mobil tölov, Bank ötkazmasi, Boşqa.",
          onChange: "Qabul qiliş nuqtasi va debet hisobi tozalanadi.",
        },
        {
          n: 17,
          name: "Tölovni qabul qiliş nuqtasi",
          enter: "Karta terminali, Click/Payme hisobi — naqd puldan boşqa usulda majburiy; naqd pulda bölmaydi.",
          affects: "Karta tölovi nuqtada pul sifatida qayd etiladi va keyin bankka tuşadi.",
        },
        {
          n: 18,
          name: "Debet hisobvaraği",
          required: true,
          enter: "Pul tuşadigan hisob: naqdda 50xx (masalan, 5010.2 Operatsion kassa), kartada 57xx.",
          affects: "Provodka: Dt şu hisob Kt 4090.",
        },
        { n: 19, name: "Summa", enter: "Tölov summasi; barça tölovlar yiğindisi çek jamiga teng bölişi şart." },
        { n: 20, name: "Tranzaksiya raqami", enter: "Ixtiyoriy: terminal yoki tölov tizimi raqami." },
        { n: 21, name: "Saqlaş", enter: "Tölovni çekka qöşadi." },
      ],
    },
    {
      title: "Tasdiqlangan çek",
      fields: [
        { n: 22, name: "Holat", enter: "Qoralama, Ötkazilgan yoki Bekor qilingan." },
        { n: 23, name: "Şartnoma · Provodkalar", enter: "Çek uçun hujjatni şablondan çiqariş; çek provodkalari." },
        { n: 24, name: "Qaytariş yaratiş", enter: "Şu çek asosida çakana qaytariş oçadi." },
        {
          n: 25,
          name: "Bekor qiliş",
          enter: "Çekni bekor qiladi (tasdiqlaş söraladi).",
          affects: "Provodkalar storno, tovar omborga qaytadi. Asosida qaytariş bölsa — avval uni bekor qiling.",
        },
        { n: 26, name: "Tölovlar", enter: "Çek tölovlari: usul, nuqta, debet hisobi, tranzaksiya, summa." },
      ],
    },
  ],
  postings: {
    intro: "Misol: Çilonzor dökonida 2 ta çoynak × 160 000 + QQS 12%, naqd 358 400.",
    entries: [
      { when: "Tuşum", debit: "4090", credit: "9020", amount: "320 000" },
      { when: "QQS", debit: "4090", credit: "6410", amount: "38 400" },
      { when: "Tannarx", debit: "9120", credit: "2910", amount: "211 470", note: "Partiyalar böyiça (FIFO)." },
      { when: "Naqd tölov", debit: "5010", credit: "4090", amount: "358 400", note: "Kartada — 57xx (tölov nuqtasi orqali)." },
    ],
    cancel: "provodkalar storno, tovar omborga qaytadi, tölov nuqtasi operatsiyalari bekor böladi.",
  },
  errors: [
    {
      message: "Tölovlar jami … hujjat jami … ga teng bölişi kerak.",
      cause: "Tölovlar yiğindisi çek jamiga teng emas.",
      fix: "Tölov summasini töğrilang yoki yana tölov qöşing.",
    },
    {
      message: "Naqd pulsiz tölov uçun qabul qiliş nuqtasini tanlang",
      cause: "Karta yoki Click/Payme tölovida nuqta tanlanmagan.",
      fix: "Tölovni qabul qiliş nuqtasini tanlang.",
    },
    {
      message: "Ombor yoki fiskal kassa topilmadi, faol emas yoki kassa boşqa omborga biriktirilgan …",
      cause: "Kassa boşqa omborniki yoki passiv.",
      fix: "Omborni va kassani qayta tanlang.",
    },
    {
      message: "Çakana savdo faqat sömda yuritiladi.",
      cause: "Valyuta söm emas.",
      fix: "Çekni sömda kiriting.",
    },
    {
      message: "«…» omborida «…» yetarli emas …",
      cause: "Dökon omborida tovar yetarli emas.",
      fix: "Tovarni dökonga köçiring yoki miqdorni kamaytiring.",
    },
  ],
  tips: [
    "Aralaş tölovda avval naqd summani, keyin qolganini karta bilan qöşing — yangi tölov qolgan summa bilan oçiladi.",
    "Dökonda sotişdan oldin tovarni markaziy ombordan dökon omboriga köçiring.",
  ],
  topics: [
    { title: "Çakana xaridordan qaytariş", articleId: "sales/retail-return" },
    { title: "Omborlararo köçiriş", articleId: "warehouse/transfers" },
    { title: "Tölov qabul qiliş nuqtalari", articleId: "cash/acceptance-points" },
  ],
};
