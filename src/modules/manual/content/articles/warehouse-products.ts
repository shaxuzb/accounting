import type { ManualArticle } from "../../types";
import { px } from "./px";

const list = px(1568, 400);
const modal = px(852, 527);

/**
 * «Tovarlar va xizmatlar»: the catalog, kept as product groups with their products (or service
 * groups with services). It follows ProductListPage, ProductCardModal, ProductFields and
 * ProductGroupService; the example is the demo organization's «Maishiy texnika» group.
 */
export const productsArticle: ManualArticle = {
  id: "warehouse/products",
  sectionId: "warehouse",
  title: "Tovarlar va xizmatlar",
  summary:
    "Tovar va xizmatlar katalogi: tovar qöşiş, guruhga biriktiriş, MXIK kodi, birlik, QQS stavkasi va markirovka belgisi.",
  routes: ["/main/warehouses/products"],
  screenshots: [
    {
      src: "/manual/warehouse/products-list.jpg",
      alt: "Mahsulotlar röyxati",
      caption: "Ombor → Mahsulotlar. Guruh qatorini «+» bilan oçsangiz, içidagi tovarlar körinadi.",
      width: 1568,
      height: 400,
      markers: [
        list(1, 395, 70, [242, 84, 384, 107]),
        list(2, 588, 95, [393, 84, 574, 108]),
        list(3, 1415, 72, [1428, 83, 1557, 109]),
        list(4, 236, 156, [253, 149, 270, 165]),
        list(5, 500, 156, [308, 143, 676, 171]),
        list(6, 660, 277, [280, 176, 1468, 356]),
        list(7, 1530, 185, [1488, 203, 1522, 351]),
      ],
    },
    {
      src: "/manual/warehouse/product-modal.jpg",
      alt: "Tovar oynasi",
      caption: "Tovar ustiga bosganda oçiladigan oyna. «Mahsulot yaratiş» ham şu maydonlar bilan oçiladi.",
      width: 852,
      height: 527,
      markers: [
        modal(8, 440, 60, [18, 48, 330, 72]),
        modal(9, 230, 100, [18, 110, 421, 135]),
        modal(10, 640, 100, [430, 110, 834, 135]),
        modal(11, 230, 151, [18, 162, 421, 187]),
        modal(12, 760, 151, [430, 162, 834, 187]),
        modal(13, 230, 203, [18, 213, 421, 238]),
        modal(14, 760, 203, [430, 213, 834, 238]),
        modal(15, 230, 255, [18, 265, 834, 290]),
        modal(16, 230, 306, [18, 317, 421, 342]),
        modal(17, 760, 306, [430, 317, 834, 342]),
        modal(18, 230, 410, [18, 420, 421, 445]),
        modal(19, 760, 410, [430, 420, 680, 445]),
        modal(20, 210, 465, [18, 452, 183, 478]),
        modal(21, 755, 498, [773, 486, 834, 511]),
      ],
    },
  ],
  purpose:
    "Taşkilot sotib oladigan va sotadigan har bir tovar va xizmatni bir marta katalogga kiritiş. Keyin xarid, sotuv, köçiriş va boşqa hujjatlarda faqat röyxatdan tanlanadi.",
  why:
    "Ombor qoldiği, tannarx va hisobotlar tovar kesimida yuritiladi. MXIK kodi va birlik hisob-faktura va soliq hisobotlari uçun majburiy; QQS stavkasi va markirovka belgisi hujjatlarni özi töldiradi.",
  prerequisites: [
    { title: "Tovarning MXIK (IKPU) kodi ma'lum — 17 raqam" },
    { title: "Qaysi tovarlar markirovka bilan yuritilişi aniq" },
  ],
  related: {
    center: "Tovar",
    items: [
      { title: "Sotib oliş", articleId: "purchases/purchase" },
      { title: "Sotuv", articleId: "sales/sale" },
      { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
      { title: "Omborlararo köçiriş", articleId: "warehouse/transfers" },
    ],
  },
  steps: [
    {
      title: "Guruh yarating",
      text: "Sozlamalar → Savdo va ombor → Mahsulot guruhlari: «Qöşiş» ni bosing va nomini yozing (masalan, «Maişiy texnika»). Mahsulotlar sahifasida guruhlar faqat körsatiladi.",
    },
    {
      title: "Tovar qöşing",
      text: "Ombor → Mahsulotlar: «Mahsulot yaratiş» ni bosing, nomi, guruhi, MXIK, birligi, QQS stavkasi va markirovka belgisini kiriting va «Saqlaş» ni bosing.",
    },
    {
      title: "Tovarni oçib köring",
      text: "Guruh qatorini bosing, keyin tovarni bosing: maydonlari, narxlari, qoldiği, tarixi va hisob sçyotlari bitta oynada oçiladi.",
    },
    {
      title: "Hujjatlarda tanlang",
      text: "Tovar endi xarid, sotuv va köçiriş hujjatlarida röyxatdan çiqadi.",
    },
  ],
  fieldGroups: [
    {
      title: "Röyxat sahifasi",
      fields: [
        {
          n: 1,
          name: "Mahsulotlar / Servislar",
          enter: "Tovar guruhlari yoki xizmat guruhlari örtasida almaştiriş.",
          affects: "Xizmatlar omborga kirmaydi va qoldiqqa ega bölmaydi.",
        },
        {
          n: 2,
          name: "Qidiriş",
          enter: "Guruh yoki tovar nomi böyiça. Mos kelgan guruhlar özi oçiladi va topilgan tovarlar körsatiladi.",
        },
        {
          n: 3,
          name: "Mahsulot yaratiş",
          enter: "Yangi tovar (yoki «Servis yaratiş» — xizmat) oynasini oçadi.",
        },
        {
          n: 4,
          name: "«+» (oçiş)",
          enter: "Guruh içidagi tovarlarni şu yerda körsatadi.",
        },
        {
          n: 5,
          name: "Mahsulot turi (guruh nomi)",
          enter: "Bosilsa, guruh içi oçiladi. Guruhning özi bu yerda özgartirilmaydi. Guruhga biriktirilmagan tovarlar «Guruhsiz» qatorida turadi.",
        },
        {
          n: 6,
          name: "Guruh tovarlari",
          enter: "Mahsulot nomi, MXIK kodi, ştrix-kod, birlik va holati. Bosilsa, tovar oynasi oçiladi.",
        },
        {
          n: 7,
          name: "Amallar",
          enter: "Tovarni tahrirlaş yoki öçiriş.",
          affects: "Öçirilgan tovar «Deaktiv» böladi — eski hujjatlardagi ma'lumot yöqolmaydi.",
        },
      ],
    },
    {
      title: "Tovar oynasi",
      fields: [
        {
          n: 8,
          name: "Yorliqlar",
          enter: "Asosiy maydonlar, narxlar, omborlardagi qoldiq, kirim-çiqim tarixi va hisob sçyotlari. Yangi tovarda faqat maydonlar böladi.",
        },
        {
          n: 9,
          name: "Nomi",
          required: true,
          enter: "Tovarning töliq nomi, masalan «Elektr çoynak 1,7 L».",
          affects: "Hujjatlar, hisob-faktura va hisobotlarda şu nom çiqadi.",
        },
        {
          n: 10,
          name: "Guruh",
          enter: "Tovar qaysi guruhda turişi. Ikki marta bosilsa (yoki lupa bosilsa), guruhning öz oynasi oçiladi va nomini şu yerda özgartiriş mumkin.",
        },
        {
          n: 11,
          name: "MXIK",
          enter: "Mahsulot va xizmatlarning identifikatsiya kodi — aynan 17 raqam. Ixtiyoriy, lekin hisob-faktura uçun kerak.",
          affects:
            "Excel'dan xarid importida tovar MXIK böyiça topiladi; hisob-faktura va soliq hisobotlarida körinadi.",
        },
        {
          n: 12,
          name: "Qadoq kodi va nomi",
          enter: "MXIK tanlanganda klassifikatordan özi töladi; bir neçta qadoq bölsa, keragi tanlanadi.",
          affects: "Hisob-fakturada çiqadi.",
        },
        {
          n: 13,
          name: "Birlik",
          required: true,
          enter: "Ölçov birligi: dona, kg, litr va hokazo.",
          affects: "Hujjat qatorida birlik özi qöyiladi.",
        },
        {
          n: 14,
          name: "Nomenklatura turi",
          enter: "Tovar, material, tayyor mahsulot va hokazo.",
          affects: "Tovar qaysi hisobda saqlanişini belgilaydi.",
        },
        {
          n: 15,
          name: "Ştrix-kod, artikul va ma'lumot",
          enter: "Ixtiyoriy: ştrix-kod va artikul böyiça tovar qidiriladi; ma'lumot — 1000 belgigaça izoh.",
        },
        {
          n: 16,
          name: "Standart QQS stavkasi",
          enter: "Tovarning odatiy QQS stavkasi (12%, 0%, QQSsiz ...). Ixtiyoriy.",
          affects: "Xarid va sotuv qatorida tovar tanlanganda stavka özi qöyiladi (keyin özgartiriş mumkin).",
        },
        {
          n: 17,
          name: "Eng kam qoldiq",
          enter: "Ixtiyoriy.",
          affects: "Ombordagi qoldiq şundan kamaysa, boşqaruv panelida ogohlantiriş çiqadi.",
        },
        {
          n: 18,
          name: "Holati",
          enter: "Faqat mavjud tovarni tahrirlaşda: Aktiv yoki Deaktiv.",
        },
        {
          n: 19,
          name: "Markirovkali",
          enter:
            "Faqat tovarlarda. Yoqilsa — har dona öz markirovka kodi bilan hisobga olinadi; öçiq — miqdor böyiça. Yangi tovarda standart yoqilgan.",
          onChange: "Tovar böyiça omborda harakat bölgandan keyin özgartirib bölmaydi.",
          affects:
            "Xarid, köçiriş va qaytarişda markirovka kodlarini kiritiş/tanlaş oynasi oçiladi; ombor qoldiğida kodlar röyxati körinadi.",
        },
        {
          n: 20,
          name: "Sotiladi / Xarid qilinadi",
          enter: "Ikkala tugma ham standart yoqilgan. Kamida bittasi yoqilgan bölişi şart.",
        },
        {
          n: 21,
          name: "Saqlaş",
          enter: "Tovarni darhol bazaga yozadi. Özgariş bölmasa, öçiq turadi.",
        },
      ],
    },
  ],
  errors: [
    {
      message: "… majburiy",
      cause: "Nomi yoki birlik böş.",
      fix: "Majburiy maydonlarni töldiring.",
    },
    {
      message: "MXIK aynan 17 ta raqamdan iborat bölişi kerak",
      cause: "MXIK kodi qisqa yoki uzun.",
      fix: "Kodni tekşiring (tasnif.soliq.uz) yoki maydonni böş qoldiring.",
    },
    {
      message: "Mahsulot «Sotiladi» yoki «Xarid qilinadi»dan kamida bittasi bilan belgilanişi kerak",
      cause: "Ikkala tugma ham öçirilgan.",
      fix: "Kamida bittasini yoqing.",
    },
    {
      message: "'…' böyiça omborda harakat bor — markirovkali/markirovkasiz hisobini endi özgartirib bölmaydi.",
      cause: "Tovar allaqaçon xarid yoki boşqa hujjatda işlatilgan.",
      fix: "Hisob usulini özgartiriş kerak bölsa, yangi tovar yarating.",
    },
    {
      message: "Kodi '…' bölgan tovar guruhi allaqaçon mavjud.",
      cause: "Şunday guruh oldin yaratilgan.",
      fix: "Boşqa kod yozing yoki kodni böş qoldiring — tizim özi beradi.",
    },
  ],
  tips: [
    "Markirovka belgisini birinçi xariddan oldin töğri qöying — keyin özgartirib bölmaydi.",
    "Xizmatlarni (transport, ijara, maslahat) «Servislar» bölimida alohida guruhga kiriting.",
    "Katalogda yöq tovarlarni xarid importida «Topilmagan MXIK kodlarini belgilaş» bilan ham birdaniga yaratiş mumkin.",
  ],
  topics: [
    { title: "Sotib oliş", articleId: "purchases/purchase" },
    { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
    { title: "Omborlararo köçiriş", articleId: "warehouse/transfers" },
    { title: "Sotuv", articleId: "sales/sale" },
  ],
};
