import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 455);
const posted = px(1568, 400);

/**
 * «Xaridordan qaytarish» (1C «Возврат товаров от покупателя»): goods a customer gives back, on the
 * basis of the posted sale. It follows ReturnEditorPage, ReturnDocService and
 * ReturnDocContextBuilder; the example is the demo organization's return of an air conditioner
 * from BARAKA MARKET.
 */
export const customerReturnArticle: ManualArticle = {
  id: "sales/customer-return",
  sectionId: "sales",
  title: "Xaridordan qaytariş",
  summary:
    "Mijoz qaytargan tovarni sotuv asosida rasmiylaştiriş: tuşum va QQS kamayadi, tovar sotilgandagi tannarxi bilan omborga qaytadi, mijoz qarzi kamayadi.",
  routes: ["/main/sales/sale-returns"],
  screenshots: [
    {
      src: "/manual/sales/customer-return-editor.jpg",
      alt: "Xaridordan qaytariş hujjati",
      caption:
        "Sotuv → Xaridordan qaytariş → «Yangi qaytariş» yoki ötkazilgan sotuvdagi «Qaytariş yaratiş». Raqam ustiga boring — izoh şu yerda çiqadi.",
      width: 1568,
      height: 455,
      markers: [
        editor(1, 540, 112, [376, 129, 548, 155]),
        editor(2, 1036, 112, [562, 129, 1044, 155]),
        editor(3, 1535, 112, [1058, 129, 1540, 155]),
        editor(4, 724, 176, [252, 166, 712, 187]),
        editor(5, 336, 242, [257, 198, 416, 224]),
        editor(6, 467, 242, [423, 198, 511, 224]),
        editor(7, 565, 242, [517, 198, 613, 224]),
        editor(8, 1212, 380, [1193, 255, 1298, 404]),
        editor(9, 1318, 340, [1299, 255, 1422, 404]),
        editor(10, 1445, 332, [1423, 255, 1554, 404]),
        editor(11, 1310, 422, [1318, 409, 1554, 437], { callout: "Qaytariladigan summa", calloutSide: "left" }),
      ],
    },
    {
      src: "/manual/sales/customer-return-posted.jpg",
      alt: "Ötkazilgan qaytariş",
      caption: "Ötkazilgan qaytariş: faqat qaytgan qatorlar körinadi.",
      width: 1568,
      height: 400,
      markers: [
        posted(12, 350, 128, [268, 134, 338, 154]),
        posted(13, 311, 242, [257, 198, 366, 224]),
        posted(14, 417, 242, [372, 198, 463, 224]),
        posted(15, 1245, 300, [1193, 312, 1298, 348], { callout: "Sotuvdan yana qaytariş mumkin bölgan qoldiq", calloutSide: "left" }),
      ],
    },
  ],
  purpose:
    "Mijoz sotib olingan tovarning bir qismini yoki hammasini qaytarganda uni hujjat bilan rasmiylaştiriş: daromad va QQS kamayadi, tovar omborga qaytadi, mijoz qarzi kamayadi.",
  why:
    "Sotuvni bekor qiliş örniga qaytariş qilinadi: sotuv öz davrida qoladi, qaytariş esa öz sanasida yoziladi (1C dagi kabi), akt-sverka va QQS deklaratsiyasi töğri çiqadi.",
  prerequisites: [
    { title: "Asos sotuv ötkazilgan", articleId: "sales/sale" },
    { title: "Qaytariş sanasi oçiq oyda", articleId: "accounting/period-close" },
    { title: "Omborda faol inventarizatsiya yöq", articleId: "warehouse/inventory" },
  ],
  related: {
    center: "Qaytariş",
    items: [
      { title: "Sotuv", articleId: "sales/sale" },
      { title: "Ombor qoldiği", articleId: "warehouse/stock" },
      { title: "Debitor va kreditor qarzlar", articleId: "reports/settlements" },
      { title: "Bank: pulni qaytariş", articleId: "bank/operations" },
    ],
  },
  steps: [
    { title: "Sotuvni tanlang", text: "Ötkazilgan sotuvdan «Qaytariş yaratiş» ni bosing yoki «Asos hujjat» dan sotuvni tanlang." },
    { title: "Miqdorni kiriting", text: "Qaytgan tovar qatorida «Qaytariladi» ni yozing yoki «Hammasini qaytariş» ni bosing." },
    { title: "Sababini yozing", text: "Izohga qaytariş sababini yozing." },
    { title: "Ötkazing", text: "«Ötkaziş» — tovar omborga qaytadi, provodkalar yoziladi." },
  ],
  fieldGroups: [
    {
      title: "Hujjat",
      fields: [
        {
          n: 1,
          name: "Sana",
          required: true,
          enter: "Tovar qaytarilgan sana va vaqt. Standart — hozir.",
          affects: "Sotuv sanasidan oldin va yopilgan oyda böla olmaydi.",
        },
        {
          n: 2,
          name: "Asos hujjat",
          required: true,
          enter: "Ötkazilgan sotuv: «№ · sana · mijoz · summa». Saqlangandan keyin özgartirilmaydi.",
          onChange: "Kiritilgan miqdorlar tozalanadi, jadval yangi sotuv qatorlari bilan töladi.",
          affects: "Mijoz, şartnoma, ombor, valyuta, narx, QQS va hisoblar sotuvdan olinadi.",
        },
        { n: 3, name: "Izoh", enter: "Qaytariş sababi." },
        { n: 4, name: "Kontragent · Ombor · Valyuta", enter: "Sotuvdan körsatiladi; tovar şu omborga qaytadi." },
        { n: 5, name: "Hammasini qaytariş", enter: "Har qatorga qaytariş mumkin bölgan butun miqdorni qöyadi." },
        { n: 6, name: "Saqlaş", enter: "Qoralama sifatida saqlaydi (ombor va provodkaga ta'sir qilmaydi)." },
        {
          n: 7,
          name: "Ötkaziş",
          enter: "Saqlaydi va ötkazadi.",
          affects: "Tovar omborga qaytadi, provodkalar yoziladi, mijoz qarzi kamayadi.",
        },
      ],
    },
    {
      title: "Qatorlar",
      fields: [
        {
          n: 8,
          name: "Qaytariş mumkin",
          enter: "Sotilgan miqdor, oldingi qaytarişlar ayirilgan holda.",
          affects: "«Qaytariladi» bundan oşmaydi.",
        },
        {
          n: 9,
          name: "Qaytariladi",
          required: true,
          enter: "Qaytgan miqdor. Markirovkali tovarda qaytgan kodlar tanlanadi.",
          onChange: "Qator summasi va jami qayta hisoblanadi.",
        },
        { n: 10, name: "Summa (QQSsiz) / Jami", enter: "Narx × miqdor; ötkazilgandan keyin QQS bilan jami." },
        { n: 11, name: "Jami", enter: "Qaytariş summasi.", affects: "Mijoz qarzi şunça kamayadi (QQS bilan)." },
      ],
    },
    {
      title: "Ötkazilgan qaytariş",
      fields: [
        { n: 12, name: "Holat", enter: "Ötkazilgan — faqat öqiladi." },
        {
          n: 13,
          name: "Bekor qiliş",
          enter: "Qaytarişni bekor qiladi (tasdiqlaş söraladi).",
          affects: "Provodkalar storno, tovar yana ombordan çiqadi, mijoz qarzi tiklanadi.",
        },
        { n: 14, name: "Provodkalar", enter: "Qaytariş provodkalari." },
        { n: 15, name: "Qaytariş mumkin", enter: "Sotuvdan yana qança qaytariş mumkinligi." },
      ],
    },
  ],
  postings: {
    intro: "Misol: BARAKA MARKET 1 ta konditsionerni qaytardi — 5 300 000 + QQS 636 000.",
    entries: [
      {
        when: "Tuşum kamaydi",
        debit: "9040",
        credit: "4010",
        amount: "5 300 000",
        note: "«Qaytarilgan tovarlar» hisobi; oy yopilganda sotuv daromadini kamaytiradi.",
      },
      { when: "Sotuv QQSi kamaydi", debit: "6410", credit: "4010", amount: "636 000", note: "Faqat QQS tölovçida." },
      {
        when: "Tovar omborga qaytdi",
        debit: "2910",
        credit: "9120",
        amount: "4 218 269,23",
        note: "Sotilgandagi tannarxi bilan; omborda yangi partiya oçiladi.",
      },
    ],
    cancel: "provodkalar storno qilinadi, tovar ombordan qayta çiqadi, mijoz qarzi tiklanadi.",
  },
  errors: [
    {
      message: "Qaytariş faqat ötkazilgan (tasdiqlangan) hujjat asosida qilinadi.",
      cause: "Sotuv ötkazilmagan yoki bekor qilingan.",
      fix: "Ötkazilgan sotuvni tanlang.",
    },
    {
      message: "«…»: köpi bilan N qaytariş mumkin …",
      cause: "Miqdor qolgan miqdordan katta.",
      fix: "Miqdorni kamaytiring.",
    },
    {
      message: "Qaytariş sanasi asos hujjat sanasidan oldin bölişi mumkin emas.",
      cause: "Sana sotuvdan oldin.",
      fix: "Sanani töğrilang.",
    },
    {
      message: "Bu hujjat asosida ötkazilgan qaytariş bor — avval qaytarişni bekor qiling.",
      cause: "Sotuvni bekor qilmoqçisiz, unga qaytariş bor.",
      fix: "Avval qaytarişni bekor qiling.",
    },
  ],
  tips: [
    "Mijozga pul qaytarilsa, bank yoki kassadan tölov hujjatini qiling — qaytariş faqat qarzni kamaytiradi.",
    "Xizmatdan voz keçiş qaytariş bilan emas, tuzatiş hujjati bilan rasmiylaştiriladi.",
  ],
  topics: [
    { title: "Sotuv", articleId: "sales/sale" },
    { title: "Yetkazib beruvçiga qaytariş", articleId: "purchases/supplier-return" },
    { title: "Debitor va kreditor qarzlar", articleId: "reports/settlements" },
  ],
};
