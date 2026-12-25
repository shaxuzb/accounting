import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 655);
const posted = px(1568, 455);

/**
 * «Sotib olish»: the purchase editor and the posted purchase. Every statement here follows the
 * code (PurchaseEditorPage, PurchaseImportHeader, PurchaseLifecycleService,
 * PurchaseDocContextBuilder); the example amounts are the demo organization's purchase.
 */
export const purchaseArticle: ManualArticle = {
  id: "purchases/purchase",
  sectionId: "purchases",
  title: "Sotib oliş (tovar va xizmat kirimi)",
  summary:
    "Yetkazib beruvçidan olingan tovarlarni omborga kirim qiliş va xizmatlarni xarajatga oliş: hujjatni töldiriş, tasdiqlaş va undan keyingi amallar.",
  routes: ["/main/purchases/purchase"],
  screenshots: [
    {
      src: "/manual/purchases/purchase-editor.jpg",
      alt: "Sotib oliş hujjatini töldiriş oynasi",
      caption: "Yangi xarid hujjati: Xaridlar → Xaridlar → «Sotib oliş importi» tugmasi. Raqam ustiga boring — izoh şu yerning özida çiqadi; bossangiz, izoh oçiq qoladi.",
      width: 1568,
      height: 655,
      markers: [
        editor(1, 437, 117, [253, 133, 452, 163]),
        editor(2, 655, 117, [471, 133, 670, 163]),
        editor(3, 873, 117, [690, 133, 888, 163]),
        editor(4, 1092, 117, [908, 133, 1107, 163]),
        editor(5, 1316, 117, [1127, 133, 1326, 163]),
        editor(6, 1548, 108, [1346, 109, 1554, 152]),
        editor(7, 340, 229, [255, 238, 424, 262]),
        editor(8, 566, 229, [435, 238, 572, 262]),
        editor(9, 698, 229, [582, 238, 704, 262]),
        editor(10, 360, 287, [286, 276, 513, 416]),
        editor(11, 625, 287, [515, 276, 660, 416]),
        editor(12, 755, 287, [661, 276, 766, 416]),
        editor(13, 944, 287, [866, 276, 947, 416]),
        editor(14, 1045, 287, [948, 276, 1062, 416]),
        editor(15, 1350, 287, [1178, 276, 1364, 416]),
        editor(16, 1500, 268, [1478, 276, 1556, 416]),
        editor(17, 1112, 500, [257, 443, 1540, 500], { callout: "Yakuniy summalar avtomatik hisoblanadi", calloutSide: "bottom" }),
        editor(18, 1544, 238, [1476, 238, 1544, 262]),
      ],
    },
    {
      src: "/manual/purchases/purchase-save-dialog.jpg",
      alt: "Hujjatni saqlaş oynasi",
      caption: "«Saqlaş» bosilganda yangi hujjat uçun oçiladigan oyna.",
      width: 1568,
      height: 655,
      markers: [
        editor(19, 765, 387, [599, 387, 765, 412], { callout: "Faqat saqlanadi — ombor va provodkaga tuşmaydi", calloutSide: "bottom" }),
        editor(20, 913, 387, [772, 387, 913, 412], { callout: "Darhol ötkaziladi: ombor, provodka, qarz", calloutSide: "right" }),
      ],
    },
    {
      src: "/manual/purchases/purchase-posted.jpg",
      alt: "Ötkazilgan xarid hujjati",
      caption: "Ötkazilgan (tasdiqlangan) xarid: hujjat endi faqat öqiladi, asosida yangi hujjatlar yaratiladi.",
      width: 1568,
      height: 455,
      markers: [
        posted(21, 751, 186, [707, 195, 795, 220]),
        posted(22, 874, 186, [822, 195, 927, 220]),
        posted(23, 1006, 186, [934, 195, 1078, 220]),
        posted(24, 1160, 186, [1085, 195, 1234, 220]),
        posted(25, 1325, 186, [1242, 195, 1407, 220]),
        posted(26, 1479, 186, [1415, 195, 1543, 220]),
      ],
    },
  ],
  purpose:
    "Yetkazib beruvçi yoki ijroçidan olingan tovar va xizmatlarni hisobga oliş: tovar omborga partiya bölib kiradi, yetkazib beruvçi oldidagi qarz va kiruvçi QQS yoziladi.",
  why:
    "Xaridsiz tovar omborda bölmaydi va uni sotib bölmaydi. Tannarx, ombor qoldiği, yetkazib beruvçi bilan hisob-kitob va QQS hisobi aynan şu hujjatdan boşlanadi.",
  prerequisites: [
    { title: "Kontragent (yetkazib beruvçi) yaratilgan", route: "/main/settings/counterparty" },
    { title: "Şu sanada amal qiladigan şartnoma bor", articleId: "purchases/contracts" },
    { title: "Ombor yaratilgan", route: "/main/settings/warehouse" },
    { title: "Tovarlar MXIK, birlik va QQS stavkasi bilan kiritilgan", articleId: "warehouse/products" },
    { title: "Hujjat hisoblari sozlangan (6010, 2910, 4410)", articleId: "start/document-accounts" },
    { title: "Hisob siyosatida QQS tölovçi belgisi töğri", articleId: "start/accounting-policy" },
  ],
  related: {
    center: "Sotib oliş",
    items: [
      { title: "Yetkazib beruvçilar", route: "/main/settings/counterparty" },
      { title: "Şartnomalar", articleId: "purchases/contracts" },
      { title: "Ombor", articleId: "warehouse/stock" },
      { title: "Hisobvaraqlar", articleId: "start/chart-of-accounts" },
      { title: "MXIK kodlari", articleId: "warehouse/products" },
    ],
  },
  steps: [
    {
      title: "Sana va yetkazib beruvçini tanlang",
      text: "Hujjat sanasini qöying va röyxatdan yetkazib beruvçini tanlang — uning şartnomasi özi tanlanadi.",
    },
    {
      title: "Ombor va hisobvaraqni belgilang",
      text: "Tovar qabul qilinadigan omborni tanlang. Yetkazib beruvçi hisobvaraği (6010) sozlamadan özi qöyiladi.",
    },
    {
      title: "Tovarlarni kiriting",
      text: "«Tovar qöşiş» bilan qator qöşing yoki Excel'dan yuklang: tovar, miqdor, narx va QQS stavkasi.",
    },
    {
      title: "Tekşirib saqlang",
      text: "Pastdagi jami summalarni tekşiring, «Saqlaş» → «Qoralama sifatida saqlaş» yoki «Saqlaş va tasdiqlaş».",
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
          enter: "Yetkazib beruvçining hujjati (yuk xati, hisob-faktura) sanasi. Standart — bugun.",
          onChange:
            "Şartnoma tozalanadi va şu sanada amal qiladigan birinçi şartnoma qayta tanlanadi. Sana oxirgi xarid sanasidan oldin böla olmaydi.",
          affects:
            "Provodkalar va partiya şu sana bilan yoziladi; QQS tölovçi ekanligi va valyuta kursi şu sana böyiça olinadi. Yopilgan oyga tasdiqlab bölmaydi.",
        },
        {
          n: 2,
          name: "Yetkazib beruvçi",
          required: true,
          enter: "Tovarni sotgan kontragent. Xizmat kirimida maydon «Ijroçi» deb ataladi. «+» bilan yangi kontragent qöşiş mumkin.",
          onChange: "Şartnoma tozalanadi va yangi kontragentning birinçi şartnomasi tanlanadi.",
          affects:
            "Barça provodkalarda kontragent analitikasi; yetkazib beruvçi oldidagi qarz (6010) va unga berilgan avans (4310) şu kontragent böyiça hisoblanadi.",
        },
        {
          n: 3,
          name: "Şartnoma",
          required: true,
          enter:
            "Şu kontragent bilan hujjat sanasida amal qiladigan şartnoma. Birinçisi avtomatik tanlanadi; «+» bilan yangi şartnoma qöşiş mumkin.",
          onChange: "«Narx QQS bilan» belgisi şartnomadagi qiymatga ötadi (özgartirsa böladi).",
          affects:
            "Provodkalarda şartnoma analitikasi. Hisob-kitob şartnoma böyiça yuritilsa, avans faqat şu şartnoma böyiça berilganidan hisobga olinadi; akt-sverka şartnoma kesimida çiqadi.",
        },
        {
          n: 4,
          name: "Ombor",
          required: true,
          enter: "Tovar qabul qilinadigan ombor.",
          onChange: "Faqat qoralamada özgartiriladi.",
          affects:
            "Tovar va partiya şu omborga kiradi (Dt 2910 ombor analitikasi). Omborda faol inventarizatsiya bölsa, hujjatni tasdiqlab ham, bekor qilib ham bölmaydi.",
        },
        {
          n: 5,
          name: "Yetkazib beruvçi hisobvaraği",
          required: true,
          enter:
            "Yetkazib beruvçi bilan hisob-kitob hisobi, odatda 6010. «Hujjat hisoblari sozlamasi»dagi standart hisob özi tanlanadi.",
          onChange:
            "Tovar kirimi va Xizmat kirimi örtasida ötilganda tozalanib, yangi turning standart hisobi qöyiladi. Sozlamada «özgartirib bölmaydi» bölsa, maydon qulflangan.",
          affects: "Barça provodkalarning kredit hisobi (Kt 6010) va avansni hisobga oliş (Dt 6010 Kt 4310).",
        },
        {
          n: 6,
          name: "Narx QQS bilan",
          enter:
            "Öçiq — narx QQSsiz, QQS ustiga qöşiladi. Yoqiq — narx içida QQS bor, u summadan ajratiladi. Standart qiymat şartnomadan olinadi.",
          onChange: "Barça qatorlarning QQSsiz summasi, QQS va Jami hamda pastdagi jami summalar darhol qayta hisoblanadi.",
          affects: "Tovarning tannarxi (QQSsiz summa) va kiruvçi QQS summasi (4410).",
        },
      ],
    },
    {
      title: "Jadval ustidagi tugmalar",
      fields: [
        {
          n: 7,
          name: "Tovar kirimi / Xizmat kirimi",
          enter:
            "Tovar kirimi — omborga kiradigan tovarlar. Xizmat kirimi — omborga kirmaydigan xizmatlar (transport, ijara, litsenziya ...).",
          onChange:
            "Birorta qatorga tovar tanlangandan keyin almaştirib bölmaydi. Xizmat kirimida MXIK va Markirovka ustunlari yöq, yetkazib beruvçi «Ijroçi» böladi, hisobvaraqlar qayta tanlanadi.",
          affects:
            "Tovar — Dt 2910 (ombor, partiya). Xizmat — xarajat hisobiga (masalan 9430) yoki kelgusi davr xarajatlariga (31xx); omborga kirmaydi.",
        },
        {
          n: 8,
          name: "Excel'dan import",
          enter:
            "Yetkazib beruvçining .xlsx/.xls faylini yuklang: varaqni tanlang, söng har bir ustun ostida qaysi maydon ekanini belgilang (Mahsulot nomi, MXIK kodi, Markirovka, Narxi).",
          onChange:
            "Yuklangan qatorlar jadvaldagi qatorlar örnini egallaydi. Tovar faqat MXIK kodi böyiça topiladi; topilmagan MXIK qizil böladi.",
          affects: "Faqat jadvalni töldiradi; hujjat saqlanmagunça heç narsa yozilmaydi.",
        },
        {
          n: 9,
          name: "Tovar qöşiş",
          enter: "Jadvalga böş qator qöşadi. Yetkazib beruvçi tanlanmagunça faol emas.",
          affects: "—",
        },
        {
          name: "Topilmagan MXIK kodlarini belgilaş / öçiriş",
          enter:
            "Excel'dan kelgan, katalogda yöq MXIK kodlari uçun. «Belgilaş» — ular uçun tovarlarni birdaniga yaratadi (tovar turi va birlik söraladi). «Öçiriş» — şu qatorlarni olib taşlaydi.",
          affects: "Yaratilgan tovarlar Ombor → Tovarlar röyxatiga qöşiladi.",
        },
      ],
    },
    {
      title: "Tovarlar jadvali",
      fields: [
        {
          n: 10,
          name: "Tovar",
          required: true,
          enter: "Katalogdagi tovar (yoki xizmat). Qidirib tanlang.",
          onChange:
            "Tovarning MXIK, birlik, xarid narxi, QQS stavkasi va standart hisobvaraqlari qatorga özi qöyiladi.",
          affects: "Omborda şu tovarning yangi partiyasi oçiladi.",
        },
        {
          n: 11,
          name: "MXIK",
          enter: "Tovar tanlangaç özi töladi. Tovar tanlanmagan bölsa, MXIK kodini yozsangiz — tovar şu kod böyiça topiladi.",
          onChange: "Tovar tanlangandan keyin qulflanadi.",
          affects: "Hisob-faktura va soliq hisobotlari.",
        },
        {
          n: 12,
          name: "Markirovka",
          enter:
            "Markirovkali tovarlar uçun kodlar. Bosing — kodlarni bittalab yozing yoki Excel'dan bir neçtasini birdan joylang.",
          onChange: "Miqdor kodlar soniga teng böladi va qölda özgartirilmaydi. Bir xil kod ikki marta kiritilmaydi.",
          affects:
            "Har bir kod alohida birlik sifatida omborga kiradi; sotuv, qaytariş va köçiriş şu kodlar bilan böladi.",
        },
        {
          n: 13,
          name: "Miqdori",
          required: true,
          enter: "Olingan miqdor, tovar birligida. Markirovkali tovarda — butun son.",
          onChange: "Qatorning summalari qayta hisoblanadi.",
          affects: "Ombor qoldiği va partiya miqdori; 2910 dagi miqdor.",
        },
        {
          n: 14,
          name: "Narxi",
          required: true,
          enter: "Bir birlik narxi, «Narx QQS bilan» belgisiga qarab QQSsiz yoki QQS bilan.",
          onChange: "QQSsiz summa = miqdor × narx (QQS bilan bölsa, QQS ajratiladi); QQS va Jami qayta hisoblanadi.",
          affects: "Partiyaning tannarxi — keyin sotilganda şu narx 9120 ga (sotilgan tovar tannarxi) ötadi.",
        },
        {
          n: 15,
          name: "QQS (foiz va summa)",
          enter: "QQS stavkasi (12%, 0%, QQSsiz). Tovarning standart stavkasi özi qöyiladi.",
          onChange:
            "QQS = QQSsiz summa × stavka (narx QQS bilan bölsa — summa × stavka / (100 + stavka)); 2 xonagaça yaxlitlanadi.",
          affects:
            "QQS tölovçi taşkilotda — kiruvçi QQS (Dt 4410). QQS tölovçi bölmasa — QQS tovar tannarxiga qöşiladi va ustun «QQS (tannarxga qöşiladi)» deb ataladi.",
        },
        {
          n: 16,
          name: "Hisobvaraqlar",
          enter:
            "Qator uçun «Debet / QQS» hisoblari (masalan 2910 / 4410.3). Qalam belgisi bilan özgartiring; «Barça satrlarga qöllaş» mumkin.",
          onChange:
            "Tovar uçun faqat ombor hisobi (2910, 1010 ...) ruxsat etiladi, xizmat uçun — ombor bölmagan hisob. Kelgusi davr xarajati hisobida (31xx) qaysi xarajat ekanini tanlaş söraladi.",
          affects: "Provodkaning debet hisobi va QQS hisobi.",
        },
      ],
    },
    {
      title: "Jami va saqlaş",
      fields: [
        {
          n: 17,
          name: "QQSsiz summa · QQS summasi · Jami",
          enter: "Avtomatik: töliq töldirilgan qatorlar yiğindisi.",
          onChange: "Har qanday qator yoki «Narx QQS bilan» özgarsa, qayta hisoblanadi.",
          affects: "Jami — yetkazib beruvçiga qarz (6010) va hujjat summasi.",
        },
        {
          name: "Izoh",
          enter: "Ixtiyoriy matn (1000 belgigaça), jami summalar ostida.",
          affects: "Hujjat kartoçkasida «Tavsif» bölib körinadi.",
        },
        {
          n: 18,
          name: "Saqlaş",
          enter:
            "Yangi hujjatda oyna oçiladi: «Qoralama sifatida saqlaş» — faqat saqlanadi; «Saqlaş va tasdiqlaş» — darhol ötkaziladi (ombor va provodka).",
          onChange:
            "Tasdiqlaşda xato bölsa, heç narsa saqlanmaydi va siz formada xato bilan qolasiz. Töldirilmay qolgan qator saqlaşga tösqinlik qiladi.",
          affects: "Tasdiqlangan hujjat ombor, provodka va yetkazib beruvçi qarziga yoziladi.",
        },
        {
          n: 19,
          name: "Qoralama sifatida saqlaş",
          enter: "Hujjat faqat saqlanadi va röyxatda «Qoralama» holatida turadi; keyin oçib tahrirlaş va tasdiqlaş mumkin.",
          onChange: "Hujjatga raqam beriladi; töldirilgan ma'lumotlar brauzer xotirasidan tozalanadi.",
          affects: "Ombor, provodka va yetkazib beruvçi qarziga ta'sir qilmaydi.",
        },
        {
          n: 20,
          name: "Saqlaş va tasdiqlaş",
          enter: "Hujjat saqlanadi va şu zahoti ötkaziladi (faqat tasdiqlaş huquqi bölsa körinadi).",
          onChange: "Tasdiqlaşda xato çiqsa (masalan, hisob davri yopilgan), hujjat umuman saqlanmaydi va siz formada xato bilan qolasiz.",
          affects: "Tovar omborga kiradi, provodkalar yoziladi, yetkazib beruvçi qarzi oşadi.",
        },
        {
          name: "Bekor qiliş (jadval ustida)",
          enter: "Faqat ortga qaytadi — heç narsa saqlanmaydi va hujjat bekor qilinmaydi.",
          affects: "—",
        },
      ],
    },
    {
      title: "Ötkazilgan xarid sahifasi",
      fields: [
        {
          n: 21,
          name: "Holat",
          enter: "Qoralama — tahrirlanadi va tasdiqlanadi. Ötkazilgan — faqat öqiladi. Bekor qilingan — yakuniy holat.",
          affects: "Faqat ötkazilgan hujjat omborda, provodkalarda va hisobotlarda körinadi.",
        },
        {
          n: 22,
          name: "Şartnoma",
          enter: "«Xarid» turidagi Word şablon asosida şartnoma hujjatini tuzadi.",
          affects: "Hisobga ta'sir qilmaydi.",
        },
        {
          n: 23,
          name: "Qaytariş yaratiş",
          enter: "Şu xarid asosida yetkazib beruvçiga qaytariş hujjatini oçadi — qatorlar, narx va hisoblar xariddan olinadi.",
          affects: "Qaytariş ötkazilsa, Dt 6010 Kt 2910 va QQS qaytariladi.",
        },
        {
          n: 24,
          name: "Qöşimça xarajat",
          enter: "Transport, yuklaş kabi xarajatlarni şu xarid tovarlariga taqsimlaydi.",
          affects: "Omborda qolgan tovar partiyasining tannarxi oşadi (Dt 2910), sotilgan qismi 9120 ga yoziladi.",
        },
        {
          n: 25,
          name: "Bojxona deklaratsiyasi",
          enter: "Import tovarlari uçun boj, yiğim, aksiz va import QQS.",
          affects: "Boj, yiğim va aksiz tannarxga (Dt 2910), import QQS Dt 4410.5; hammasi Kt 6490.",
        },
        {
          n: 26,
          name: "Xaridni bekor qiliş",
          enter: "Ötkazilgan xaridni storno qiladi (tasdiqlaş söraladi).",
          onChange:
            "Provodkalar teskari yoziladi, tovar ombordan çiqariladi, yetkazib beruvçi qarzi kamayadi. Tovar sotilgan yoki qaytarilgan bölsa, avval öşa hujjatlarni bekor qiliş kerak.",
          affects: "Ombor qoldiği, 2910, 4410, 6010 va hisobotlar.",
        },
      ],
    },
  ],
  postings: {
    intro: "Hujjat tasdiqlanganda yoziladigan provodkalar. Misol: 3 xil tovar, QQSsiz 52 000 000, QQS 12% — 6 240 000.",
    entries: [
      {
        when: "Tovar omborga kirdi",
        debit: "2910",
        credit: "6010",
        amount: "QQSsiz summa — 52 000 000",
        note: "Tovar, ombor va partiya böyiça; miqdor bilan. QQS tölovçi bölmasa — QQS bilan birga (58 240 000).",
      },
      {
        when: "Kiruvçi QQS",
        debit: "4410.3",
        credit: "6010",
        amount: "QQS — 6 240 000",
        note: "Faqat QQS tölovçi taşkilotda.",
      },
      {
        when: "Xizmat (Xizmat kirimi)",
        debit: "9430 / 31xx",
        credit: "6010",
        amount: "Xizmat summasi",
        note: "Kelgusi davr xarajati (31xx) oy yopilganda jadval böyiça hisobdan çiqariladi.",
      },
      {
        when: "Yetkazib beruvçiga avval avans berilgan bölsa",
        debit: "6010",
        credit: "4310",
        amount: "Avans qoldiği va qarzning kiçigi",
        note: "Hisob-kitob şartnoma böyiça yuritilsa — faqat şu şartnoma avansi.",
      },
    ],
    cancel:
      "barça provodkalar storno qilinadi (teskari yoziladi), tovar ombordan çiqariladi, yetkazib beruvçi qarzi kamayadi. Asosida ötkazilgan qaytariş, qöşimça xarajat yoki bojxona deklaratsiyasi bölsa, avval ular bekor qilinadi.",
  },
  errors: [
    {
      message: "Majburiy maydonlarni töldiring",
      cause: "Sana, yetkazib beruvçi, şartnoma yoki ombor böş.",
      fix: "Qizil bilan belgilangan sarlavha maydonlarini töldiring.",
    },
    {
      message: "Yetkazib beruvçi hisobvarağini tanlang",
      cause: "Hisob tanlanmagan yoki hujjat hisoblari sozlamasida yöq.",
      fix: "Röyxatdan 6010 ni tanlang yoki Sozlamalar → Hujjat hisoblari sozlamasida qöşing.",
    },
    {
      message: "Qator(lar) töliq emas: … Miqdor, narx, birlik va hisobvaraqlarni töldiring yoki qatorni öçiring",
      cause: "Tovar tanlangan qatorda miqdor, narx, birlik yoki hisobvaraq yetişmaydi.",
      fix: "Körsatilgan qatorlarni töldiring yoki öçiring — çala qator saqlanmaydi.",
    },
    {
      message: "Hujjat sanasi oxirgi hujjat sanasidan oldin bölişi mumkin emas",
      cause: "Sana oxirgi xarid hujjatidan oldinroq qöyilgan.",
      fix: "Sanani oxirgi xarid sanasidan keyinroq qiling.",
    },
    {
      message: "«…»: tovar uçun ombor hisobini tanlang (2910, 1010 ...)",
      cause: "Tovar qatorida debet hisobi ombor hisobi emas.",
      fix: "Hisobvaraqlar ustunida 2910 yoki boşqa ombor hisobini tanlang; xarajat bölsa — Xizmat kirimi orqali kiriting.",
    },
    {
      message: "Marking raqami allaqaçon röyxatda bor",
      cause: "Şu markirovka kodi boşqa hujjatda yoki tovarda bor.",
      fix: "Kodni tekşiring — bitta kod tizimda faqat bir marta böladi.",
    },
    {
      message: "… hisob davri yopilgan",
      cause: "Hujjat sanasi yopilgan oyga töğri keladi.",
      fix: "Sanani oçiq oyga özgartiring yoki Buxgalteriya → Hisob davrlarida oyni qayta oçing.",
    },
    {
      message: "… omborda faol inventarizatsiya mavjud",
      cause: "Tanlangan omborda inventarizatsiya ötkazilmoqda.",
      fix: "Inventarizatsiyani yakunlang, söng hujjatni tasdiqlang.",
    },
  ],
  tips: [
    "Yetkazib beruvçining faylini «Excel'dan import» orqali yuklang — tovarlar MXIK böyiça özi topiladi. Katalogda yöq MXIK kodlari uçun tovarlarni «Topilmagan MXIK kodlarini belgilaş» bilan birdaniga yarating.",
    "Hujjatni avval qoralama sifatida saqlang va tekşiring: qoralama omborga ham, provodkaga ham ta'sir qilmaydi.",
  ],
  topics: [
    { title: "Yetkazib beruvçiga qaytariş", articleId: "purchases/supplier-return" },
    { title: "Qöşimça xarajatlar", articleId: "purchases/extra-costs" },
    { title: "Bojxona deklaratsiyasi", articleId: "purchases/customs" },
    { title: "Şartnomalar", articleId: "purchases/contracts" },
    { title: "Hujjat hisoblari sozlamasi", articleId: "start/document-accounts" },
    { title: "Provodkalar jurnali", articleId: "accounting/journal" },
  ],
};
