import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 750);
const posted = px(1568, 660);

/**
 * «Qo'shimcha xarajatlar» (1C «Поступление доп. расходов»): transport, loading and similar costs
 * added to a posted purchase's goods. It follows ExtraCostEditorPage, PurchaseExtraCostService,
 * PurchaseBatchCostAllocator and PurchaseExtraCostDocContextBuilder; the example is the demo
 * organization's transport cost on purchase №1 after one washing machine went back.
 */
export const extraCostsArticle: ManualArticle = {
  id: "purchases/extra-costs",
  sectionId: "purchases",
  title: "Qöşimça xarajatlar",
  summary:
    "Transport, yuklaş-tuşiriş va boşqa xarajatlarni xarid qilingan tovarlar tannarxiga qöşiş: xarajat tovarlarga taqsimlanadi, omborda qolgan tovarning tannarxi oşadi.",
  routes: ["/main/purchases/extra-costs"],
  screenshots: [
    {
      src: "/manual/purchases/extra-cost-editor.jpg",
      alt: "Qöşimça xarajat hujjatini töldiriş",
      caption:
        "Xaridlar → Qöşimça xarajatlar → «Yangi qöşimça xarajat» yoki ötkazilgan xarid içidagi «Qöşimça xarajat» tugmasi. Raqam ustiga boring — izoh şu yerda çiqadi.",
      width: 1568,
      height: 750,
      markers: [
        editor(1, 540, 112, [376, 129, 548, 155]),
        editor(2, 1520, 112, [562, 129, 1528, 155]),
        editor(3, 878, 180, [257, 195, 886, 222]),
        editor(4, 1520, 184, [899, 198, 1528, 223]),
        editor(5, 406, 242, [257, 258, 414, 283]),
        editor(6, 577, 242, [427, 258, 585, 283]),
        editor(7, 734, 242, [598, 258, 742, 283]),
        editor(8, 868, 271, [755, 260, 852, 283]),
        editor(9, 1212, 262, [912, 262, 1202, 285]),
        editor(10, 640, 305, [257, 322, 671, 350]),
        editor(11, 1062, 305, [685, 322, 1100, 350]),
        editor(12, 1520, 305, [1113, 322, 1528, 350]),
        editor(13, 1520, 392, [257, 405, 1528, 431]),
        editor(14, 328, 486, [257, 444, 400, 470]),
        editor(15, 455, 486, [407, 444, 503, 470]),
        editor(16, 1425, 593, [1410, 575, 1542, 740], { callout: "Har tovarga tuşadigan uluş", calloutSide: "left" }),
      ],
    },
    {
      src: "/manual/purchases/extra-cost-posted.jpg",
      alt: "Ötkazilgan qöşimça xarajat",
      caption: "Ötkazilgandan keyin: taqsimot va har partiya böyiça natija. Qaytarilgan 1 dona maşina omborda yöq — uning uluşi 9120 ga yozilgan.",
      width: 1568,
      height: 660,
      markers: [
        posted(17, 311, 146, [257, 103, 366, 129]),
        posted(18, 417, 146, [372, 103, 463, 129]),
        posted(19, 972, 455, [905, 487, 1205, 652]),
        posted(20, 1357, 417, [1296, 487, 1418, 652]),
        posted(21, 1090, 590, [244, 572, 1540, 610], { callout: "Omborda yöq qism — 9120 ga", calloutSide: "top" }),
      ],
    },
  ],
  purpose:
    "Xaridga boğliq, lekin boşqa yetkazib beruvçi (yoki öşa yetkazib beruvçi) alohida hisob bergan xarajatni — transport, yuklaş, suğurta — xarid tovarlarining tannarxiga qöşiş.",
  why:
    "Tovarning haqiqiy tannarxi faqat narxdan emas, uni omborga keltiriş xarajatlaridan ham iborat. Xarajat tannarxga kirmasa, sotuvda foyda oşib körinadi, ombor qiymati esa kam böladi.",
  prerequisites: [
    { title: "Xarid ötkazilgan va unda tovar bor (xizmat emas)", articleId: "purchases/purchase" },
    { title: "Xarajat yetkazib beruvçisi kontragent sifatida yaratilgan", route: "/main/settings/counterparty" },
    { title: "Hujjat hisoblari sozlangan (6010, 4410, 9120)", articleId: "start/document-accounts" },
    { title: "Hujjat sanasi oçiq oyda", articleId: "accounting/period-close" },
  ],
  related: {
    center: "Qöşimça xarajat",
    items: [
      { title: "Sotib oliş", articleId: "purchases/purchase" },
      { title: "Ombor partiyalari", articleId: "warehouse/stock" },
      { title: "Omborlararo köçiriş", articleId: "warehouse/transfers" },
      { title: "Sotuv", articleId: "sales/sale" },
    ],
  },
  steps: [
    {
      title: "Xaridni tanlang",
      text: "Xarajat qaysi xarid tovarlariga tegişli bölsa, öşani «Xarid hujjati» dan tanlang yoki xariddan «Qöşimça xarajat» tugmasi bilan oçing.",
    },
    {
      title: "Kim va nima uçun",
      text: "Xarajatni bergan kontragentni (masalan, transport kompaniyasi) va xarajat mazmunini kiriting.",
    },
    {
      title: "Summa va QQS",
      text: "Summani QQSsiz kiriting, stavkani tanlang — QQS va Jami özi hisoblanadi. Taqsimlaş usulini tanlang.",
    },
    {
      title: "Taqsimotni tekşirib ötkazing",
      text: "Pastdagi «Tovarlarga taqsimot» da har tovarga qança tuşişini köring va «Ötkaziş» ni bosing.",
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
          enter: "Xarajat hujjati (yuk xati, dalolatnoma) sanasi. Standart — hozirgi vaqt.",
          onChange: "QQS tölovçi belgisi va standart hisoblar şu sana böyiça olinadi.",
          affects: "Xarid sanasidan oldin böla olmaydi; yopilgan oyga ötkazib bölmaydi.",
        },
        {
          n: 2,
          name: "Xarid hujjati",
          required: true,
          enter: "Xarajat taqsimlanadigan ötkazilgan xarid: «№ · sana · yetkazib beruvçi · summa». Raqam böyiça qidiriladi, oxirgi 200 ta çiqadi.",
          onChange: "Xarajat yetkazib beruvçisi va şartnoma şu xaridnikiga qaytadi; taqsimot jadvali yangilanadi.",
          affects: "Faqat şu xaridning tovar qatorlari va ular oçgan partiyalar xarajat oladi. Xizmat qatorlari olmaydi.",
        },
        {
          n: 3,
          name: "Xarajat yetkazib beruvçisi",
          enter: "Xarajat uçun hisob bergan kontragent (masalan, transport kompaniyasi). Standart — xaridning yetkazib beruvçisi.",
          onChange: "Boşqa kontragent tanlansa, şartnoma xariddan olinmaydi (tozalanadi).",
          affects: "Şu kontragent oldida qarz (Kt 6010) yoziladi; unga avans berilgan bölsa, avans hisobga olinadi.",
        },
        {
          n: 4,
          name: "Xarajat mazmuni",
          enter: "Qanday xarajat: «Transport xizmati», «Yuklaş-tuşiriş» va hokazo.",
          affects: "Röyxatda körinadi va u böyiça qidiriş mumkin.",
        },
      ],
    },
    {
      title: "Summa va taqsimlaş",
      fields: [
        {
          n: 5,
          name: "Summa (QQSsiz)",
          required: true,
          enter: "Xarajat summasi QQSsiz, sömda. Noldan katta bölişi şart.",
          onChange: "QQS summasi = summa × stavka avtomatik qayta hisoblanadi; taqsimot jadvali yangilanadi.",
          affects: "QQS tölovçida şu summa tovarlarga taqsimlanadi.",
        },
        {
          n: 6,
          name: "QQS stavkasi",
          enter: "Xarajat hisob-fakturasidagi stavka (12%, 0%, QQSsiz ...). Tozalaş mumkin.",
          onChange: "QQS summasi qayta hisoblanadi.",
        },
        {
          n: 7,
          name: "QQS summasi",
          enter: "Avtomatik hisoblanadi; stavka tanlangandan keyin qölda tuzatiş mumkin (hisob-fakturadagi summaga moslaş uçun).",
          affects:
            "QQS tölovçida — alohida Dt 4410 Kt 6010. QQS tölovçi bölmasa — QQS ham tannarxga qöşilib taqsimlanadi.",
        },
        {
          n: 8,
          name: "Jami",
          enter: "Avtomatik: Summa + QQS.",
          affects: "Xarajat yetkazib beruvçisi oldidagi qarz şu summaga oşadi.",
        },
        {
          n: 9,
          name: "Taqsimlaş usuli",
          enter:
            "«Summaga mutanosib» (standart) — qimmat tovar köproq uluş oladi. «Miqdorga mutanosib» — har dona teng uluş oladi (masalan, oğirligi bir xil tovarlar uçun).",
          onChange: "Taqsimot jadvalidagi uluşlar darhol qayta hisoblanadi.",
          affects: "Har tovar partiyasining tannarxi qançaga oşişini belgilaydi.",
        },
      ],
    },
    {
      title: "Hisoblar",
      fields: [
        {
          n: 10,
          name: "Yetkazib beruvçi bilan hisob-kitob hisobi",
          enter: "Odatda 6010. «Hujjat hisoblari sozlamasi» dan özi qöyiladi.",
          affects: "Barça provodkalarning kredit hisobi.",
        },
        {
          n: 11,
          name: "QQS hisobi",
          enter: "Odatda 4410.3. Taşkilot QQS tölovçi bölmasa, maydon öçirilgan.",
          affects: "Xarajat QQSi şu hisobga olinadi.",
        },
        {
          n: 12,
          name: "Sotilgan tovar tannarxi hisobi",
          enter: "Odatda 9120. Sozlamadan özi qöyiladi.",
          affects: "Xarid tovarining omborda yöq qismi (sotilgan, qaytarilgan, hisobdan çiqarilgan) uluşi şu hisobga yoziladi.",
        },
        {
          n: 13,
          name: "Izoh",
          enter: "Ixtiyoriy matn, masalan, yuk xati raqami.",
        },
      ],
    },
    {
      title: "Tugmalar va taqsimot",
      fields: [
        {
          n: 14,
          name: "Qoralama saqlaş",
          enter: "Hujjatni qoralama sifatida saqlaydi va raqam beradi.",
          affects: "Tannarx, provodka va qarzga ta'sir qilmaydi.",
        },
        {
          n: 15,
          name: "Ötkaziş",
          enter: "Saqlaydi va ötkazadi (tasdiqlaş huquqi bilan). Ötkazişda taqsimot xaridning joriy holati böyiça qayta hisoblanadi.",
          affects: "Partiyalar tannarxi oşadi, provodkalar yoziladi, qarz yoziladi. Jadval örniga «Ötkaziş natijasi partiyalar böyiça» çiqadi.",
        },
        {
          name: "Öçiriş (savat belgisi)",
          enter: "Saqlangan qoralamani öçiradi (tasdiqlaş söraladi).",
        },
        {
          n: 16,
          name: "Tovarlarga taqsimot",
          enter: "Har tovar: miqdor, tovar summasi va unga tuşadigan xarajat uluşi. Qoralamada kiritiş bilan birga yangilanadi.",
          affects:
            "Ötkazilgandan keyin har partiya böyiça natija körinadi: «Omborda — tannarx oşdi» yoki «Sotilgan — 9120 ga» va birlik tannarxiga qança qöşilgani.",
        },
      ],
    },
    {
      title: "Ötkazilgan hujjat",
      fields: [
        {
          n: 17,
          name: "Bekor qiliş",
          enter: "Ötkazilgan xarajatni bekor qiladi (tasdiqlaş söraladi).",
          onChange: "Partiyalar tannarxidan qöşilgan summa ayiriladi, provodkalar storno qilinadi, qarz kamayadi.",
          affects: "Xarajat qöşilgandan keyin partiyadan tovar sotilgan yoki köçirilgan bölsa, rad etiladi.",
        },
        {
          n: 18,
          name: "Provodkalar",
          enter: "Hujjat yozgan provodkalarni analitikasi bilan oçadi.",
        },
        {
          n: 19,
          name: "Natija",
          enter: "«Omborda — tannarx oşdi»: partiya hali omborda, uning tannarxi oşdi. «Sotilgan — 9120 ga»: bu qism ombordan çiqib ketgan.",
          affects: "Omborda qolgan tovar keyin sotilganda oşgan tannarx bilan çiqadi.",
        },
        {
          n: 20,
          name: "Birlik tannarxiga qöşildi",
          enter: "Partiyadagi har bir donaning tannarxi qançaga oşgani (uluş ÷ partiyaning boşlanğiç miqdori).",
          affects: "Masalan, muzlatgiç: 461 538,46 ÷ 5 = 92 307,69 söm har donaga.",
        },
        {
          n: 21,
          name: "Omborda yöq qism",
          enter: "Sotilgan, yetkazib beruvçiga qaytarilgan yoki hisobdan çiqarilgan miqdor uluşi.",
          affects: "Partiyaga emas, töğridan-töğri sotilgan tovar tannarxiga (Dt 9120) yoziladi.",
        },
      ],
    },
  ],
  postings: {
    intro:
      "Misol: xarid №1 ga transport 1 500 000 + QQS 180 000, summaga mutanosib. Xariddan 1 dona kir yuviş maşinasi oldin qaytarilgan — uning uluşi omborda emas.",
    entries: [
      {
        when: "Omborda turgan tovar uluşi",
        debit: "2910",
        credit: "6010",
        amount: "Muzlatgiç 461 538,46; kir yuviş (3 dona) 246 634,61; konditsioner 709 615,39",
        note: "Har partiya böyiça; partiyaning birlik tannarxi oşadi. Boşqa omborga köçirilgan qismi öşa ombordagi partiyaga yoziladi.",
      },
      {
        when: "Omborda yöq qism uluşi (sotilgan, qaytarilgan)",
        debit: "9120",
        credit: "6010",
        amount: "Kir yuviş (1 dona) — 82 211,54",
        note: "Tovar allaqaçon çiqib ketgan — xarajat sotilgan tovar tannarxiga yoziladi.",
      },
      {
        when: "Xarajat QQSi",
        debit: "4410.3",
        credit: "6010",
        amount: "180 000",
        note: "Faqat QQS tölovçida; aks holda QQS taqsimlanadigan summaga qöşiladi.",
      },
      {
        when: "Xarajat yetkazib beruvçisiga avans berilgan bölsa",
        debit: "6010",
        credit: "4310",
        amount: "Avans va qarzning kiçigi",
      },
    ],
    cancel:
      "partiyalar tannarxidan qöşilgan summa ayiriladi, provodkalar storno qilinadi, qarz kamayadi. Agar xarajat qöşilgandan keyin partiyadagi tovar sotilgan yoki köçirilgan bölsa, bekor qiliş rad etiladi — avval öşa hujjatlarni bekor qiling.",
  },
  errors: [
    {
      message: "Qöşimça xarajat faqat ötkazilgan xarid tovarlariga taqsimlanadi.",
      cause: "Tanlangan xarid qoralama yoki bekor qilingan.",
      fix: "Xaridni tasdiqlang yoki boşqa xaridni tanlang.",
    },
    {
      message: "Xaridda tovar yöq — xarajatni taqsimlaydigan narsa yöq (xizmatlarga qöşimça xarajat taqsimlanmaydi).",
      cause: "Xaridda faqat xizmatlar bor.",
      fix: "Xarajatni tovarli xaridga biriktiring yoki töğridan-töğri xarajat sifatida (Xizmat kirimi) kiriting.",
    },
    {
      message: "Qöşimça xarajat sanasi xarid sanasidan oldin bölişi mumkin emas.",
      cause: "Sana xarid sanasidan oldinroq.",
      fix: "Sanani xarid sanasi yoki undan keyinga özgartiring.",
    },
    {
      message: "Xarajat summasini kiriting (noldan katta).",
      cause: "Summa böş yoki 0.",
      fix: "Summa (QQSsiz) maydonini töldiring.",
    },
    {
      message: "Hisob körsatilmagan: … Hujjatda tanlang yoki hujjat hisoblari sozlamasida belgilang.",
      cause: "6010, 9120 yoki (QQS tölovçida) 4410 hisobi tanlanmagan.",
      fix: "Hisoblar qatorida tanlang yoki Sozlamalar → Hujjat hisoblari sozlamasida belgilang.",
    },
    {
      message: "«…»: xarid kirim qilgan partiya topilmadi.",
      cause: "Xarid qatori uçun ombor partiyasi yöq (ma'lumot buzilgan yoki xarid qayta ötkazilmoqda).",
      fix: "Xaridni tekşiring; kerak bölsa administratorga murojaat qiling.",
    },
    {
      message: "«…»: xarajat qöşilgandan keyin tovar sotilgan yoki köçirilgan — u oşgan tannarx bilan çiqqan. Avval öşa hujjatlarni bekor qiling.",
      cause: "Bekor qilmoqçisiz, lekin partiyadan tovar keyin çiqqan.",
      fix: "Avval keyingi sotuv yoki köçirişni bekor qiling yoki xarajatni bekor qilmang.",
    },
    {
      message: "Bu xaridga qöşimça xarajat ötkazilgan — avval qöşimça xarajat hujjatini bekor qiling.",
      cause: "Xaridni bekor qilmoqçisiz, unga xarajat ötkazilgan.",
      fix: "Avval qöşimça xarajatni, keyin xaridni bekor qiling.",
    },
  ],
  tips: [
    "Xarajatni tovar sotilişidan oldin kiriting: şunda u töliq tannarxga kiradi va sotuvda töğri foyda çiqadi.",
    "Hujjat hozirça faqat sömda kiritiladi; valyutadagi xarajatni sömga ögirib yozing.",
  ],
  topics: [
    { title: "Sotib oliş", articleId: "purchases/purchase" },
    { title: "Bojxona deklaratsiyasi", articleId: "purchases/customs" },
    { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
    { title: "Hujjat hisoblari sozlamasi", articleId: "start/document-accounts" },
  ],
};
