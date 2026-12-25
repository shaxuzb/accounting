import type { ManualArticle } from "../../types";
import { px } from "./px";

const list = px(1568, 365);
const form = px(530, 520);

/**
 * «Shartnomalar»: contracts with suppliers and customers. It follows ContractListPage,
 * ContractAddEditPage, ContractService, ManualService (which contracts a document offers) and
 * the contract templates; the example is the demo organization's purchase contracts.
 */
export const contractsArticle: ManualArticle = {
  id: "purchases/contracts",
  sectionId: "purchases",
  title: "Şartnomalar",
  summary:
    "Yetkazib beruvçi va xaridorlar bilan şartnomalar: yaratiş, amal qiliş muddati, «Narxlar QQS bilan» belgisi va şartnoma hujjatini Word şablondan çiqariş.",
  routes: ["/main/purchases/contracts", "/main/sales/contracts"],
  screenshots: [
    {
      src: "/manual/purchases/contracts-list.jpg",
      alt: "Xarid şartnomalari röyxati",
      caption:
        "Xaridlar → Şartnoma (xarid şartnomalari) yoki Sotuv → Şartnoma (sotuv şartnomalari). Raqam ustiga boring — izoh şu yerda çiqadi.",
      width: 1568,
      height: 365,
      markers: [
        list(1, 428, 96, [244, 96, 428, 121]),
        list(2, 614, 96, [434, 96, 614, 121]),
        list(3, 826, 96, [621, 96, 826, 121]),
        list(4, 1325, 96, [1325, 96, 1455, 121]),
        list(5, 1550, 96, [1462, 96, 1555, 121]),
        list(6, 380, 330, [288, 165, 416, 312]),
        list(7, 1424, 330, [1388, 165, 1460, 312]),
        list(8, 1500, 330, [1462, 165, 1540, 312]),
      ],
    },
    {
      src: "/manual/purchases/contract-form.jpg",
      alt: "Şartnoma yaratiş oynasi",
      caption: "«Qöşiş» bosilganda oçiladigan oyna (tahrirlaşda ham xuddi şu oyna).",
      width: 530,
      height: 520,
      markers: [
        form(9, 250, 58, [38, 74, 257, 104]),
        form(10, 483, 58, [271, 74, 490, 104]),
        form(11, 250, 140, [38, 156, 257, 186]),
        form(12, 483, 140, [271, 156, 490, 186]),
        form(13, 250, 222, [38, 238, 257, 268]),
        form(14, 483, 222, [271, 238, 490, 268]),
        form(15, 250, 304, [38, 320, 257, 350]),
        form(16, 483, 304, [271, 320, 490, 350]),
        form(17, 490, 378, [38, 378, 490, 434]),
        form(18, 482, 462, [38, 462, 490, 495]),
      ],
    },
  ],
  purpose:
    "Kontragent bilan tuzilgan şartnomani tizimga kiritiş. Har bir xarid va sotuv hujjati şartnomaga boğlanadi, hisob-kitob va qarzlar şartnoma kesimida yuritiladi.",
  why:
    "Şartnomasiz xarid yoki sotuv hujjatini saqlab bölmaydi. Şartnoma böyiça akt-sverka, avanslarni hisobga oliş va qarzlar hisoboti çiqadi; «Narxlar QQS bilan» esa hujjatlarni töğri töldirişga yordam beradi.",
  prerequisites: [
    { title: "Kontragent (yetkazib beruvçi yoki xaridor) yaratilgan", route: "/main/settings/counterparty" },
    { title: "Mas'ul şaxslar röyxati (ixtiyoriy)", route: "/main/settings/contract-responsible-persons" },
    { title: "Şartnoma şablonlari (Word hujjat uçun, ixtiyoriy)", route: "/main/settings/contract-templates" },
  ],
  related: {
    center: "Şartnoma",
    items: [
      { title: "Sotib oliş", articleId: "purchases/purchase" },
      { title: "Sotuv", articleId: "sales/sale" },
      { title: "Bank operatsiyalari", articleId: "bank/operations" },
      { title: "Debitor va kreditor qarzlar", articleId: "reports/settlements" },
    ],
  },
  steps: [
    {
      title: "«Qöşiş» ni bosing",
      text: "Xarid şartnomasi uçun Xaridlar → Şartnoma, sotuv uçun Sotuv → Şartnoma sahifasidan. Xarid hujjatining özida «Şartnoma» maydonidagi «+» bilan ham yaratiş mumkin.",
    },
    {
      title: "Kontragentni tanlang",
      text: "Taşkilot va yetkazib beruvçini (yoki mijozni) tanlang. Şartnoma turi sahifaga qarab özi qöyiladi.",
    },
    {
      title: "Muddatni kiriting",
      text: "Şartnoma sanasi, boşlaniş va (bölsa) tugaş sanasi. Tugaş sanasi böş — muddatsiz.",
    },
    {
      title: "Yakunlang",
      text: "Narxlar QQS bilan bölsa belgini yoqing, izoh yozing va «Yakunlaş» ni bosing.",
    },
  ],
  fieldGroups: [
    {
      title: "Röyxat sahifasi",
      fields: [
        {
          n: 1,
          name: "Qidiriş",
          enter: "Kontragent nomi, şartnoma raqami yoki mas'ul şaxs böyiça qidiriş.",
        },
        {
          n: 2,
          name: "Mas'ul şaxs",
          enter: "Faqat tanlangan mas'ul şaxsning şartnomalarini körsatadi.",
        },
        {
          n: 3,
          name: "Sanadan — Sanagaça",
          enter: "Şartnoma sanasi böyiça oraliq.",
        },
        {
          n: 4,
          name: "Excelga yuklaş",
          enter: "Joriy filtrlar böyiça barça şartnomalarni Excel faylga yuklaydi.",
        },
        {
          n: 5,
          name: "Qöşiş",
          enter: "Yangi şartnoma oynasini oçadi.",
        },
        {
          n: 6,
          name: "Şartnoma raqami",
          enter: "Içki raqam saqlaşda avtomatik beriladi (100000001 dan boşlab). Bossangiz, şartnoma kartoçkasi oçiladi.",
          affects:
            "Hujjatlardagi röyxatda yetkazib beruvçining şartnoma raqami (EDO yoki 1C dan kelgan) bölsa, öşa körinadi, bölmasa — içki raqam.",
        },
        {
          n: 7,
          name: "Holati",
          enter: "Aktiv yoki Passiv.",
          affects: "Passiv şartnoma yangi hujjatlarda tanlanmaydi.",
        },
        {
          n: 8,
          name: "Amallar",
          enter: "Tahrirlaş va öçiriş.",
          affects:
            "Öçiriş şartnomani butunlay öçirmaydi — passiv qiladi. Eski hujjatlar unga boğliq qoladi, yangilarida tanlanmaydi.",
        },
      ],
    },
    {
      title: "Şartnoma oynasi",
      fields: [
        {
          n: 9,
          name: "Taşkilot",
          required: true,
          enter: "Sizning taşkilotingiz — joriy tanlangan taşkilot özi qöyiladi.",
          affects: "Şartnoma doim joriy tanlangan taşkilotga yoziladi.",
        },
        {
          n: 10,
          name: "Yetkazib beruvçi / Mijoz",
          required: true,
          enter: "Şartnoma tuzilgan kontragent. Xarid hujjatidagi «+» dan oçilsa, öşa kontragent qöyiladi va qulflanadi.",
          affects: "Hujjatda faqat şu kontragent tanlanganda bu şartnoma taklif qilinadi.",
        },
        {
          n: 11,
          name: "Şartnoma turi",
          required: true,
          enter: "«Yetkazib beruvçi bilan şartnoma» (xarid) yoki «Xaridor bilan şartnoma» (sotuv) — sahifaga qarab özi tanlanadi.",
          affects:
            "Xarid şartnomasi böyiça tölovlarda hisob-kitob hisobi 6010, sotuv şartnomasida 4010 böladi.",
        },
        {
          n: 12,
          name: "Mas'ul şaxs (ixtiyoriy)",
          enter: "Şartnomaga javobgar xodim. «+» bilan yangisini qöşiş mumkin.",
          affects: "Röyxatda filtr sifatida işlatiladi.",
        },
        {
          n: 13,
          name: "Şartnoma sanasi",
          required: true,
          enter: "Şartnoma imzolangan sana. Standart — bugun.",
          affects: "Word hujjatda va röyxatda körinadi.",
        },
        {
          n: 14,
          name: "Boşlaniş sanasi",
          required: true,
          enter: "Şartnoma kuçga kirgan sana. Tugaş sanasidan keyin böla olmaydi.",
          affects: "Hujjat sanasi şu sanadan oldin bölsa, şartnoma hujjatda tanlanmaydi.",
        },
        {
          n: 15,
          name: "Tugaş sanasi",
          enter: "Şartnoma muddati tugaydigan kun. Böş — muddatsiz.",
          affects: "Hujjat sanasi bu kundan keyin bölsa, şartnoma hujjatda tanlanmaydi — yangi şartnoma tuziş yoki muddatni uzaytiriş kerak.",
        },
        {
          n: 16,
          name: "Izoh",
          enter: "Şartnoma predmeti, masalan «Maişiy texnika yetkazib beriş». 1000 belgigaça.",
          affects: "Röyxatda körinadi.",
        },
        {
          n: 17,
          name: "Narxlar QQS bilan",
          enter: "Faqat xarid şartnomasida. Yetkazib beruvçi narxlarni QQS içida bersa yoqing.",
          onChange: "Mavjud hujjatlar özgarmaydi.",
          affects:
            "Şu şartnoma tanlangan yangi xaridda «Narx QQS bilan» özi yoqiladi (hujjatda özgartiriş mumkin).",
        },
        {
          n: 18,
          name: "Yakunlaş",
          enter: "Şartnomani saqlaydi. Yangi şartnoma doim «Aktiv» holatda yaratiladi; tahrirlaşda «Holati» maydoni ham çiqadi.",
          affects: "Xarid hujjatidan oçilgan bölsa, yangi şartnoma hujjatda özi tanlanadi.",
        },
      ],
    },
    {
      title: "Şartnoma hujjati (Word)",
      fields: [
        {
          name: "«Şartnoma» tugmasi",
          enter:
            "Xarid, sotuv va çakana savdo hujjatlari röyxati va kartoçkasida bor. Şablonni tanlaysiz, PDF körinişini körasiz va Word yoki PDF qilib yuklab olasiz.",
          affects:
            "Hujjatga taşkilot, kontragent, şartnoma (raqam, sana, muddat), summalar (raqam va söz bilan) va tovarlar jadvali özi qöyiladi.",
        },
        {
          name: "Şartnoma şablonlari",
          enter:
            "Sozlamalar → Şartnoma şablonlari: har tur (Xarid, Sotuv, Çakana savdo, Xizmat körsatiş, Ijara, Boşqa) uçun Word şablon; bittasini «Asosiy» qiliş mumkin. Şablon brauzerda tahrirlanadi.",
          affects: "Şablon bölmasa, tugma «… uçun şablon yöq» deb ogohlantiradi.",
        },
      ],
    },
  ],
  errors: [
    {
      message: "… majburiy",
      cause: "Taşkilot, kontragent, şartnoma turi, şartnoma sanasi yoki boşlaniş sanasi böş.",
      fix: "Böş maydonlarni töldirib, «Yakunlaş» ni qayta bosing.",
    },
    {
      message: "Id-si … bölgan şartnoma mas'ul şaxsi joriy taşkilotda topilmadi.",
      cause: "Tanlangan mas'ul şaxs passiv yoki boşqa taşkilotniki.",
      fix: "Boşqa mas'ul şaxsni tanlang yoki maydonni böş qoldiring.",
    },
    {
      message: "Xarid hujjatida şartnoma röyxati böş",
      cause:
        "Kontragentning hujjat sanasida amal qiladigan faol şartnomasi yöq (muddat tugagan, hali boşlanmagan yoki şartnoma passiv).",
      fix: "Şartnoma muddatini tekşiring yoki «+» bilan yangi şartnoma yarating.",
    },
  ],
  tips: [
    "Bir kontragent bilan bir neçta şartnoma bölişi mumkin — qarzlar va avanslar har şartnoma böyiça alohida yuritiladi.",
    "Şartnomani öçiriş örniga muddatini tugating: eski hujjatlar töğri körinadi, yangilarida tanlanmaydi.",
  ],
  topics: [
    { title: "Sotib oliş", articleId: "purchases/purchase" },
    { title: "Sotuv", articleId: "sales/sale" },
    { title: "Debitor va kreditor qarzlar", articleId: "reports/settlements" },
    { title: "Bank operatsiyalari", articleId: "bank/operations" },
  ],
};
