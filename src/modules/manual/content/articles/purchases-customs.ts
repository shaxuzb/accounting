import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 700);
const posted = px(1568, 508);

/**
 * «Bojxona deklaratsiyasi» (1C «Таможенная декларация (импорт)»): duty, fee and excise on an
 * import purchase go into the goods' cost and the import VAT is taken to 4410.5, all owed to
 * the budget through 6490. It follows CustomsEditorPage, CustomsDeclarationService,
 * PurchaseBatchCostAllocator and CustomsDeclarationDocContextBuilder; the example is the demo
 * organization's import purchase №2 from China.
 */
export const customsArticle: ManualArticle = {
  id: "purchases/customs",
  sectionId: "purchases",
  title: "Bojxona deklaratsiyasi",
  summary:
    "Import qilingan tovar uçun boj, aksiz, bojxona yiğimi va import QQSni rasmiylaştiriş: tölovlar tovar tannarxiga qöşiladi, import QQS hisobga olinadi, byudjet oldidagi qarz yoziladi.",
  routes: ["/main/purchases/customs-declarations"],
  screenshots: [
    {
      src: "/manual/purchases/customs-editor.jpg",
      alt: "Bojxona deklaratsiyasini töldiriş",
      caption:
        "Xaridlar → Bojxona deklaratsiyalari → «Yangi bojxona deklaratsiyasi» yoki ötkazilgan import xaridi içidagi «Bojxona deklaratsiyasi» tugmasi. Raqam ustiga boring — izoh şu yerda çiqadi.",
      width: 1568,
      height: 700,
      markers: [
        editor(1, 540, 112, [376, 129, 548, 155]),
        editor(2, 737, 112, [562, 129, 745, 155]),
        editor(3, 1532, 112, [758, 129, 1540, 155]),
        editor(4, 1190, 180, [257, 195, 1199, 222]),
        editor(5, 1362, 182, [1213, 197, 1369, 223]),
        editor(6, 1505, 212, [1380, 200, 1490, 224]),
        editor(7, 667, 246, [257, 263, 675, 292]),
        editor(8, 1100, 246, [689, 263, 1108, 292]),
        editor(9, 1533, 246, [1122, 263, 1541, 292]),
        editor(10, 328, 423, [257, 385, 400, 411]),
        editor(11, 455, 423, [407, 385, 503, 411]),
        editor(12, 700, 533, [550, 562, 712, 645]),
        editor(13, 795, 533, [717, 562, 817, 645]),
        editor(14, 955, 533, [822, 562, 974, 645]),
        editor(15, 1100, 533, [980, 562, 1120, 645]),
        editor(16, 1142, 533, [1124, 562, 1258, 645]),
        editor(17, 1380, 533, [1263, 562, 1393, 645]),
        editor(18, 1525, 533, [1398, 562, 1548, 645]),
        editor(19, 735, 668, [750, 656, 1548, 682], { callout: "Deklaratsiya böyiça jami", calloutSide: "left" }),
      ],
    },
    {
      src: "/manual/purchases/customs-posted.jpg",
      alt: "Ötkazilgan bojxona deklaratsiyasi",
      caption: "Ötkazilgandan keyin: tölovlar va har partiya tannarxiga qança qöşilgani.",
      width: 1568,
      height: 508,
      markers: [
        posted(20, 311, 119, [257, 74, 366, 100]),
        posted(21, 417, 119, [372, 74, 463, 100]),
        posted(22, 945, 385, [873, 418, 1205, 500]),
        posted(23, 1357, 347, [1296, 418, 1418, 500]),
      ],
    },
  ],
  purpose:
    "Çet eldan olingan tovar bojxonadan ötganda tölangan boj, aksiz, bojxona yiğimi va import QQSni hisobga oliş. Deklaratsiya import xaridiga boğlanadi.",
  why:
    "Boj, aksiz va yiğim import tovarining tannarxiga kiradi — ularsiz tovar arzon körinadi va sotuvda foyda notöğri çiqadi. Import QQS esa hisobga olinadigan QQS bölib, QQS deklaratsiyasida çegirişga kiradi.",
  prerequisites: [
    { title: "Import xaridi ötkazilgan (tovar omborga kirgan)", articleId: "purchases/purchase" },
    { title: "Bojxona posti kontragent sifatida yaratilgan (ixtiyoriy)", route: "/main/settings/counterparty" },
    { title: "Hisob rejasida 6490 va 4410.5 (bölmasa, özi qöşiladi)", articleId: "start/chart-of-accounts" },
    { title: "Hujjat sanasi oçiq oyda", articleId: "accounting/period-close" },
  ],
  related: {
    center: "Bojxona deklaratsiyasi",
    items: [
      { title: "Import xaridi", articleId: "purchases/purchase" },
      { title: "Qöşimça xarajatlar", articleId: "purchases/extra-costs" },
      { title: "Ombor partiyalari", articleId: "warehouse/stock" },
      { title: "Bank: byudjetga tölov", articleId: "bank/operations" },
    ],
  },
  steps: [
    {
      title: "Xaridni tanlang",
      text: "BYuD raqamini yozing va «Xarid (import)» dan tovar kelgan xaridni tanlang — tovarlar va bojxona qiymati özi töladi.",
    },
    {
      title: "Bojxona posti va yiğim",
      text: "Bojxona organini tanlang va deklaratsiya böyiça bojxona yiğimini kiriting — u tovarlarga özi taqsimlanadi.",
    },
    {
      title: "Boj, aksiz va QQS",
      text: "Har tovarga boj foizini (yoki summasini), aksizni va import QQS stavkasini kiriting — QQS özi hisoblanadi.",
    },
    {
      title: "Tekşirib ötkazing",
      text: "Pastdagi jami summalarni BYuD bilan soliştiring va «Ötkaziş» ni bosing.",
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
          enter: "BYuD rasmiylaştirilgan sana va vaqt. Standart — hozirgi vaqt.",
          onChange: "Standart hisoblar va QQS tölovçi belgisi şu sana böyiça olinadi.",
          affects: "Xarid sanasidan oldin böla olmaydi; yopilgan oyga ötkazib bölmaydi.",
        },
        {
          n: 2,
          name: "Deklaratsiya raqami (BYuD)",
          enter: "Bojxona yuk deklaratsiyasi raqami, masalan 26001/09.10.2026/0001234. Ixtiyoriy.",
          affects:
            "Import QQS provodkasida hisob-faktura sifatida şu raqam yoziladi (böş bölsa — hujjat raqami). Röyxatda u böyiça qidiriladi.",
        },
        {
          n: 3,
          name: "Xarid (import)",
          required: true,
          enter: "Tovarlari bojxonadan ötgan ötkazilgan xarid.",
          onChange:
            "Jadval şu xaridning tovar qatorlari bilan qayta töladi (xizmatlar kirmaydi): bojxona qiymati = xarid summasi sömda, QQS stavkasi — xarid qatoridagi. Qölda kiritilganlar tozalanadi.",
          affects: "Faqat şu xarid oçgan partiyalar tannarxi oşadi.",
        },
        {
          n: 4,
          name: "Bojxona organi (kontragent)",
          enter: "Bojxona posti, masalan «Toşkent-Tovar bojxona posti». Ixtiyoriy.",
          affects: "Import QQS provodkasida (Dt 4410.5) kontragent analitikasi sifatida yoziladi.",
        },
        {
          n: 5,
          name: "Bojxona yiğimi",
          enter: "Butun deklaratsiya böyiça tölangan yiğim.",
          onChange: "Tovarlarga bojxona qiymatiga mutanosib taqsimlanadi («Yiğim uluşi» ustuni); Jami tölov qayta hisoblanadi.",
          affects: "Tovar tannarxiga qöşiladi.",
        },
        {
          n: 6,
          name: "Jami tölov",
          enter: "Avtomatik: boj + aksiz + import QQS + yiğim.",
          affects: "Byudjet oldidagi qarz — Kt 6490 şu summaga.",
        },
      ],
    },
    {
      title: "Hisoblar va tugmalar",
      fields: [
        {
          n: 7,
          name: "Bojxona tölovlari hisobi (6490)",
          enter: "Odatda 6490 (yoki uning subhisobi). Özi qöyiladi.",
          affects: "Barça provodkalarning kredit hisobi. Rejada bölmasa, ötkazişda namunaviy rejadan özi qöşiladi.",
        },
        {
          n: 8,
          name: "Import QQS hisobi (4410.5)",
          enter: "Odatda 4410.5. Taşkilot QQS tölovçi bölmasa, maydon öçirilgan.",
          affects: "Import QQS şu hisobga olinadi. Rejada bölmasa, özi qöşiladi.",
        },
        {
          n: 9,
          name: "Sotilgan tovar tannarxi hisobi",
          enter: "Odatda 9120. «Hujjat hisoblari sozlamasi» dan olinadi.",
          affects: "Xarid tovarining omborda yöq qismi uluşi şu hisobga yoziladi.",
        },
        {
          name: "Izoh",
          enter: "Ixtiyoriy matn: konteyner raqami, post va hokazo.",
        },
        {
          n: 10,
          name: "Qoralama saqlaş",
          enter: "Deklaratsiyani qoralama sifatida saqlaydi (xarid tanlangandan keyin faol).",
          affects: "Tannarx, provodka va qarzga ta'sir qilmaydi.",
        },
        {
          n: 11,
          name: "Ötkaziş",
          enter: "Saqlaydi va ötkazadi (tasdiqlaş huquqi bilan).",
          affects: "Partiyalar tannarxi oşadi, provodkalar yoziladi. Tölov nolga teng bölsa, ötkazilmaydi.",
        },
        {
          name: "Öçiriş (savat belgisi)",
          enter: "Saqlangan qoralamani öçiradi (tasdiqlaş söraladi).",
        },
      ],
    },
    {
      title: "Tovarlar va bojxona tölovlari",
      fields: [
        {
          n: 12,
          name: "Bojxona qiymati",
          enter: "Tovarning bojxona qiymati sömda. Xarid summasidan olinadi; BYuD dagi qiymat boşqaça bölsa, tuzating.",
          onChange: "Boj va import QQS qayta hisoblanadi.",
          affects: "Boj va QQS hisoblaş asosi; yiğim ham şunga mutanosib taqsimlanadi.",
        },
        {
          n: 13,
          name: "Boj, %",
          enter: "Boj stavkasi (4 xonagaça kasr).",
          onChange: "Boj = bojxona qiymati × foiz va import QQS qayta hisoblanadi.",
        },
        {
          n: 14,
          name: "Boj",
          enter: "Boj summasi. Foizdan özi hisoblanadi; BYuD dagi summa bilan farq qilsa, qölda yozing.",
          onChange: "Import QQS qayta hisoblanadi.",
          affects: "Tovar tannarxiga qöşiladi.",
        },
        {
          n: 15,
          name: "Aksiz",
          enter: "Aksizli tovar uçun aksiz summasi.",
          onChange: "Import QQS qayta hisoblanadi.",
          affects: "Tovar tannarxiga qöşiladi.",
        },
        {
          n: 16,
          name: "Yiğim uluşi",
          enter: "Avtomatik: bojxona yiğimining şu tovarga tuşgan qismi.",
          affects: "Tovar tannarxiga qöşiladi.",
        },
        {
          n: 17,
          name: "QQS stavkasi",
          enter: "Import QQS stavkasi (odatda 12%). Xarid qatoridan olinadi — çet el xaridi QQSsiz bölsa, bu yerda 12% ni tanlang.",
          onChange: "Import QQS qayta hisoblanadi.",
        },
        {
          n: 18,
          name: "Import QQS",
          enter: "Avtomatik: (bojxona qiymati + boj + aksiz) × stavka. BYuD bilan farq bölsa, qölda tuzating.",
          affects:
            "QQS tölovçida — Dt 4410.5 (hisobga olinadi). QQS tölovçi bölmasa — tovar tannarxiga qöşiladi.",
        },
        {
          n: 19,
          name: "Jami qatori",
          enter: "Bojxona qiymati, boj, aksiz, yiğim va import QQS yiğindilari.",
          affects: "BYuD bilan soliştiriş uçun.",
        },
      ],
    },
    {
      title: "Ötkazilgan deklaratsiya",
      fields: [
        {
          n: 20,
          name: "Bekor qiliş",
          enter: "Ötkazilgan deklaratsiyani bekor qiladi (tasdiqlaş söraladi).",
          onChange: "Partiyalar tannarxidan qöşilgan summa ayiriladi, provodkalar storno qilinadi.",
          affects: "Deklaratsiyadan keyin partiyadan tovar sotilgan yoki köçirilgan bölsa, rad etiladi.",
        },
        {
          n: 21,
          name: "Provodkalar",
          enter: "Deklaratsiya yozgan provodkalarni oçadi.",
        },
        {
          n: 22,
          name: "Natija",
          enter: "«Omborda — tannarx oşdi» yoki «Sotilgan — 9120 ga» (tovar deklaratsiyadan oldin çiqib ketgan bölsa).",
        },
        {
          n: 23,
          name: "Birlik tannarxiga qöşildi",
          enter: "Har donaning tannarxi qançaga oşgani: (boj + yiğim uluşi + aksiz) ÷ miqdor.",
          affects: "Masalan, çoynak: (1 900 000 + 247 000) ÷ 200 = 10 735 söm har donaga.",
        },
      ],
    },
  ],
  postings: {
    intro:
      "Misol: Xitoydan 200 ta çoynak (19 000 000, boj 10%) va 50 ta çangyutgiç (31 000 000, boj 5%), yiğim 650 000, import QQS 12%.",
    entries: [
      {
        when: "Boj, yiğim va aksiz — omborda turgan tovar",
        debit: "2910",
        credit: "6490",
        amount: "Çoynak 2 147 000; çangyutgiç 1 953 000",
        note: "Har partiya böyiça; partiyaning birlik tannarxi oşadi. Boşqa omborga köçirilgan qismi öşa partiyaga yoziladi.",
      },
      {
        when: "Boj, yiğim va aksiz — omborda yöq qism",
        debit: "9120",
        credit: "6490",
        amount: "Sotilgan qism uluşi",
        note: "Tovar deklaratsiyadan oldin sotilgan bölsa.",
      },
      {
        when: "Import QQS",
        debit: "4410.5",
        credit: "6490",
        amount: "6 414 000",
        note: "Faqat QQS tölovçida; analitika — bojxona posti va BYuD raqami.",
      },
    ],
    cancel:
      "partiyalar tannarxi qaytariladi va provodkalar storno qilinadi. Deklaratsiyadan keyin tovar sotilgan yoki köçirilgan bölsa, avval öşa hujjatlarni bekor qiliş kerak. Deklaratsiyasi bor xaridni bekor qilib bölmaydi.",
  },
  errors: [
    {
      message: "Bojxona deklaratsiyasi faqat ötkazilgan xarid tovarlariga rasmiylaştiriladi.",
      cause: "Tanlangan xarid qoralama yoki bekor qilingan.",
      fix: "Avval import xaridini tasdiqlang.",
    },
    {
      message: "Deklaratsiya sanasi xarid sanasidan oldin bölişi mumkin emas.",
      cause: "Sana xarid sanasidan oldinroq.",
      fix: "Sanani xarid sanasi yoki undan keyinga özgartiring.",
    },
    {
      message: "Deklaratsiyada kamida bitta tovar qatori bölişi kerak.",
      cause: "Xaridda tovar yöq (faqat xizmat) yoki qatorlar öçirilgan.",
      fix: "Tovarli xaridni tanlang.",
    },
    {
      message: "Deklaratsiyada tölov yöq: boj, aksiz, yiğim yoki QQS summasini kiriting.",
      cause: "Barça tölovlar 0.",
      fix: "Kamida bitta tölovni kiriting.",
    },
    {
      message: "Hisob körsatilmagan va rejada topilmadi: … Hujjatda tanlang.",
      cause: "9120 (yoki 6490/4410.5) hisobini topib bölmadi.",
      fix: "Hisobni hujjatda tanlang yoki hujjat hisoblari sozlamasida belgilang.",
    },
    {
      message: "«…»: deklaratsiyadan keyin tovar sotilgan yoki köçirilgan — u oşgan tannarx bilan çiqqan. Avval öşa hujjatlarni bekor qiling.",
      cause: "Bekor qilmoqçisiz, lekin partiyadan tovar keyin çiqqan.",
      fix: "Avval keyingi sotuv yoki köçirişni bekor qiling.",
    },
    {
      message: "Bu xarid tovarlariga bojxona deklaratsiyasi ötkazilgan — avval deklaratsiyani bekor qiling.",
      cause: "Xaridni bekor qilmoqçisiz.",
      fix: "Avval deklaratsiyani, keyin xaridni bekor qiling.",
    },
  ],
  tips: [
    "Deklaratsiyani tovar sotilişidan oldin kiriting — boj va yiğim töliq partiya tannarxiga kiradi.",
    "Import QQS bojxona qiymati, boj va aksizdan hisoblanadi; BYuD dagi summa bilan tiyinigaça farq qilsa, «Import QQS» ni qölda tuzating.",
    "Byudjetga tölov bank orqali Dt 6490 bilan yopiladi.",
  ],
  topics: [
    { title: "Sotib oliş", articleId: "purchases/purchase" },
    { title: "Qöşimça xarajatlar", articleId: "purchases/extra-costs" },
    { title: "Bank operatsiyalari", articleId: "bank/operations" },
    { title: "Hisoblar rejasi", articleId: "start/chart-of-accounts" },
  ],
};
