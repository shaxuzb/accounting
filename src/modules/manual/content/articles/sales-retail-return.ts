import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 410);

/**
 * «Chakana xaridordan qaytarish» (1C «Возврат товаров от покупателя» по чеку): goods a shop
 * customer brings back, on the basis of the posted check, with the money paid back. It follows
 * ReturnEditorPage (retail kind), ReturnDocService and ReturnDocContextBuilder; the example is the
 * demo organization's kettle returned at its Chilonzor shop.
 */
export const retailReturnArticle: ManualArticle = {
  id: "sales/retail-return",
  sectionId: "sales",
  title: "Çakana xaridordan qaytariş",
  summary:
    "Dökon xaridori qaytargan tovarni çek asosida rasmiylaştiriş: tuşum va QQS kamayadi, tovar omborga qaytadi, pul tölangan joyidan qaytariladi.",
  routes: ["/main/sales/retail-returns"],
  screenshots: [
    {
      src: "/manual/sales/retail-return-editor.jpg",
      alt: "Çakana qaytariş",
      caption:
        "Sotuv → Çakana qaytariş → «Yangi qaytariş» yoki tasdiqlangan çekdagi «Qaytariş yaratiş». Raqam ustiga boring — izoh şu yerda çiqadi.",
      width: 1568,
      height: 410,
      markers: [
        editor(1, 540, 112, [376, 129, 548, 155]),
        editor(2, 1036, 112, [562, 129, 1044, 155]),
        editor(3, 1535, 112, [1058, 129, 1540, 155]),
        editor(4, 500, 176, [252, 166, 490, 187]),
        editor(5, 336, 242, [257, 198, 416, 224]),
        editor(6, 467, 242, [423, 198, 511, 224]),
        editor(7, 565, 242, [517, 198, 613, 224]),
        editor(8, 1212, 340, [1193, 255, 1298, 357]),
        editor(9, 1318, 300, [1299, 255, 1422, 357]),
        editor(10, 1310, 376, [1330, 362, 1554, 390], { callout: "Qaytariladigan summa", calloutSide: "left" }),
      ],
    },
  ],
  purpose:
    "Çakana xaridor tovarni qaytarganda: tuşum va QQS kamayadi, tovar sotilgandagi tannarxi bilan omborga qaytadi, pul çekda tölangan joyidan (kassadan) qaytariladi.",
  why:
    "Çekni bekor qiliş emas, qaytariş qilinadi: çek öz kunida qoladi, qaytariş öz sanasida yoziladi, kassa va tuşum hisobotlari töğri çiqadi.",
  prerequisites: [
    { title: "Asos çek tasdiqlangan", articleId: "sales/retail" },
    { title: "Kassada qaytariladigan pul bor", articleId: "cash/book" },
  ],
  related: {
    center: "Çakana qaytariş",
    items: [
      { title: "Çakana sotuv", articleId: "sales/retail" },
      { title: "Kassa", articleId: "cash/book" },
      { title: "Ombor qoldiği", articleId: "warehouse/stock" },
    ],
  },
  steps: [
    { title: "Çekni tanlang", text: "Tasdiqlangan çekdan «Qaytariş yaratiş» ni bosing yoki «Asos hujjat» dan çekni tanlang." },
    { title: "Miqdor", text: "Qaytgan tovar miqdorini «Qaytariladi» ga yozing." },
    { title: "Sabab", text: "Izohga qaytariş sababini yozing." },
    { title: "Ötkazing", text: "«Ötkaziş» — tovar omborga qaytadi, pul kassadan çiqadi." },
  ],
  fieldGroups: [
    {
      title: "Hujjat",
      fields: [
        { n: 1, name: "Sana", required: true, enter: "Qaytariş sanasi va vaqti. Çek sanasidan oldin böla olmaydi." },
        {
          n: 2,
          name: "Asos hujjat",
          required: true,
          enter: "Tasdiqlangan çek: «№ · sana · summa».",
          affects: "Ombor, narx, QQS, hisoblar va pul qaytariladigan joy çekdan olinadi.",
        },
        { n: 3, name: "Izoh", enter: "Qaytariş sababi." },
        { n: 4, name: "Ombor · Valyuta", enter: "Çekdan; tovar şu omborga qaytadi." },
        { n: 5, name: "Hammasini qaytariş", enter: "Barça qatorlarga töliq miqdorni qöyadi." },
        { n: 6, name: "Saqlaş", enter: "Qoralama sifatida saqlaydi." },
        { n: 7, name: "Ötkaziş", enter: "Saqlaydi va ötkazadi.", affects: "Tovar qaytadi, pul kassadan çiqadi, provodkalar yoziladi." },
      ],
    },
    {
      title: "Qatorlar",
      fields: [
        { n: 8, name: "Qaytariş mumkin", enter: "Çekdagi miqdor, oldingi qaytarişlar ayirilgan." },
        { n: 9, name: "Qaytariladi", required: true, enter: "Qaytgan miqdor (markirovkali tovarda — kodlar)." },
        { n: 10, name: "Summa", enter: "Qaytariladigan summa; ötkazilgandan keyin QQS bilan jami." },
      ],
    },
  ],
  postings: {
    intro: "Misol: 1 ta çoynak qaytarildi — 160 000 + QQS 19 200, naqd pul qaytarildi.",
    entries: [
      { when: "Tuşum kamaydi", debit: "9040", credit: "4090", amount: "160 000" },
      { when: "QQS kamaydi", debit: "6410", credit: "4090", amount: "19 200" },
      { when: "Tovar omborga qaytdi", debit: "2910", credit: "9120", amount: "105 735", note: "Sotilgandagi tannarxi bilan." },
      { when: "Pul qaytarildi", debit: "4090", credit: "5010", amount: "179 200", note: "Çekda tölangan joyidan." },
    ],
    cancel: "provodkalar storno qilinadi, tovar ombordan qayta çiqadi, pul kassaga qaytadi.",
  },
  errors: [
    {
      message: "Qaytariş faqat ötkazilgan (tasdiqlangan) hujjat asosida qilinadi.",
      cause: "Çek tasdiqlanmagan yoki bekor qilingan.",
      fix: "Tasdiqlangan çekni tanlang.",
    },
    {
      message: "«…»: köpi bilan N qaytariş mumkin …",
      cause: "Miqdor çekdagidan (oldingi qaytarişlar ayirilgan) köp.",
      fix: "Miqdorni kamaytiring.",
    },
    {
      message: "Bu hujjat asosida ötkazilgan qaytariş bor — avval qaytarişni bekor qiling.",
      cause: "Çekni bekor qilmoqçisiz, unga qaytariş bor.",
      fix: "Avval qaytarişni bekor qiling.",
    },
  ],
  tips: ["Karta bilan tölangan çek qaytarilsa, pul tölov nuqtasi orqali qaytariladi — kassa qoldiğiga ta'sir qilmaydi."],
  topics: [
    { title: "Çakana sotuv", articleId: "sales/retail" },
    { title: "Xaridordan qaytariş", articleId: "sales/customer-return" },
  ],
};
