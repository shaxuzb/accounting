import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 615);
const diff = px(1568, 460);
const posted = px(1568, 420);

/**
 * «Inventarizatsiya» (1C «Инвентаризация товаров»): the count of a warehouse, its differences and
 * the surplus/shortage adjustments it posts. It follows InventoryCountDetailPage,
 * InventoryCountLinesEditor, InventoryCountService and InventoryCountLifecycleService; the
 * example is the demo organization's count of its Chilonzor shop.
 */
export const inventoryArticle: ManualArticle = {
  id: "warehouse/inventory",
  sectionId: "warehouse",
  title: "Inventarizatsiya",
  summary:
    "Ombordagi tovarlarni sanab, hisobdagi qoldiq bilan soliştiriş: sanoqni kiritiş, farqlarni köriş va tasdiqlaganda ortiqça hamda kamomadni avtomatik rasmiylaştiriş.",
  routes: ["/main/warehouses/inventory-counts"],
  screenshots: [
    {
      src: "/manual/warehouse/count-editor.jpg",
      alt: "Inventarizatsiya — sanoqni kiritiş",
      caption:
        "Ombor → Inventarizatsiya → «Yangi inventarizatsiya». «Qoldiq böyiça töldiriş» bilan qatorlar hisobdagi qoldiq bilan töladi, söng sanalgan miqdor yoziladi.",
      width: 1568,
      height: 615,
      markers: [
        editor(1, 722, 206, [256, 195, 710, 217]),
        editor(2, 661, 247, [256, 263, 669, 293]),
        editor(3, 1088, 247, [682, 263, 1096, 293]),
        editor(4, 661, 329, [256, 345, 669, 375]),
        editor(5, 600, 400, [594, 412, 752, 434]),
        editor(6, 832, 396, [761, 410, 904, 436]),
        editor(7, 1004, 396, [914, 410, 1096, 436]),
        editor(8, 636, 478, [518, 492, 640, 585]),
        editor(9, 765, 478, [765, 492, 895, 585]),
        editor(10, 275, 478, [266, 503, 286, 527]),
        editor(11, 1542, 213, [1135, 213, 1542, 239]),
        editor(12, 1542, 262, [1135, 274, 1542, 333]),
      ],
    },
    {
      src: "/manual/warehouse/count-differences.jpg",
      alt: "Inventarizatsiya farqlari",
      caption: "«Sanoqni yakunlaş» dan keyin: «Farqlar» yorliği va tasdiqlaş.",
      width: 1568,
      height: 460,
      markers: [
        diff(13, 542, 248, [256, 238, 530, 258]),
        diff(14, 546, 268, [512, 302, 580, 372]),
        diff(15, 622, 268, [583, 302, 660, 372]),
        diff(16, 823, 268, [770, 302, 877, 372]),
        diff(17, 933, 268, [880, 302, 988, 372]),
        diff(18, 1043, 268, [990, 302, 1096, 372]),
        diff(19, 1542, 286, [1135, 286, 1542, 312]),
        diff(20, 1542, 322, [1135, 322, 1542, 348]),
      ],
    },
    {
      src: "/manual/warehouse/count-posted.jpg",
      alt: "Tasdiqlangan inventarizatsiya",
      caption: "Tasdiqlangandan keyin: ikkita tuzatiş hujjati yaratilgan.",
      width: 1568,
      height: 420,
      markers: [
        posted(21, 1350, 128, [1360, 116, 1447, 140]),
        posted(22, 1542, 286, [1135, 286, 1542, 312]),
        posted(23, 1542, 346, [1135, 346, 1542, 405]),
      ],
    },
  ],
  purpose:
    "Ombordagi tovarni haqiqatda sanab, hisobdagi qoldiq bilan soliştiriş va farqlarni — kamomad va ortiqçani — hujjat bilan rasmiylaştiriş.",
  why:
    "Hisobdagi qoldiq vaqt ötişi bilan haqiqatdan farq qiladi: yöqotiş, buziliş, xato kirim. Inventarizatsiya ularni topadi va bir bosişda tuzatadi, ombor qiymati (2910) esa haqiqiy holatga keladi.",
  prerequisites: [
    { title: "Tovarlar omborga kirim qilingan", articleId: "warehouse/stock" },
    { title: "Hujjat hisoblari sozlamasida ortiqça (9390) va kamomad (5910) hisoblari", articleId: "start/document-accounts" },
    { title: "Şu omborda boşqa tugallanmagan inventarizatsiya yöq" },
  ],
  related: {
    center: "Inventarizatsiya",
    items: [
      { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
      { title: "Ortiqça va kamomad", articleId: "warehouse/adjustment" },
      { title: "Omborlararo köçiriş", articleId: "warehouse/transfers" },
      { title: "Sotuv", articleId: "sales/sale" },
    ],
  },
  steps: [
    {
      title: "Omborni tanlang va töldiring",
      text: "Sana va omborni tanlang, «Qoldiq böyiça töldiriş» ni bosing — barça tovarlar hisobdagi miqdori bilan qatorga tuşadi.",
    },
    {
      title: "Sanalganini yozing",
      text: "Har qatorda «Sanalgan miqdor» ni haqiqatda sanalganiga özgartiring (yöq bölsa — 0). «Qoralama saqlaş».",
    },
    {
      title: "Sanoqni yakunlang",
      text: "«Sanoqni yakunlaş» — hujjat qulflanadi va ombor tasdiqlangungaça bloklanadi. «Farqlar» yorliğini tekşiring.",
    },
    {
      title: "Tasdiqlang",
      text: "«Tasdiqlaş» — kamomad uçun manfiy, ortiqça uçun musbat tuzatiş hujjati özi yaratiladi va ötkaziladi.",
    },
  ],
  fieldGroups: [
    {
      title: "Hujjat",
      fields: [
        {
          n: 1,
          name: "Yorliqlar",
          enter:
            "«Umumiy ma'lumot» (holat, sanalar), «Mahsulotlar» (sanoq), «Farqlar» (natija), «Provodkalar» va «Qoldiq harakati» (tasdiqlangandan keyin).",
        },
        {
          n: 2,
          name: "Hujjat sanasi",
          required: true,
          enter: "Sanoq sanasi. Standart — hozir.",
          affects: "Tuzatiş hujjatlari şu sana bilan yoziladi; yopilgan oyga tasdiqlab bölmaydi.",
        },
        {
          n: 3,
          name: "Ombor",
          required: true,
          enter: "Sanaladigan ombor.",
          affects: "Bir omborda bir vaqtda faqat bitta tugallanmagan inventarizatsiya bölişi mumkin.",
        },
        { n: 4, name: "Izoh", enter: "Ixtiyoriy: komissiya, sabab, oy." },
      ],
    },
    {
      title: "Inventarizatsiya qatorlari",
      fields: [
        {
          n: 5,
          name: "Sanoq yakunlandimi?",
          enter: "Yoqilsa, sanoq tugagan deb belgilanadi (qaytarib bölmaydi). Odatda «Sanoqni yakunlaş» tugmasi işlatiladi.",
        },
        {
          n: 6,
          name: "Mahsulot qöşiş",
          enter: "Bitta tovarni qölda qöşadi (masalan, faqat bir neçta tovarni sanaş uçun).",
          affects: "Hujjatda yöq tovarlar soliştirilmaydi — ular hisobdan çiqarilmaydi.",
        },
        {
          n: 7,
          name: "Qoldiq böyiça töldiriş",
          enter: "Barça qatorlarni ombordagi hisob qoldiği bilan almaştiradi (avval omborni tanlang).",
          affects: "Töliq inventarizatsiya uçun şu tugmadan boşlang, keyin faqat farq bor qatorlarni özgartiring.",
        },
        {
          n: 8,
          name: "Sanalgan miqdor",
          required: true,
          enter: "Haqiqatda sanalgan miqdor. 0 — tovar umuman yöq. Oğirlik tovarida kasr mumkin (2,5 kg); markirovkali tovarda butun son.",
          affects: "Hisobdagidan kam — kamomad, köp — ortiqça.",
        },
        {
          n: 9,
          name: "Standart tannarx",
          enter: "Tovarning joriy tannarxi (özgartirilmaydi).",
          affects: "Ortiqça şu narx bilan kirim qilinadi (markirovkali donada öz tannarxi bölsa — öşa).",
        },
        {
          n: 10,
          name: "«+» (qator elementlari)",
          enter: "Markirovkali tovar donalari: ştrix-kod, seriya, markirovka raqami, tannarx. Element qöşiş/öçiriş sanalgan miqdorni ±1 özgartiradi.",
        },
        {
          n: 11,
          name: "Qoralama saqlaş / Saqlaş",
          enter: "Qoralamani saqlaydi. Qoralama omborni bloklamaydi.",
        },
        {
          n: 12,
          name: "Yaratilgan tuzatiş hujjatlari",
          enter: "Tasdiqlangandan keyin musbat (ortiqça) va manfiy (kamomad) tuzatişlarga havola.",
        },
      ],
    },
    {
      title: "Farqlar",
      fields: [
        { n: 13, name: "Jamlanma", enter: "Kam çiqqan, ortiq çiqqan va farqsiz tovarlar soni." },
        { n: 14, name: "Kutilgan", enter: "Hisobdagi qoldiq." },
        { n: 15, name: "Sanalgan", enter: "Siz kiritgan miqdor." },
        { n: 16, name: "Kam çiqqan", enter: "Hisobdagidan qança kam.", affects: "Manfiy tuzatiş: Dt 5910 Kt 2910." },
        { n: 17, name: "Ortiq çiqqan", enter: "Hisobdagidan qança köp.", affects: "Musbat tuzatiş: Dt 2910 Kt 9390." },
        { n: 18, name: "Holati", enter: "Kam çiqqan, Ortiq çiqqan yoki Farq yöq." },
        {
          n: 19,
          name: "Tasdiqlaş",
          enter: "Faqat yakunlangan sanoqda. Tasdiqlaş söraladi.",
          affects: "Ikkala tuzatiş hujjati yaratiladi va ötkaziladi, ombor blokdan çiqadi.",
        },
        {
          n: 20,
          name: "Bekor qiliş",
          enter: "Qoralama yoki yakunlangan sanoqni bekor qiladi.",
          affects: "Ombor blokdan çiqadi.",
        },
      ],
    },
    {
      title: "Tasdiqlangan inventarizatsiya",
      fields: [
        { n: 21, name: "Holat", enter: "Ötkazilgan." },
        {
          n: 22,
          name: "Bekor qiliş",
          enter: "Tasdiqlangan inventarizatsiyani bekor qiladi.",
          affects: "Uning ikkala tuzatiş hujjati ham storno qilinadi, qoldiq sanoqdan oldingi holatga qaytadi.",
        },
        {
          n: 23,
          name: "Musbat / Manfiy",
          enter: "Yaratilgan tuzatiş hujjatlarini oçadi.",
          affects: "Kamomadni keyin u yerda «Kamomadni yopiş» bilan zararga yoki aybdorga ötkazasiz.",
        },
      ],
    },
  ],
  postings: {
    intro: "Misol: Çilonzor dökoni — çangyutgiç 10 örniga 11 (ortiqça 1), çoynak 40 örniga 37 (kamomad 3).",
    entries: [
      {
        when: "Kamomad (manfiy tuzatiş)",
        debit: "5910",
        credit: "2910",
        amount: "3 × 105 735 = 317 205",
        note: "Partiyalar tannarxida. 5910 — vaqtinça: keyin «Kamomadni yopiş» bilan 9430, 4730 yoki 4860 ga ötkaziladi.",
      },
      {
        when: "Ortiqça (musbat tuzatiş)",
        debit: "2910",
        credit: "9390",
        amount: "1 × 659 060 = 659 060",
        note: "Standart tannarx bilan; omborda yangi partiya oçiladi.",
      },
    ],
    cancel: "ikkala tuzatiş storno qilinadi, ombor qoldiği sanoqdan oldingi holatiga qaytadi.",
  },
  errors: [
    {
      message: "…-ombor uçun boşqa faol inventarizatsiya mavjud.",
      cause: "Şu omborda tugallanmagan inventarizatsiya bor.",
      fix: "Öşani tasdiqlang yoki bekor qiling.",
    },
    {
      message: "…-omborda faol inventarizatsiya mavjud. '…' amaliga ruxsat berilmaydi.",
      cause: "Sanoq yakunlangan, lekin tasdiqlanmagan — ombor bloklangan: xarid, sotuv, köçiriş ötkazilmaydi.",
      fix: "Inventarizatsiyani tasdiqlang yoki bekor qiling.",
    },
    {
      message: "Id-si … bölgan inventarizatsiya tasdiqlaşdan oldin yakunlanişi kerak.",
      cause: "«Sanoqni yakunlaş» bosilmagan.",
      fix: "Avval sanoqni yakunlang.",
    },
    {
      message: "…-mahsulotning hisoblangan … miqdori notöğri.",
      cause: "Manfiy miqdor yoki markirovkali tovarda kasr.",
      fix: "Miqdorni töğrilang (0 yoki undan katta).",
    },
    {
      message: "…uçun inventarizatsiya qatori takrorlangan.",
      cause: "Bitta tovar ikki qatorda.",
      fix: "Qatorlarni birlaştiring.",
    },
    {
      message: "… hisob davri yopilgan",
      cause: "Sana yopilgan oyda.",
      fix: "Sanani oçiq oyga özgartiring.",
    },
  ],
  tips: [
    "Sanoqni boşlaşdan oldin hujjatni qoralama qilib saqlang — qoralama omborni bloklamaydi; «Sanoqni yakunlaş» dan tasdiqlaşgaça esa ombor yopiq.",
    "Töliq inventarizatsiyada «Qoldiq böyiça töldiriş» dan boşlang: hujjatda yöq tovar soliştirilmaydi.",
  ],
  topics: [
    { title: "Ortiqça va kamomadni rasmiylaştiriş", articleId: "warehouse/adjustment" },
    { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
    { title: "Hujjat hisoblari sozlamasi", articleId: "start/document-accounts" },
  ],
};
