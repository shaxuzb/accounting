import type { ManualArticle } from "../../types";
import { px } from "./px";

const upload = px(1568, 330);
const parsed = px(1568, 711);
const missingBank = px(1568, 480);
const missingCounterparty = px(1568, 520);
const save = px(1568, 250);

/**
 * «Bank ko'chirmasini import qilish»: loading the bank's statement, checking and completing its
 * operations and saving them as bank documents. Every statement here follows the code
 * (BankStatementImportPage, BankStatementCard, the two «belgilash» modals, bankOffsetDefaults,
 * BankStatementParserService, BankOperationClassifier, BankOperationService.CreateMany); the
 * example is the demo organization's October statement from «O'zsanoatqurilishbank».
 */
export const bankStatementImportArticle: ManualArticle = {
  id: "bank/statement-import",
  sectionId: "bank",
  title: "Bank köçirmasini import qiliş",
  summary:
    "Bankdan olingan köçirmani (Excel yoki bank-klientning 1C fayli) yuklab, undagi barça tölov va tuşumlarni bir yöla bank hujjatlariga aylantiriş: tizim operatsiyalarni özi tasniflaydi, kontragent va hisobvaraqlarni topadi, siz faqat yetişmaganini töldirasiz.",
  routes: ["/main/bank/import"],
  screenshots: [
    {
      src: "/manual/bank/statement-upload.jpg",
      alt: "Bank köçirmasini yuklaş oynasi",
      caption: "Bank → Bank operatsiyalari → «Import». Avval bankni tanlang, keyin faylni yuklang. Raqam ustiga boring — izoh şu yerning özida çiqadi.",
      width: 1568,
      height: 330,
      markers: [
        upload(1, 1232, 100, [1119, 108, 1347, 139]),
        upload(2, 898, 192, [257, 172, 1541, 296]),
        upload(3, 1400, 98, [1355, 108, 1446, 135]),
        upload(4, 1497, 98, [1455, 108, 1540, 135]),
      ],
    },
    {
      src: "/manual/bank/statement-parsed.jpg",
      alt: "Yuklangan köçirma: xulosa, hisob kartoçkasi va operatsiyalar",
      caption: "Fayl öqilgandan keyin: tepada xulosa, pastda hisob raqami kartoçkasi va uning operatsiyalari.",
      width: 1568,
      height: 711,
      markers: [
        parsed(5, 872, 104, [770, 117, 975, 141]),
        parsed(6, 1075, 104, [986, 117, 1164, 141]),
        parsed(7, 1254, 104, [1173, 117, 1336, 141]),
        parsed(8, 336, 214, [256, 205, 352, 250]),
        parsed(9, 648, 205, [515, 218, 782, 237]),
        parsed(10, 1100, 203, [949, 214, 1257, 240]),
        parsed(11, 1397, 203, [1266, 214, 1528, 240]),
        parsed(12, 360, 286, [282, 292, 440, 385]),
        parsed(13, 838, 286, [455, 292, 1222, 333]),
        parsed(14, 1278, 286, [1232, 300, 1325, 327]),
        parsed(15, 1430, 286, [1332, 300, 1528, 327]),
        parsed(16, 551, 404, [470, 412, 633, 440]),
        parsed(17, 715, 404, [634, 412, 797, 440]),
        parsed(18, 896, 404, [798, 412, 994, 440]),
        parsed(19, 1093, 404, [995, 412, 1191, 440]),
        parsed(20, 1298, 404, [1192, 412, 1405, 440]),
        parsed(21, 1467, 404, [1418, 412, 1516, 440]),
      ],
    },
    {
      src: "/manual/bank/statement-columns.jpg",
      alt: "Operatsiyalar jadvalining öng qismi",
      caption: "Jadvalni öngga suring: izoh, şartnoma, summa va qarama-qarşi hisobvaraq ustunlari.",
      width: 1568,
      height: 711,
      markers: [
        parsed(22, 736, 404, [614, 412, 859, 440]),
        parsed(23, 950, 404, [860, 412, 1040, 440]),
        parsed(24, 1138, 404, [1041, 412, 1236, 440]),
        parsed(25, 1326, 404, [1237, 412, 1417, 440], {
          callout: "Tasnifga qarab özi tanlanadi: 4010, 6010, 9430, 64xx…",
          calloutSide: "bottom",
        }),
      ],
    },
    {
      src: "/manual/bank/statement-missing-bank.jpg",
      alt: "Yetişmayotgan bank ma'lumotlarini belgilaş oynasi",
      caption: "Köçirmadagi hisob raqami taşkilotda hali yöq bölsa oçiladigan oyna.",
      width: 1568,
      height: 480,
      markers: [
        missingBank(26, 872, 328, [772, 339, 973, 370]),
        missingBank(27, 1071, 328, [987, 339, 1155, 370]),
        missingBank(28, 783, 404, [394, 412, 1173, 445], {
          callout: "Bank hisobi tanlanmasa — köçirmadagi raqam bilan yangi hisob yaratiladi",
          calloutSide: "bottom",
        }),
      ],
    },
    {
      src: "/manual/bank/statement-missing-counterparty.jpg",
      alt: "Topilmagan kontragentlarni yaratiş oynasi",
      caption: "Köçirmadagi STIR böyiça topilmagan kontragentlarni şu yerning özida yaratiş.",
      width: 1568,
      height: 520,
      markers: [
        missingCounterparty(29, 268, 270, [51, 280, 486, 440]),
        missingCounterparty(30, 607, 270, [550, 280, 665, 440]),
        missingCounterparty(31, 823, 270, [666, 280, 980, 440]),
        missingCounterparty(32, 1243, 270, [981, 280, 1505, 440]),
        missingCounterparty(33, 783, 450, [51, 453, 1516, 485]),
      ],
    },
    {
      src: "/manual/bank/statement-save.jpg",
      alt: "Saqlaşni tasdiqlaş oynasi",
      caption: "«Saqlaş» bosilganda neçta operatsiya saqlanişi va neçtasi ekranda qolişi aytiladi.",
      width: 1568,
      height: 250,
      markers: [
        save(34, 784, 74, [614, 83, 954, 231], {
          callout: "Hujjatlar qoralama bölib saqlanadi — provodka tasdiqlanganda yoziladi",
          calloutSide: "right",
        }),
      ],
    },
  ],
  purpose:
    "Bank köçirmasidagi har bir tuşum va tölovni alohida bank hujjati (bank kirimi yoki bank çiqimi) qilib kiritiş — qölda birma-bir yozmasdan. Tizim faylni öqiydi, har bir operatsiyani tasniflaydi (kontragent, bank komissiyasi, inkassatsiya …), kontragent, şartnoma va qarama-qarşi hisobvaraqni özi qöyadi; siz tekşirasiz, yetişmaganini töldirasiz va saqlaysiz.",
  why:
    "Bank hisobidagi pul harakati faqat bank hujjatlari orqali hisobga tuşadi: 5110 qoldiği, xaridor va yetkazib beruvçilar bilan hisob-kitob (4010, 6010), soliq tölovlari va bank xarajatlari şu hujjatlardan keladi. Köçirmani import qiliş bu hujjatlarni tez va xatosiz kiritadi, bir operatsiya ikki marta kiritilişiga yöl qöymaydi va hisobdagi qoldiqni köçirma bilan soliştiradi.",
  prerequisites: [
    { title: "Bankdan köçirma: .xlsx / .xlsm yoki bank-klientning 1C fayli (.txt), 5 MB gaça" },
    { title: "Taşkilot STIRi köçirmadagi STIR bilan bir xil", articleId: "start/organization" },
    { title: "Hisoblar rejasida 5110 (valyuta uçun 5210) bor", articleId: "start/chart-of-accounts" },
    { title: "Kontragentlarning şartnomalari kiritilgan (bölmasa, şu yerda «+» bilan qöşiladi)", articleId: "purchases/contracts" },
    { title: "Valyuta hisobi uçun — operatsiya sanalariga Markaziy bank kursi yuklangan" },
  ],
  related: {
    center: "Köçirma importi",
    items: [
      { title: "Bank operatsiyalari", articleId: "bank/operations" },
      { title: "Taşkilot bank hisoblari", route: "/main/settings/org-bank-accounts" },
      { title: "Kontragentlar", route: "/main/settings/counterparty" },
      { title: "Şartnomalar", articleId: "purchases/contracts" },
      { title: "Hisoblar rejasi", articleId: "start/chart-of-accounts" },
    ],
  },
  steps: [
    {
      title: "Bankni tanlang va faylni yuklang",
      text: "Röyxatdan köçirma qaysi bankdan ekanini tanlang (tizim faylni şu bankning şabloni böyiça öqiydi), söng faylni maydonga taşlang yoki bosib tanlang.",
    },
    {
      title: "Bank hisobini belgilang",
      text: "Köçirmadagi hisob raqami taşkilotda hali bölmasa, «Yetişmayotgan bank ma'lumotlarini belgilaş» ni bosing: mavjud hisobni tanlang yoki böş qoldiring — yangi hisob özi yaratiladi.",
    },
    {
      title: "Topilmagan kontragentlarni yarating",
      text: "«Topilmagan kontragentlarni belgilaş» oynasida telefon va manzilni töldiring — kontragentlar bir yöla yaratilib, operatsiyalarga qöyiladi.",
    },
    {
      title: "Qizil qatorlarni tekşiring",
      text: "«Tekşiriş talab etiladi» bölgan qatorlarga tasnif va qarama-qarşi hisobvaraqni tanlang; kontragent operatsiyalarida şartnoma tanlanganini tekşiring.",
    },
    {
      title: "Saqlang va hujjatlarni tasdiqlang",
      text: "«Saqlaş» → «Tasdiqlaş». Tayyor operatsiyalar qoralama bank hujjatlari bölib saqlanadi; ularni Bank operatsiyalari röyxatida tasdiqlaganingizda provodkalar yoziladi.",
    },
  ],
  fieldGroups: [
    {
      title: "Faylni yuklaş",
      fields: [
        {
          n: 1,
          name: "Bank turi",
          required: true,
          enter: "Köçirma olingan bank (masalan «Özsanoatqurilişbank» ATB, «Trastbank» XAB). Bank tanlanmagunça fayl yuklab bölmaydi.",
          onChange: "Fayl şu bankning şabloni va şu bankning tasniflaş qoidalari böyiça öqiladi.",
          affects: "Operatsiyalarning tasnifi (komissiya, inkassatsiya, kontragent …) şu bank qoidalaridan olinadi.",
        },
        {
          n: 2,
          name: "Fayl",
          required: true,
          enter:
            "Bankning Excel köçirmasi (.xlsx, .xlsm) yoki bank-klientdan «1C ga eksport» qilingan fayl (1CClientBankExchange, .txt). Hajmi 5 MB gaça. Eski .xls faylni Excel'da oçib, .xlsx qilib saqlang.",
          onChange:
            "Fayl öqiladi va har bir hisob raqami alohida kartoçka bölib çiqadi. 1C fayli tanlangan bankdan qat'i nazar öqiladi. Yangi fayl yuklaş uçun avval «Tozalaş» ni bosing.",
          affects: "Hali heç narsa saqlanmaydi — faqat ekranga çiqadi.",
        },
        {
          n: 3,
          name: "Tozalaş",
          enter: "Yuklangan köçirmani, filtrlarni va saqlanmagan özgarişlarni butunlay tozalaydi.",
          affects: "Saqlangan hujjatlarga ta'sir qilmaydi.",
        },
        {
          n: 4,
          name: "Saqlaş",
          enter: "Kamida bitta operatsiya töliq bölganda faol böladi. Pastda «Saqlaş» bölimiga qarang.",
        },
      ],
    },
    {
      title: "Filtrlar va xulosa",
      fields: [
        {
          n: 5,
          name: "Yangi / Mavjud / Barçasi",
          enter:
            "Yangi — tizimda hali yöq operatsiyalar (standart). Mavjud — avval kiritilganlari: bank hisobi, bank hujjat raqami, sana, yönaliş va summa bir xil bölgan, bekor qilinmagan hujjat bor. Barçasi — hammasi.",
          affects: "Mavjud operatsiyalar kulrang, özgartirilmaydi va qayta saqlanmaydi.",
        },
        {
          n: 6,
          name: "Sana oraliği",
          enter: "Faqat şu kunlardagi operatsiyalarni körsatadi.",
          affects: "Faqat körinişga ta'sir qiladi — saqlaşda filtrdan qat'i nazar barça tayyor operatsiyalar saqlanadi.",
        },
        {
          n: 7,
          name: "Tasniflaş (filtr)",
          enter: "Faqat tanlangan turdagi operatsiyalarni körsatadi, masalan «Tekşiriş talab etiladi».",
          affects: "Faqat körinişga ta'sir qiladi.",
        },
        {
          n: 8,
          name: "Saqlaşga tayyor",
          enter: "Hamma majburiy ma'lumoti töldirilgan operatsiyalar soni — «Saqlaş» aynan şularni saqlaydi.",
          affects:
            "Operatsiya tayyor bölişi uçun: taşkilot bank hisobi va bank hisobvaraği (5110), tasnif, qarama-qarşi hisobvaraq; «Kontragent» tasnifida — kontragent va şartnoma ham.",
        },
        {
          n: 9,
          name: "… ta operatsiyada majburiy ma'lumot yetişmaydi",
          enter: "Hali töldirilmagan yangi operatsiyalar soni. Ular saqlanmaydi, ekranda qoladi.",
        },
        {
          n: 10,
          name: "Yetişmayotgan bank ma'lumotlarini belgilaş",
          enter: "Köçirmadagi hisob raqami taşkilot bank hisoblarida topilmaganda yoki valyutasi noma'lum bölganda faol. Oyna oçiladi (pastga qarang).",
        },
        {
          n: 11,
          name: "Topilmagan kontragentlarni belgilaş",
          enter: "Köçirmadagi STIR böyiça topilmagan kontragentlar soni (bir kontragentga bir neçta operatsiya bölsa ham bitta). Oyna oçiladi (pastga qarang).",
        },
      ],
    },
    {
      title: "Hisob raqami kartoçkasi",
      fields: [
        {
          n: 12,
          name: "Bank, fayl va hisob raqami",
          enter: "Köçirmadagi bank filiali, fayl nomi, operatsiyalar soni va taşkilotning hisob raqami. Sarlavhani bossangiz, jadval yiğiladi yoki oçiladi.",
        },
        {
          n: 13,
          name: "Köçirma davri · Valyuta · Boşlanğiç qoldiq · Yakuniy qoldiq · Jami kirim · Jami çiqim",
          enter:
            "Köçirmaning özidan: davr, valyuta, davr boşi va oxiridagi qoldiq, kirimlar (Dt 5110) va çiqimlar (Kt 5110) jami. Özgartirilmaydi.",
          affects:
            "Hisobdagi qoldiq köçirmaning boşlanğiç balansidan farq qilsa, qizil yozuv çiqadi: «Hisobdagi qoldiq: … — köçirma bilan mos emas». Bu oldingi davr operatsiyalari töliq kiritilmaganini bildiradi.",
        },
        {
          n: 14,
          name: "Öçiriş",
          enter: "Butun kartoçkani (şu hisob raqamining barça operatsiyalarini) ekrandan olib taşlaydi.",
          affects: "Heç narsa saqlanmaydi; tizimdagi hujjatlarga ta'sir qilmaydi.",
        },
        {
          n: 15,
          name: "Bank hisobvaraği",
          required: true,
          enter: "Bu hisob raqami qaysi buxgalteriya hisobida yuritiladi: söm uçun 5110, valyuta uçun 5210 — özi qöyiladi.",
          affects: "Barça operatsiyalarning bank tomoni: kirimda Dt 5110, çiqimda Kt 5110.",
        },
      ],
    },
    {
      title: "Operatsiyalar jadvali",
      fields: [
        {
          name: "Sana · Tölov hujjati №",
          enter: "Köçirmadan. Özgartirilmaydi.",
          affects: "Bank hujjati şu sana bilan yoziladi; hujjat raqami takroriy kiritişni aniqlaşda işlatiladi.",
        },
        {
          n: 16,
          name: "Hisob raqami (köçirmadan)",
          enter: "Pul kelgan yoki ketgan kontragentning hisob raqami, köçirmadagidek.",
        },
        {
          n: 17,
          name: "Tölovçi / oluvçi (köçirmadan)",
          enter: "Köçirmadagi nom. Tizim kontragentni STIR böyiça topadi; topilmasa — «Topilmagan kontragentlarni belgilaş» orqali yarating.",
          affects: "Hisob-kitob şu kontragent böyiça yuritiladi (4010 / 6010 analitikasi).",
        },
        {
          n: 18,
          name: "Kontragent hisob raqami (bizda)",
          enter:
            "Kontragentning tizimda saqlangan bank hisoblaridan biri. Yöq bölsa, «+» bilan köçirmadagi raqamni kontragentga qöşing — u şu kontragentning şu raqamli barça qatorlariga qöyiladi.",
          affects: "Majburiy emas; hujjatda kontragent hisobi sifatida körinadi.",
        },
        {
          n: 19,
          name: "Operatsiya turi",
          required: true,
          enter:
            "Operatsiya turi: Kontragent, Bank komissiyasi, Bank xizmati, Terminal / ekvayring, Inkassatsiya, Ustav kapitaliga badal, Jismoniy şaxs kartasi. Bank qoidalari böyiça özi tanlanadi; heç bir qoidaga tuşmasa — «Tekşiriş talab etiladi» (qator qizil).",
          onChange:
            "Boğlangan hujjat tozalanadi, qarama-qarşi hisobvaraq yangi turga qarab qayta tanlanadi (özingiz tanlagan hisob saqlanadi). Kontragent va Bank xizmatidan boşqa turda kontragent va şartnoma olib taşlanadi.",
          affects: "Qaysi qarama-qarşi hisobvaraq va qaysi turdagi bank hujjati (masalan, «Xaridordan tölov») yaratilişini belgilaydi.",
        },
        {
          n: 20,
          name: "Qaysi hujjat uçun",
          enter:
            "Ixtiyoriy: tölov qaysi hujjat uçun ekanini körsatiş — tuşumda sotuv, tölovda xarid hujjati; inkassatsiyada inkassatsiya hujjati.",
          affects: "Tölov aynan şu hujjatni yopadi; bir inkassatsiyani ikki marta boğlab bölmaydi.",
        },
        {
          n: 21,
          name: "Amallar (öçiriş)",
          enter: "Qatorni ekrandan olib taşlaydi (tasdiqlaş söraladi). Mavjud operatsiyalarda faol emas.",
          affects: "Faqat ekrandan — bu operatsiya saqlanmaydi.",
        },
        {
          n: 22,
          name: "Tölov maqsadi",
          enter: "Tölov maqsadi, köçirmadagidek. Ustiga borsangiz töliq matn çiqadi.",
          affects: "Saqlangan bank hujjatining izohiga yoziladi.",
        },
        {
          n: 23,
          name: "Şartnoma",
          required: true,
          enter:
            "Faqat «Kontragent» va «Bank xizmati» turlarida. Kontragentning şartnomasi özi qöyiladi; yöq bölsa, «+» bilan yarating — tuşumda xaridor, tölovda yetkazib beruvçi şartnomasi oçiladi.",
          affects: "Hisob-kitob şartnoma böyiça yuritilsa, qarz va avans şu şartnoma kesimida hisoblanadi.",
        },
        {
          n: 24,
          name: "Kirim (Dt 5110) · Çiqim (Kt 5110)",
          enter: "Summa: Kirim — hisobga tuşgan pul (5110 debeti), Çiqim — hisobdan çiqqan pul (5110 krediti). Bankning öz köçirmasida bular teskari nomlanadi: tuşum «Kredit», çiqim «Debet». Özgartirilmaydi.",
        },
        {
          n: 25,
          name: "Qarama-qarşi hisobvaraq",
          required: true,
          enter:
            "Tasnif va yönalişga qarab özi tanlanadi: xaridordan tuşum — 4010; yetkazib beruvçiga tölov — 6010; bank komissiyasi va xizmati — 9430; ustav kapitaliga badal — 4610; inkassatsiya va ekvayring — 5710. Tölov maqsadida soliq belgisi bölsa — soliq hisobi: JŞDS 6420, QQS 6410, foyda soliği 6430, INPS 6530 va h.k.",
          onChange: "Tanlangan hisob operatsiya turiga mos kelmasa, operatsiya turi «Boşqa kirim / Boşqa çiqim» böladi.",
          affects: "Provodkaning ikkinçi tomoni: kirimda Kt, çiqimda Dt şu hisob.",
        },
      ],
    },
    {
      title: "Yetişmayotgan bank ma'lumotlari oynasi",
      fields: [
        {
          n: 26,
          name: "Bank hisobi",
          enter: "Bu hisob raqamini taşkilotning mavjud bank hisoblaridan biriga boğlaş. Böş qoldirilsa — yangi hisob yaratiladi.",
          affects:
            "Yangi hisob köçirmadagi bank, filial, raqam va valyuta bilan Sozlamalar → Taşkilot bank hisoblariga qöşiladi (asosiy emas).",
        },
        {
          n: 27,
          name: "Valyuta",
          required: true,
          enter: "Köçirma valyutani körsatmagan bölsa söraladi (Özbek sömi, AQŞ dollari …).",
          affects: "Bank hisobvaraği (5110 yoki 5210) va valyuta kursi şunga qarab olinadi.",
        },
        {
          n: 28,
          name: "Yakunlaş",
          enter: "Tanlanganlarni saqlaydi: kerak bölsa hisobni yaratadi va kartoçkaga qöyadi.",
          onChange: "Muvaffaqiyatli bölsa «Bank hisoblari muvaffaqiyatli qöşildi» çiqadi va kartoçka qizil rangdan çiqadi.",
        },
      ],
    },
    {
      title: "Topilmagan kontragentlar oynasi",
      fields: [
        {
          n: 29,
          name: "Kontragent · Soni",
          enter: "Köçirmadagi nom va şu kontragentga tegişli operatsiyalar soni. Nom yoki STIR faylda bölmasa, şu yerda yoziladi.",
        },
        {
          n: 30,
          name: "QQS tölovçisi",
          enter: "Kontragent QQS tölovçi bölsa belgilang.",
          affects: "Kontragent kartoçkasida saqlanadi; hisob-faktura va QQS hisobida işlatiladi.",
        },
        {
          n: 31,
          name: "Telefon raqami · Email",
          required: true,
          enter: "Telefon +998 formatida (99 123-45-67) — majburiy. Email — ixtiyoriy.",
        },
        {
          n: 32,
          name: "Viloyat · Tuman · Manzil",
          required: true,
          enter: "Kontragentning manzili. STIR böyiça ma'lumot topilsa, özi töladi.",
        },
        {
          n: 33,
          name: "Yakunlaş",
          enter: "Barça kontragentlarni bir yöla yaratadi va operatsiyalarga qöyadi.",
          onChange: "«Kontragentlar muvaffaqiyatli yaratildi» çiqadi; şartnomani keyin tanlaş yoki «+» bilan yaratiş kerak.",
          affects: "Kontragentlar Sozlamalar → Kontragentlar röyxatiga qöşiladi.",
        },
      ],
    },
    {
      title: "Saqlaş",
      fields: [
        {
          n: 34,
          name: "Saqlaşni tasdiqlaysizmi?",
          enter:
            "Neçta operatsiya saqlanişi, neçtasi töldirilmagani uçun ekranda qolişi va neçta mavjud operatsiya qayta saqlanmasligi yoziladi. «Tasdiqlaş» — saqlaş, «Bekor qiliş» — ortga.",
          onChange:
            "Hammasi saqlansa — «Bank operatsiyalari saqlandi» va Bank operatsiyalari röyxati oçiladi. Bir qismi saqlansa — saqlanganlari «Mavjud» bölib qoladi, qolganini töldirib yana saqlaysiz.",
          affects:
            "Har bir operatsiya alohida bank hujjati bölib, raqam bilan va «Qoralama» holatida saqlanadi. Hamma operatsiyalar bitta tranzaksiyada saqlanadi: bittasida xato bölsa, birortasi ham saqlanmaydi.",
        },
      ],
    },
  ],
  postings: {
    intro:
      "Import paytida provodka yozilmaydi — hujjatlar qoralama bölib saqlanadi. Har bir hujjatni Bank operatsiyalari röyxatida tasdiqlaganingizda quyidagi provodkalar yoziladi (misol — namunaviy köçirma).",
    entries: [
      {
        when: "Xaridordan pul tuşdi",
        debit: "5110",
        credit: "4010",
        amount: "15 000 000",
        note: "Kontragent va şartnoma böyiça. Qarzdan ortiği avans bölib qoladi.",
      },
      {
        when: "Yetkazib beruvçiga tölov",
        debit: "6010",
        credit: "5110",
        amount: "12 500 000",
        note: "Qarzdan ortiği yetkazib beruvçiga berilgan avans böladi.",
      },
      {
        when: "Bank komissiyasi",
        debit: "9430",
        credit: "5110",
        amount: "25 000",
      },
      {
        when: "Soliq tölovi (masalan JŞDS)",
        debit: "6420",
        credit: "5110",
        amount: "4 200 000",
        note: "Hisob tölov maqsadidagi soliq turidan tanlanadi: QQS — 6410, foyda soliği — 6430, INPS — 6530 …",
      },
      {
        when: "Inkassatsiya yoki terminal tuşumi",
        debit: "5110",
        credit: "5710",
        amount: "Tuşum summasi",
      },
    ],
    cancel:
      "tasdiqlangan bank hujjati bekor qilinsa, uning provodkalari storno qilinadi. Bekor qilingan hujjat «Mavjud» hisoblanmaydi — şu operatsiyani köçirmadan qayta import qiliş mumkin.",
  },
  errors: [
    {
      message: "Köçirmadagi STIR joriy taşkilot STIRiga mos emas.",
      cause: "Köçirma boşqa taşkilotniki yoki yuqorida boşqa taşkilot tanlangan.",
      fix: "Yuqoridagi taşkilot tanlovidan köçirma egasini tanlang yoki töğri faylni yuklang.",
    },
    {
      message: "Eski XLS formatidagi fayl öqilmaydi. Faylni Excel'da oçib, «Saqlaş» → XLSX qilib saqlang va qayta yuklang.",
      cause: "Bank faylni eski Excel (XLS) formatida bergan.",
      fix: "Faylni Excel'da oçing → «Saqlaş boşqaça» → XLSX → qayta yuklang.",
    },
    {
      message: "Faylni öqib bölmadi: u buzilgan yoki Excel (XLSX, XLSM) fayli emas.",
      cause: "Fayl töliq yuklab olinmagan, buzilgan yoki kengaytmasi özgartirilgan.",
      fix: "Köçirmani bank-klientdan qayta yuklab oling va şu faylni yuklang.",
    },
    {
      message: "Bu turdagi fayl qabul qilinmaydi.",
      cause: "Fayl Excel ham, 1C almaşinuv fayli ham emas (masalan, PDF yoki rasm).",
      fix: "Bank-klientdan köçirmani Excel (XLSX) yoki «1C ga eksport» (.txt) körinişida oling.",
    },
    {
      message: "Excel fayl hajmi 5 MB dan oşmasligi kerak",
      cause: "Fayl juda katta (odatda juda uzoq davr uçun köçirma).",
      fix: "Bankdan köçirmani qisqaroq davrlarga (masalan, oyma-oy) bölib oling.",
    },
    {
      message: "Fayl … köçirmasi şakliga mos kelmadi. Bank töğri tanlanganini tekşiring.",
      cause: "Tanlangan bank faylni bergan bank emas yoki bank köçirma şaklini özgartirgan.",
      fix: "Yuqoridagi bank turini tekşirib, faylni qayta yuklang. Bank töğri bölsa, faylni qöllab-quvvatlaş xizmatiga yuboring — şakl qöşiladi.",
    },
    {
      message: "Fayl 1C almaşinuv fayli emas (1CClientBankExchange).",
      cause: ".txt fayl bank-klientning 1C formatida emas.",
      fix: "Bank-klientda «1C ga eksport» (kl_to_1c.txt) faylini qayta oling.",
    },
    {
      message: "Saqlaş uçun töliq operatsiya topilmadi",
      cause: "Birorta operatsiyada barça majburiy ma'lumot yöq.",
      fix: "Xulosadagi tugmalar orqali bank hisobi va kontragentlarni belgilang, qizil qatorlarda tasnif, şartnoma va hisobvaraqni tanlang.",
    },
    {
      message: "… sanadagi … bank hujjat raqamli operatsiya allaqaçon mavjud.",
      cause: "Şu operatsiya siz ekranda işlayotgan paytda boşqa yöl bilan kiritilgan.",
      fix: "«Tozalaş» ni bosib, köçirmani qayta yuklang — u operatsiya «Mavjud» bölib çiqadi.",
    },
    {
      message: "Telefon raqamini +998 formatida kiriting · Kontragent ma'lumotlarini töliq töldiring",
      cause: "Topilmagan kontragentlar oynasida telefon notöğri yoki majburiy maydon böş.",
      fix: "Telefonni 99 123-45-67 körinişida yozing; viloyat, tuman va manzilni töldiring.",
    },
    {
      message: "Bank ma'lumotlarini töliq tanlang",
      cause: "Yetişmayotgan bank ma'lumotlari oynasida valyuta yoki operatsiya turi tanlanmagan.",
      fix: "Har bir qatorda valyutani tanlang va «Yakunlaş» ni qayta bosing.",
    },
  ],
  tips: [
    "Köçirmani muntazam (masalan, har hafta) yuklang: avval kiritilgan operatsiyalar özi «Mavjud» bölib ajraladi, faqat yangilari saqlanadi — davrlar ustma-ust tuşsa ham heç narsa ikki marta kiritilmaydi.",
    "Iş yarim qolsa ham taşvişlanmang: yuklangan köçirma va qilgan özgarişlaringiz brauzerda saqlanib turadi, sahifaga qaytsangiz davom etasiz. Faqat «Tozalaş» yoki töliq saqlaş ularni öçiradi.",
    "Kartoçkada «Hisobdagi qoldiq … mos emas» çiqsa, avval oldingi davr köçirmasini import qiling — aks holda 5110 qoldiği bank bilan mos kelmaydi.",
    "«Filtr → Tasniflaş → Tekşiriş talab etiladi» bilan faqat qölda köriş kerak bölgan qatorlarni qoldiring.",
  ],
  topics: [
    { title: "Bank operatsiyalari", articleId: "bank/operations" },
    { title: "Valyutadagi tölovlar va kurs farqi", articleId: "bank/currency" },
    { title: "Inkassatsiya", articleId: "cash/collection" },
    { title: "Şartnomalar", articleId: "purchases/contracts" },
    { title: "Provodkalar jurnali", articleId: "accounting/journal" },
  ],
};
