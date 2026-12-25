import type { ManualArticle } from "../../types";
import { px } from "./px";

const list = px(1568, 240);
const doc = px(1568, 665);
const settle = px(426, 362);

/**
 * «Ortiqcha va kamomadni rasmiylashtirish» (Ombor → Qoldiqni tuzatish; 1C «Оприходование» /
 * «Списание товаров»): stock booked in or written off, and a shortage then charged to loss, an
 * employee or a supplier. It follows InventoryAdjustmentDetailPage, InventoryShortageSettlement,
 * InventoryAdjustmentLifecycleService and InventoryAdjustmentContextBuilder; the example is the
 * demo organization's shortage from its Chilonzor count.
 */
export const adjustmentArticle: ManualArticle = {
  id: "warehouse/adjustment",
  sectionId: "warehouse",
  title: "Ortiqça va kamomadni rasmiylaştiriş",
  summary:
    "Qoldiqni tuzatiş hujjati: ortiqça tovarni kirim qiliş, kamomad, buzilgan yoki yöqolgan tovarni hisobdan çiqariş va kamomadni zarar yoki aybdorga ötkaziş.",
  routes: ["/main/warehouses/inventory-adjustments"],
  screenshots: [
    {
      src: "/manual/warehouse/adjustment-list.jpg",
      alt: "Qoldiqni tuzatiş röyxati",
      caption: "Ombor → Qoldiqni tuzatiş. Inventarizatsiya yaratgan tuzatişlar ham şu yerda.",
      width: 1568,
      height: 240,
      markers: [
        list(1, 1430, 96, [1430, 96, 1521, 121]),
        list(2, 925, 146, [830, 165, 980, 232]),
        list(3, 1040, 146, [982, 165, 1265, 232]),
        list(4, 1300, 146, [1267, 165, 1433, 232]),
        list(5, 1540, 146, [1435, 165, 1540, 232]),
      ],
    },
    {
      src: "/manual/warehouse/adjustment-shortage.jpg",
      alt: "Kamomad hujjati",
      caption: "Ötkazilgan kamomad: öng tomonda «Kamomad (5910)» kartasi.",
      width: 1568,
      height: 665,
      markers: [
        doc(6, 661, 188, [293, 188, 669, 216]),
        doc(7, 1088, 188, [733, 188, 1096, 216]),
        doc(8, 661, 259, [256, 273, 669, 300]),
        doc(9, 1088, 314, [289, 314, 1096, 344]),
        doc(10, 799, 497, [270, 508, 807, 536]),
        doc(11, 1074, 490, [858, 490, 1082, 520]),
        doc(12, 523, 554, [320, 554, 531, 584]),
        doc(13, 300, 603, [270, 615, 338, 634]),
        doc(14, 470, 603, [438, 615, 648, 634]),
        doc(15, 1542, 213, [1135, 213, 1542, 275]),
        doc(16, 1542, 286, [1135, 286, 1542, 336]),
        doc(17, 1540, 383, [1123, 365, 1555, 507]),
        doc(18, 1542, 468, [1135, 468, 1542, 494]),
        doc(19, 1555, 520, [1123, 520, 1555, 546]),
      ],
    },
    {
      src: "/manual/warehouse/shortage-settle.jpg",
      alt: "Kamomadni yopiş oynasi",
      caption: "«Kamomadni yopiş»: kamomad kimning hisobiga ötişini tanlaş.",
      width: 426,
      height: 362,
      markers: [
        settle(20, 334, 163, [19, 154, 324, 208]),
        settle(21, 407, 210, [119, 210, 407, 239]),
        settle(22, 407, 279, [19, 279, 407, 309]),
        settle(23, 268, 333, [276, 320, 407, 346]),
      ],
    },
  ],
  purpose:
    "Ombor qoldiğini hujjat bilan özgartiriş: topilgan (ortiqça) tovarni kirim qiliş yoki kamomad, buzilgan, yöqolgan tovarni hisobdan çiqariş. Kamomad keyin zararga, aybdor xodimga yoki yetkazib beruvçiga ötkaziladi.",
  why:
    "Qoldiq faqat hujjat orqali özgaradi: ombor va buxgalteriya (2910) doim mos böladi, har bir hisobdan çiqarişning sababi va summasi qayd etiladi.",
  prerequisites: [
    { title: "Hujjat hisoblari sozlamasida ortiqça (9390) va kamomad (5910) hisoblari", articleId: "start/document-accounts" },
    { title: "Omborda faol inventarizatsiya yöq", articleId: "warehouse/inventory" },
  ],
  related: {
    center: "Qoldiqni tuzatiş",
    items: [
      { title: "Inventarizatsiya", articleId: "warehouse/inventory" },
      { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
      { title: "Qölda provodka", articleId: "accounting/manual-entry" },
    ],
  },
  steps: [
    {
      title: "Tur va omborni tanlang",
      text: "«Qöşiş» → sana, ombor va tuzatiş turi (Ortdi, Topilgan — kirim; Kamaydi, Hisobdan çiqariş, Buzilgan, Yöqolgan — çiqim).",
    },
    {
      title: "Tovarlarni kiriting",
      text: "Har qatorda tovar va miqdor. Kirimda narxni yozing yoki böş qoldiring — oxirgi kirim narxi olinadi.",
    },
    {
      title: "Tasdiqlang",
      text: "«Tasdiqlaş» — qoldiq özgaradi, provodka yoziladi.",
    },
    {
      title: "Kamomadni yoping",
      text: "Kamomad 5910 da turadi: «Kamomadni yopiş» bilan zararga, xodimga yoki yetkazib beruvçiga ötkazing.",
    },
  ],
  fieldGroups: [
    {
      title: "Röyxat",
      fields: [
        { n: 1, name: "Qöşiş", enter: "Yangi tuzatiş hujjatini oçadi." },
        {
          n: 2,
          name: "Tuzatiş turi",
          enter: "Turning nomi: yaşil — kirim (Ortdi, Topilgan, Tuzatiş), qizil — çiqim (Kamaydi, Hisobdan çiqariş, Buzilgan, Yöqolgan).",
        },
        { n: 3, name: "Izoh", enter: "Inventarizatsiya yaratgan hujjatda «Inventarizatsiya №… natijasi»." },
        { n: 4, name: "Holati", enter: "Qoralama, Ötkazilgan yoki Bekor qilingan." },
        { n: 5, name: "Amallar", enter: "Qoralamani tahrirlaş yoki öçiriş." },
      ],
    },
    {
      title: "Hujjat",
      fields: [
        {
          n: 6,
          name: "Sana",
          required: true,
          enter: "Tuzatiş sanasi. Standart — hozir.",
          affects: "Kirim narxi şu sanagaça bölgan oxirgi kirimdan olinadi; yopilgan oyga tasdiqlab bölmaydi.",
        },
        { n: 7, name: "Ombor", required: true, enter: "Qoldiği özgaradigan ombor.", onChange: "Tovarlar röyxati şu ombor böyiça yuklanadi." },
        {
          n: 8,
          name: "Tuzatiş turi",
          required: true,
          enter: "Kirim yoki çiqim turi.",
          affects: "Kirimda markirovkalar yoziladi va «Narx (1 dona)» çiqadi; çiqimda markirovkalar ombordagilardan tanlanadi.",
        },
        { n: 9, name: "Izoh", enter: "Sabab: dalolatnoma raqami, komissiya qarori." },
      ],
    },
    {
      title: "Mahsulot qatorlari",
      fields: [
        { n: 10, name: "Mahsulot nomi", required: true, enter: "Ombordagi tovar (yonida qoldiği körinadi)." },
        { n: 11, name: "Birlik", required: true, enter: "Tovardan özi töladi." },
        {
          n: 12,
          name: "Miqdor",
          required: true,
          enter: "Kirim yoki çiqim miqdori. Markirovkali tovarda — kodlar soni.",
        },
        {
          name: "Narx (1 dona)",
          enter: "Faqat kirimda. Böş — şu sanagaça oxirgi kirim narxi.",
          affects: "Hali heç kirim qilinmagan tovarga narx kiritiş şart.",
        },
        { n: 13, name: "Qoldiq", enter: "Ombordagi joriy qoldiq." },
        { n: 14, name: "Markirovka", enter: "Kirimda kodlarni yoziş/Excel'dan joylaş, çiqimda ombordagi kodlarni tanlaş." },
      ],
    },
    {
      title: "Amallar va kamomad",
      fields: [
        { n: 15, name: "Saqlaş / Tasdiqlaş", enter: "Qoralamani saqlaydi; tasdiqlaş avval saqlab, keyin ötkazadi." },
        {
          n: 16,
          name: "Bekor qiliş / inventarizatsiya havolasi",
          enter:
            "Oddiy tuzatiş storno bilan bekor qilinadi. Inventarizatsiya yaratgan tuzatiş örniga havola çiqadi — u inventarizatsiya bilan birga bekor qilinadi.",
        },
        {
          n: 17,
          name: "Kamomad (5910)",
          enter: "Çiqim tuzatişida: 5910 ga yozilgan summa, yopilgani va oçiq qoldiği.",
        },
        { n: 18, name: "Kamomadni yopiş", enter: "Oçiq kamomadni kimning hisobiga ötkaziş oynasini oçadi." },
        { n: 19, name: "Provodkalar hisoboti", enter: "Hujjat provodkalari." },
      ],
    },
    {
      title: "Kamomadni yopiş oynasi",
      fields: [
        {
          n: 20,
          name: "Kimning hisobiga",
          enter:
            "Zararga (Dt 9430 — Kt 5910) — aybdor yöq yoki tabiiy yöqotiş; Aybdor xodimga (Dt 4730) — undiriladi; Yetkazib beruvçi / taşuvçiga (Dt 4860) — da'vo.",
        },
        { n: 21, name: "Xarajat moddasi / Xodim / Kontragent", enter: "Tanlangan yönalişga qarab: xarajat moddasi, aybdor xodim yoki kontragent." },
        { n: 22, name: "Summa", enter: "Standart — butun oçiq qoldiq; qismlab yopiş mumkin.", affects: "Oçiq kamomaddan oşmasligi kerak." },
        { n: 23, name: "Kamomadni yopiş", enter: "Qölda provodka yaratib ötkazadi." },
      ],
    },
  ],
  postings: {
    intro: "Misol: inventarizatsiyada 3 ta çoynak kam çiqdi (317 205) va kamomad zararga ötkazildi.",
    entries: [
      { when: "Kamomad / hisobdan çiqariş", debit: "5910", credit: "2910", amount: "317 205", note: "Partiyalar tannarxida (FIFO)." },
      { when: "Ortiqça / topilgan", debit: "2910", credit: "9390", amount: "Miqdor × narx", note: "Omborda yangi partiya oçiladi." },
      { when: "Kamomad zararga", debit: "9430", credit: "5910", amount: "Yopilgan summa" },
      { when: "Kamomad aybdor xodimga", debit: "4730", credit: "5910", amount: "Yopilgan summa" },
      { when: "Kamomad yetkazib beruvçi / taşuvçiga", debit: "4860", credit: "5910", amount: "Yopilgan summa" },
    ],
    cancel: "provodkalar va ombor harakati hujjat sanasi bilan storno qilinadi.",
  },
  errors: [
    {
      message: "«…» uçun narx kiriting: bu tovar hali kirim qilinmagan, ortiqça qiymatsiz kira olmaydi …",
      cause: "Kirim turida narx böş va tovarning oldingi kirimi yöq.",
      fix: "«Narx (1 dona)» ni kiriting.",
    },
    {
      message: "…-mahsulot miqdori … birliklar soni … ga mos emas.",
      cause: "Markirovkali tovarda miqdor kodlar soniga teng emas.",
      fix: "Kodlarni qöşing yoki miqdorni moslang.",
    },
    {
      message: "Bu hujjat inventarizatsiya №… natijasi — uni inventarizatsiyani bekor qiliş orqali bekor qiling.",
      cause: "Inventarizatsiya yaratgan tuzatiş alohida bekor qilinmoqda.",
      fix: "Inventarizatsiyani oçing va uni bekor qiling.",
    },
    {
      message: "Summa 0 dan katta va oçiq kamomaddan (…) oşmasligi kerak.",
      cause: "«Kamomadni yopiş» da summa notöğri.",
      fix: "Oçiq qoldiqdan oşmaydigan summa yozing.",
    },
    {
      message: "…-omborda faol inventarizatsiya mavjud. …",
      cause: "Omborda yakunlangan, lekin tasdiqlanmagan inventarizatsiya bor.",
      fix: "Avval inventarizatsiyani tasdiqlang yoki bekor qiling.",
    },
  ],
  tips: [
    "Kamomadni inventarizatsiya orqali rasmiylaştirgan ma'qul — farqlar özi hisoblanadi.",
    "Kamomad 5910 da yopilmagan holda qolmasin: oy oxirigaça komissiya qarori böyiça yoping.",
  ],
  topics: [
    { title: "Inventarizatsiya", articleId: "warehouse/inventory" },
    { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
    { title: "Qölda provodka", articleId: "accounting/manual-entry" },
  ],
};
