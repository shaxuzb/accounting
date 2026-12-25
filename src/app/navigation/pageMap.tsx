import { useMemo } from "react";
import type { TFunction } from "i18next";
import i18n from "@/config/i18n";
import { settingsGroupDefinitions } from "@/modules/settings/catalog";
import { useAppSelector } from "@/store/hooks";
import { canSeeMenuItem, menuPermissions } from "../config/menuPermissions";
import { tabsOfPage } from "./pageTabs";

/** A step of the way to a page: the menu's section, the page, its tab — with the menu's own icon. */
export interface PageStep {
  titleKey: string;
  icon?: React.ReactNode;
}

/** A page (or a tab of it) of the program, with the way to it. */
export interface PageEntry {
  href: string;
  trail: PageStep[];
  allowed: boolean;
}

/** What accountants call a page besides its name; a page not listed here is found by its names in the three languages. */
const alsoCalled: Record<string, string> = {
  "/main/accountings/trial-balance": "ОСВ, оборотно-сальдовая ведомость, оборотка, aylanma saldo vedomost, oborotka",
  "/main/accountings/periods": "закрытие месяца, oyni yopish, yilni yopish, davr yopish",
  "/main/cash-operationses/cash-documents/pko": "ПКО, приходный кассовый ордер, kassa kirim, PKO",
  "/main/cash-operationses/cash-documents/rko": "РКО, расходный кассовый ордер, kassa chiqim, RKO",
  "/main/bank/": "банковская выписка, bank ko'chirmasi, vipiska, to'lov topshiriqnomasi, платежное поручение",
  "/main/sales/services": "оказание услуг, xizmat sotish, abonent to'lovi, ko'p mijozga bitta xizmat",
  "/main/sales/invoices": "счет на оплату, to'lov hisobi",
  "/main/settings/integrations/edo": "ЭСФ, ESF, hisob-faktura yuborish, отправить счет-фактуру",
  "/main/cash-operationses/cash-book": "кассовая книга, kassa kitobi",
  "/main/accountings/reports/income-statement": "foyda, foyda va zarar, прибыль и убытки, прибыль",
  "/main/accountings/reports/form-2": "foyda va zarar, отчет о финансовых результатах",
  "/main/accountings/reports/analysis?report=chess-sheet": "шахматка, shaxmatka",
  "/main/warehouses/warehouse": "остатки товаров, tovar qoldig'i, ombor qoldig'i",
  "/main/warehouses/products": "номенклатура, tovarlar, nomenklatura",
  "/main/payroll/reports/register": "ish haqi vedomosti, расчетная ведомость, расчетно-платежная ведомость",
  "/main/payroll/payments": "ведомость на выплату зарплаты, платежная ведомость, oylik to'lash",
  "/main/settings/integrations/onec": "1C dan import, импорт из 1С, 1C sinxronlash",
  "/main/fa/depreciation": "amortizatsiya, amortizatsiya hisoblash, начисление амортизации",
  "/main/settings/counterparty": "контрагенты, kontragent, mijozlar, yetkazib beruvchilar",
  "/main/settings/chart-accounts": "план счетов, schyotlar rejasi, hisoblar rejasi",
  "/main/accountings/manual-entries": "операция вручную, qo'lda provodka, бухгалтерская справка",
  "/main/accountings/reports/analysis?report=reconciliation-act": "акт сверки взаиморасчетов, solishtirish dalolatnomasi",
};

/**
 * Every page the menu opens, with the tabs of it. It is read from the menu, the settings' groups and the
 * pages' own tabs each time, so a page added, renamed or moved there needs no change here.
 */
export function buildPageMap(permissions: readonly string[]): PageEntry[] {
  const pages: PageEntry[] = [];
  const add = (href: string, trail: PageStep[], allowed: boolean) => {
    pages.push({ href, trail, allowed });
    const inner = tabsOfPage[href];
    for (const tab of inner?.tabs ?? []) {
      const tabHref = inner.href(tab.key);
      const tabTrail = [...trail, { titleKey: tab.labelKey }];
      const tabAllowed = allowed && (!tab.permission || permissions.includes(tab.permission));
      // the menu may open a page by its first tab: that tab has the page's own address
      if (tabHref === href) pages.push({ href, trail: tabTrail, allowed: tabAllowed });
      else add(tabHref, tabTrail, tabAllowed);
    }
  };
  for (const section of menuPermissions.TOP) {
    if (section.code === "SETTINGS") continue;
    const step = { titleKey: section.dropdownName ?? section.linkData.title ?? "", icon: section.iconName };
    const base = `/main/${section.linkData.path}`;
    if (!section.dropdown) {
      add(base, [step], section.code === "PUBLIC" || canSeeMenuItem(section, permissions));
      continue;
    }
    for (const item of section.items ?? [])
      add(`${base}/${item.linkData?.path ?? ""}`, [step, { titleKey: item.linkData?.title ?? "", icon: item.iconName }], canSeeMenuItem(item, permissions));
  }
  const settings = menuPermissions.TOP.find((item) => item.code === "SETTINGS");
  const seen = new Set<string>();
  for (const item of menuPermissions.SETTINGS) {
    const path = item.linkData.path;
    if (seen.has(path)) continue;
    seen.add(path);
    const group = settingsGroupDefinitions.find((x) => x.paths.includes(path));
    const allowed = permissions.includes(item.code) || (!!item.filterCode && permissions.includes(item.filterCode));
    add(
      `/main/settings/${path}`,
      [
        { titleKey: settings?.linkData.title ?? "settings.title", icon: settings?.iconName },
        ...(group ? [{ titleKey: `settings.groups.${group.key}.title`, icon: <group.icon className="size-5" /> }] : []),
        { titleKey: item.linkData.title ?? "", icon: item.iconName },
      ],
      allowed,
    );
  }
  return pages;
}

export function usePageMap(): PageEntry[] {
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions);
  return useMemo(() => buildPageMap(permissions ?? []), [permissions]);
}

/** The pages of these addresses as the menu has them today; one no longer there is left out. */
export const pagesByHref = (pages: PageEntry[], hrefs: string[]) =>
  [...new Set(hrefs)].flatMap((href) => pages.filter((page) => page.href === href).slice(-1));

export const trailText = (page: PageEntry, t: TFunction) => page.trail.map((step) => t(step.titleKey)).join(" → ");

/** The map as the assistant gets it with a question: the way as the user sees it, and the page's names in the other languages. */
export const pagesForAssistant = (pages: PageEntry[], t: TFunction) => {
  const languages = ["uz", "ru", "en"].map((language) => i18n.getFixedT(language));
  return pages.map((page) => {
    const titleKey = page.trail[page.trail.length - 1].titleKey;
    const trail = page.trail.map((step) => t(step.titleKey));
    const names = [...languages.map((translate) => translate(titleKey)), ...(alsoCalled[page.href]?.split(", ") ?? [])];
    return {
      path: page.href,
      trail,
      names: [...new Set(names)].filter((name) => name !== trail[trail.length - 1]),
      allowed: page.allowed,
    };
  });
};
