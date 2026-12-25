import type { ManualArticle } from "../../types";
import { px } from "./px";

const editor = px(1568, 500);
const posted = px(1568, 400);
const entries = px(1568, 620);

/**
 * «Yetkazib beruvchiga qaytarish»: a return on the basis of a posted purchase. It follows
 * ReturnEditorPage, ReturnDocService and ReturnDocContextBuilder; the example is the demo
 * organization's return of one washing machine from purchase №1.
 */
export const supplierReturnArticle: ManualArticle = {
  id: "purchases/supplier-return",
  sectionId: "purchases",
  title: "Yetkazib beruvçiga qaytariş",
  summary:
    "Sotib olingan tovarni (nuqsonli, ortiqça yoki notöğri kelgan) yetkazib beruvçiga qaytariş: xarid asosida hujjat oçiş, miqdorni kiritiş va ötkaziş.",
  routes: ["/main/purchases/purchase-returns"],
  screenshots: [
    {
      src: "/manual/purchases/return-editor.jpg",
      alt: "Yetkazib beruvçiga qaytariş hujjatini töldiriş",
      caption:
        "Yangi qaytariş: Xaridlar → Yetkazuvçiga qaytariş → «Yangi qaytariş» yoki ötkazilgan xarid içidagi «Qaytariş yaratiş» tugmasi. Raqam ustiga boring — izoh şu yerda çiqadi.",
      width: 1568,
      height: 500,
      markers: [
        editor(1, 540, 112, [376, 129, 548, 155]),
        editor(2, 1028, 112, [562, 129, 1033, 155]),
        editor(3, 1535, 112, [1058, 129, 1540, 155]),
        editor(4, 745, 176, [252, 166, 712, 187]),
        editor(5, 336, 242, [257, 198, 416, 224]),
        editor(6, 467, 242, [423, 198, 511, 224]),
        editor(7, 565, 242, [517, 198, 613, 224]),
        editor(8, 1212, 380, [1193, 255, 1298, 450]),
        editor(9, 1318, 426, [1299, 255, 1422, 450]),
        editor(10, 1445, 332, [1423, 255, 1554, 450]),
        editor(11, 1300, 470, [1318, 456, 1554, 484], { callout: "Qaytariladigan summa avtomatik", calloutSide: "left" }),
      ],
    },
    {
      src: "/manual/purchases/return-posted.jpg",
      alt: "Ötkazilgan qaytariş hujjati",
      caption: "Ötkazilgan qaytariş: hujjat endi faqat öqiladi, faqat qaytarilgan qatorlar körinadi.",
      width: 1568,
      height: 400,
      markers: [
        posted(12, 312, 110, [268, 134, 338, 154]),
        posted(13, 311, 242, [257, 198, 366, 224]),
        posted(14, 417, 242, [372, 198, 463, 224]),
        posted(15, 1245, 300, [1193, 312, 1298, 348], { callout: "Endi qolgani: 4 − 1 = 3", calloutSide: "left" }),
      ],
    },
    {
      src: "/manual/purchases/return-entries.jpg",
      alt: "Qaytariş provodkalari",
      caption: "«Provodkalar» tugmasi: qaytariş yozgan provodkalar va ularning analitikasi.",
      width: 1568,
      height: 620,
      markers: [
        entries(16, 690, 250, [470, 250, 690, 382]),
        entries(17, 1072, 238, [880, 234, 1072, 398]),
        entries(18, 1072, 410, [880, 404, 1072, 606]),
        entries(19, 1133, 250, [1080, 290, 1186, 530]),
      ],
    },
  ],
  purpose:
    "Xarid qilingan tovarning bir qismini yoki hammasini yetkazib beruvçiga qaytariş: tovar aynan öşa xarid partiyasidan omborni tark etadi, yetkazib beruvçi oldidagi qarz va kiruvçi QQS kamayadi.",
  why:
    "Nuqsonli yoki ortiqça kelgan tovar omborda «osilib» qolmasligi, yetkazib beruvçi bilan soliştirma dalolatnomasi töğri çiqişi va QQS hisobga olişdan çiqarilişi uçun. Asl xaridni bekor qiliş şart emas — u özgarmay qoladi.",
  prerequisites: [
    { title: "Asos böladigan xarid ötkazilgan (tasdiqlangan)", articleId: "purchases/purchase" },
    { title: "Qaytariladigan tovar şu xarid omborida hali bor", articleId: "warehouse/stock" },
    { title: "Qaytariş sanasi oçiq oyda", articleId: "accounting/period-close" },
    { title: "Omborda faol inventarizatsiya yöq", articleId: "warehouse/inventory" },
  ],
  related: {
    center: "Qaytariş",
    items: [
      { title: "Sotib oliş", articleId: "purchases/purchase" },
      { title: "Ombor qoldiği", articleId: "warehouse/stock" },
      { title: "Debitor va kreditor qarzlar", articleId: "reports/settlements" },
      { title: "Provodkalar jurnali", articleId: "accounting/journal" },
    ],
  },
  steps: [
    {
      title: "Asos xaridni tanlang",
      text: "Ötkazilgan xariddan «Qaytariş yaratiş» ni bosing yoki yangi qaytarişda «Asos hujjat» röyxatidan xaridni tanlang.",
    },
    {
      title: "Sanani tekşiring",
      text: "Standart — hozirgi vaqt. Sana xarid sanasidan oldin va yopilgan oyda bölmasin.",
    },
    {
      title: "Miqdorlarni kiriting",
      text: "Har qatorda «Qaytariladi» ga qaytayotgan miqdorni yozing yoki «Hammasini qaytariş» ni bosing. Qaytmaydigan qatorlarni böş qoldiring.",
    },
    {
      title: "Ötkazing",
      text: "Izohga sababini yozing va «Ötkaziş» ni bosing — hujjat saqlanadi va şu zahoti ötkaziladi.",
    },
  ],
  fieldGroups: [
    {
      title: "Hujjat sarlavhasi",
      fields: [
        {
          name: "№ va holat",
          enter: "Raqam saqlanganda avtomatik beriladi; yangi hujjatda «Yangi» va «Qoralama» deb turadi.",
          affects: "Faqat röyxat va hisobotlarda hujjatni topiş uçun.",
        },
        {
          n: 1,
          name: "Sana",
          required: true,
          enter: "Tovar yetkazib beruvçiga topşirilgan sana va vaqt. Standart — hozirgi vaqt.",
          onChange: "Qatorlar özgarmaydi. QQS tölovçi belgisi şu sana böyiça qayta olinadi va summa ustuni nomi («Summa (QQSsiz)» yoki «Jami») şunga qarab almaşadi.",
          affects:
            "Provodka va ombor harakati şu sana bilan yoziladi. Xarid sanasidan oldin bölsa yoki oy yopilgan bölsa, ötkazib bölmaydi.",
        },
        {
          n: 2,
          name: "Asos hujjat",
          required: true,
          enter:
            "Tovar kelgan xarid: «№ · sana · yetkazib beruvçi · summa» körinişida. Raqam yoki yetkazib beruvçi nomini yozib qidiring. Faqat ötkazilgan xaridlar çiqadi.",
          onChange: "Kiritilgan miqdorlar va markirovka kodlari tozalanadi, jadval yangi xarid qatorlari bilan töladi. Hujjat saqlangandan keyin asosni özgartirib bölmaydi.",
          affects:
            "Kontragent, şartnoma, ombor, valyuta, narx, QQS stavkasi va hisoblar töliq şu xariddan olinadi — ularni qölda özgartirib bölmaydi.",
        },
        {
          n: 3,
          name: "Izoh",
          enter: "Qaytariş sababi: masalan, «Nuqsonli: 1 dona kir yuviş maşinasi». Ixtiyoriy.",
          affects: "Faqat hujjat kartoçkasida körinadi; provodkaga ta'sir qilmaydi.",
        },
        {
          n: 4,
          name: "Kontragent · Ombor · Valyuta",
          enter: "Özgartirilmaydi — asos xariddan körsatiladi.",
          affects:
            "Tovar şu ombordan çiqadi; qarz şu yetkazib beruvçi va xarid şartnomasi böyiça kamayadi. Valyutadagi xarid öşa valyutada qaytariladi.",
        },
      ],
    },
    {
      title: "Tugmalar",
      fields: [
        {
          n: 5,
          name: "Hammasini qaytariş",
          enter: "Har qatorga qaytariş mumkin bölgan butun miqdorni qöyadi (markirovkali tovarlarda — barça kodlarni).",
          onChange: "Keyin istalgan qatorni qölda kamaytiriş yoki tozalaş mumkin.",
        },
        {
          n: 6,
          name: "Saqlaş",
          enter: "Hujjatni qoralama sifatida saqlaydi va unga raqam beradi.",
          affects: "Ombor, provodka va qarzga ta'sir qilmaydi. Qoralamani keyin oçib tahrirlaş yoki öçiriş mumkin.",
        },
        {
          n: 7,
          name: "Ötkaziş",
          enter: "Hujjatni saqlaydi va şu zahoti ötkazadi (tasdiqlaş huquqi bölsa körinadi).",
          onChange:
            "Ötkazişda miqdorlar qayta tekşiriladi: qoralama saqlangandan keyin boşqa qaytariş ötkazilgan bölsa, ortiği rad etiladi.",
          affects: "Tovar ombordan çiqadi, provodkalar yoziladi, yetkazib beruvçi qarzi kamayadi.",
        },
        {
          name: "Öçiriş (savat belgisi)",
          enter: "Saqlangan qoralamani butunlay öçiradi (tasdiqlaş söraladi).",
          affects: "Faqat qoralamada körinadi — ötkazilgan hujjat öçirilmaydi, bekor qilinadi.",
        },
      ],
    },
    {
      title: "Qatorlar jadvali",
      fields: [
        {
          name: "Mahsulot va Narx",
          enter: "Xarid qatorlari öz narxi bilan (QQSsiz). Özgartirilmaydi.",
          affects: "Qaytariş summasi = narx × qaytariladigan miqdor.",
        },
        {
          n: 8,
          name: "Qaytariş mumkin",
          enter: "Xariddagi miqdor, oldingi ötkazilgan qaytarişlar ayirilgan holda.",
          affects: "«Qaytariladi» bundan katta böla olmaydi. Xizmatlar jadvalga çiqmaydi — ular omborga qaytmaydi.",
        },
        {
          n: 9,
          name: "Qaytariladi",
          required: true,
          enter:
            "Qaytayotgan miqdor. Markirovkali (dona-dona) tovarda son örniga qaytayotgan kodlar tanlanadi — miqdor kodlar soniga teng böladi.",
          onChange: "Şu qator summasi va pastdagi jami darhol qayta hisoblanadi. Böş yoki 0 qolgan qator hujjatga kirmaydi.",
          affects: "Ombordan aynan şu xarid partiyasidan şunça tovar çiqadi.",
        },
        {
          n: 10,
          name: "Summa (QQSsiz) / Jami",
          enter: "Avtomatik: narx × miqdor. QQS tölovçida QQSsiz körsatiladi; ötkazilgandan keyin QQS bilan jami çiqadi.",
          affects: "Yetkazib beruvçi qarzi şu summaga (QQS bilan) kamayadi.",
        },
        {
          n: 11,
          name: "Jadval ostidagi jami",
          enter: "Barça qatorlar yiğindisi va valyuta.",
          affects: "Hujjat summasi — röyxat va hisobotlarda şu körinadi.",
        },
      ],
    },
    {
      title: "Ötkazilgan qaytariş",
      fields: [
        {
          n: 12,
          name: "Holat",
          enter: "Qoralama — tahrirlanadi. Ötkazilgan — faqat öqiladi. Bekor qilingan — yakuniy holat.",
          affects: "Faqat ötkazilgan qaytariş omborda, provodkalarda va qarzda hisoblanadi.",
        },
        {
          n: 13,
          name: "Bekor qiliş",
          enter: "Ötkazilgan qaytarişni bekor qiladi (tasdiqlaş söraladi).",
          onChange: "Provodkalar storno qilinadi, tovar omborga qaytadi, yetkazib beruvçi qarzi tiklanadi.",
          affects: "Qaytariş mumkin bölgan miqdor yana oşadi; xaridni bekor qiliş yöli oçiladi.",
        },
        {
          n: 14,
          name: "Provodkalar",
          enter: "Qaytariş yozgan buxgalteriya provodkalarini analitikasi bilan oçadi.",
        },
        {
          n: 15,
          name: "Qaytariş mumkin (ötkazilgandan keyin)",
          enter: "Şu qaytarişdan keyin xariddan yana qança qaytariş mumkinligi.",
          affects: "Keyingi qaytariş şu miqdordan oşmaydi.",
        },
      ],
    },
    {
      title: "Provodkalar oynasi",
      fields: [
        {
          n: 16,
          name: "Debet 6010 analitikasi",
          enter: "Kontragent va şartnoma — asos xariddagidek.",
          affects: "Qarz aynan şu şartnoma böyiça kamayadi; soliştirma dalolatnomasida qaytariş şu şartnoma ostida çiqadi.",
        },
        {
          n: 17,
          name: "Kredit 2910 analitikasi",
          enter: "Nomenklatura, partiya (asos xarid) va ombor.",
          affects: "FIFO usulida tovar aynan xarid partiyasidan, öşa partiya tannarxida çiqadi; örtaça usulda — ombordagi örtaça tannarxda, xarid narxidan farqi 9390/9430 ga.",
        },
        {
          n: 18,
          name: "Kredit 4410 analitikasi",
          enter: "Kontragent, olingan hisob-faktura (asos xarid) va QQS turi.",
          affects: "Şu hisob-faktura böyiça hisobga olingan QQS kamayadi.",
        },
        {
          n: 19,
          name: "Summa",
          enter: "Har provodka summasi: tovar — partiya qiymati, QQS — qaytgan qismning QQSi.",
        },
      ],
    },
  ],
  postings: {
    intro: "Misol: xarid №1 dan 1 dona kir yuviş maşinasi qaytarildi — 2 850 000 + QQS 12% (342 000) = 3 192 000.",
    entries: [
      {
        when: "Tovar yetkazib beruvçiga qaytdi",
        debit: "6010",
        credit: "2910",
        amount: "Partiya qiymati — 2 850 000",
        note: "Xarid partiyasi tannarxida. Partiyaga qöşimça xarajat yoki boj qöşilgan bölsa, şu oşgan qiymat bilan. QQS tölovçi bölmasa — QQS partiya içida, alohida provodka yöq.",
      },
      {
        when: "Kiruvçi QQS qaytarildi",
        debit: "6010",
        credit: "4410.3",
        amount: "QQS — 342 000",
        note: "Faqat QQS tölovçi taşkilotda, xarid QQSi hisobga olingan bölsa.",
      },
    ],
    cancel:
      "ikkala provodka storno qilinadi, tovar öşa partiyaga omborga qaytadi, yetkazib beruvçi qarzi tiklanadi, markirovka kodlari yana «omborda» holatiga ötadi.",
  },
  errors: [
    {
      message: "Qaytariş faqat ötkazilgan (tasdiqlangan) hujjat asosida qilinadi.",
      cause: "Asos xarid qoralama yoki bekor qilingan.",
      fix: "Avval xaridni tasdiqlang yoki boşqa (ötkazilgan) xaridni tanlang.",
    },
    {
      message: "Qaytariladigan kamida bitta qatorni miqdori bilan kiriting.",
      cause: "Heç bir qatorda «Qaytariladi» töldirilmagan.",
      fix: "Kamida bitta qatorga miqdor yozing yoki «Hammasini qaytariş» ni bosing.",
    },
    {
      message: "«…»: köpi bilan N qaytariş mumkin (asos hujjatdagi miqdor, avvalgi qaytarişlar ayirilgan).",
      cause: "Miqdor qolgan miqdordan katta — köpinça boşqa qaytariş orada ötkazilgan.",
      fix: "Miqdorni körsatilgan songa tuşiring.",
    },
    {
      message: "Qaytariş sanasi asos hujjat sanasidan oldin bölişi mumkin emas.",
      cause: "Sana xarid sanasidan oldin qöyilgan.",
      fix: "Sanani xarid sanasi yoki undan keyingi kunga özgartiring.",
    },
    {
      message: "«…» markirovka bilan yuritiladi: tanlangan kodlar qaytarib bölmaydi yoki yetarli emas …",
      cause: "Tanlangan kod allaqaçon sotilgan, köçirilgan yoki hisobdan çiqarilgan.",
      fix: "Faqat şu omborda turgan kodlarni tanlang; kerak bölsa avval öşa hujjatni bekor qiling.",
    },
    {
      message: "«…» omborida «…» yetarli emas (hujjat sanasidagi qoldiq): kerak …, mavjud …",
      cause: "Xarid partiyasidagi tovar qisman sotilgan yoki boşqa omborga köçirilgan.",
      fix: "Faqat omborda qolgan miqdorni qaytaring yoki avval köçirişni bekor qiling.",
    },
    {
      message: "… hisob davri yopilgan",
      cause: "Qaytariş sanasi yopilgan oyga töğri keladi.",
      fix: "Sanani oçiq oyga özgartiring yoki oyni qayta oçing.",
    },
    {
      message: "Bu hujjat asosida ötkazilgan qaytariş bor — avval qaytarişni bekor qiling.",
      cause: "Xaridni bekor qilmoqçisiz, lekin unga qaytariş ötkazilgan.",
      fix: "Avval qaytarişni, keyin xaridni bekor qiling.",
    },
  ],
  tips: [
    "Qaytarişni xaridning özidan oçing («Qaytariş yaratiş» tugmasi) — asos hujjat özi tanlanadi.",
    "Bitta xariddan bir neça marta qisman qaytariş mumkin: har safar «Qaytariş mumkin» qolgan miqdorni körsatadi.",
    "Xizmatdan voz keçiş qaytariş bilan emas, tuzatiş hujjati bilan rasmiylaştiriladi — xizmat omborga qaytmaydi.",
  ],
  topics: [
    { title: "Sotib oliş", articleId: "purchases/purchase" },
    { title: "Ombordagi qoldiqlar", articleId: "warehouse/stock" },
    { title: "Debitor va kreditor qarzlar", articleId: "reports/settlements" },
    { title: "Provodkalar jurnali", articleId: "accounting/journal" },
  ],
};
