import type { TFunction } from "i18next";
import dayjs from "@/config/dayjs";
import type { TaskSummary } from "../types/type";
import { change, percent } from "./format";
import type { AccountingWork, CeoDashboard, HealthFinding } from "./types";

export type BriefingTone = "good" | "info" | "warn" | "bad";

/** One thing the dashboard says: in plain words, with where to look and what to ask the accountant. */
export interface BriefingPoint {
  key: string;
  tone: BriefingTone;
  text: string;
  link?: string;
  ask?: string;
}

export type BriefingVerdict = "good" | "attention" | "serious";

export interface Briefing {
  verdict: BriefingVerdict;
  points: BriefingPoint[];
  /** the questions to put to the accountant, the gravest first */
  questions: string[];
}

interface Input {
  data: CeoDashboard;
  work?: AccountingWork;
  findings: HealthFinding[];
  checked: boolean;
  tasks?: TaskSummary;
  money: (value: number) => string;
  t: TFunction;
}

const B = "dashboard.ceo.briefing";
const toneRank: Record<BriefingTone, number> = { bad: 0, warn: 1, good: 2, info: 3 };

/** The debts overdue from which the head is warned, and alarmed (the share of the whole). */
const OVERDUE_WARN = 0.2;
const OVERDUE_BAD = 0.5;
/** A month's sales lower than the one before by this many percent is worth a word. */
const DROP_WARN = -10;
const DEADLINE_WARN_DAYS = 3;

/** The check's findings that have a sentence of their own here. */
const SAID = new Set(["NEGATIVE_CASH", "MONTH_NOT_CLOSED", "DRAFT_DOCUMENTS", "PRIOR_YEAR_RESULT_OPEN", "PURCHASE_VAT_NO_ESF", "SALE_NO_ESF"]);

/** Says the organization's state in sentences; each rests on one figure the dashboard shows below. */
export function buildBriefing({ data, work, findings, checked, tasks, money, t }: Input): Briefing {
  const points: BriefingPoint[] = [];
  const say = (key: string, tone: BriefingTone, options?: Record<string, unknown>, more?: Partial<BriefingPoint> & { asks?: string }) => {
    const { asks, ...rest } = more ?? {};
    points.push({ key, tone, text: t(`${B}.${key}`, options), ask: asks ? t(`${B}.ask.${asks}`, options) : undefined, ...rest });
  };

  // the result
  const net = data.netProfit.current;
  const revenue = data.profitAndLoss.revenue;
  if (revenue === 0 && net === 0) say("noResult", "info");
  else if (net >= 0)
    say(revenue > 0 ? "profit" : "profitOnly", "good",
      { amount: money(net), per100: revenue > 0 ? ((net / revenue) * 100).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) : "" },
      { link: "/main/accountings/reports/form-2" });
  else say("loss", "bad", { amount: money(-net) }, { link: "/main/accountings/reports/form-2", asks: "loss" });

  // the sales: the last two months that are over
  const end = dayjs(data.dateTo);
  const over = data.months.filter((x) => !dayjs(x.month).endOf("month").isAfter(end, "day"));
  const [before, last] = over.slice(-2);
  const sales = last && before ? change(last.revenue, before.revenue) : null;
  if (last && sales !== null) {
    const options = { month: dayjs(last.month).format("MM.YYYY"), amount: money(last.revenue), change: percent(sales) };
    say(sales < 0 ? "salesDown" : "salesUp", sales <= DROP_WARN ? "warn" : sales < 0 ? "info" : "good", options,
      { link: "/main/reports/sales", asks: sales <= DROP_WARN ? "sales" : undefined });
  }

  // the money, beside what is already due
  const cash = data.cash.current;
  const negative = findings.find((x) => x.ruleCode === "NEGATIVE_CASH");
  const payOverdue = data.payablesDetail.overdue;
  if (cash < 0) say("cashNegative", "bad", { amount: money(cash) }, { link: negative?.link ?? "/main/reports/bank", asks: "cashNegative" });
  else if (payOverdue !== null && payOverdue > cash)
    say("cashShort", "bad", { amount: money(cash), due: money(payOverdue) }, { link: "/main/reports/payable-aging", asks: "cashShort" });
  else say("cash", "good", { amount: money(cash) }, { link: "/main/accountings/reports/cash-flow" });
  if (negative && cash >= 0) say("cashDoubtful", "warn", undefined, { link: negative.link ?? undefined, asks: "cashNegative" });
  const flow = data.cashFlow.inflow - data.cashFlow.outflow;
  if (flow < 0) say("flowDown", "warn", { amount: money(-flow) }, { link: "/main/accountings/reports/cash-flow" });

  // the customers' debt
  const owed = data.receivablesDetail;
  if (owed.total > 0) {
    const share = owed.overdue === null ? null : owed.overdue / owed.total;
    const top = owed.top.find((x) => x.counterpartyId !== 0);
    if (share === null) say("owedNoTerm", "info", { amount: money(owed.total) }, { link: "/main/reports/receivable" });
    else
      say(share > 0 ? "owedOverdue" : "owedOk", share >= OVERDUE_BAD ? "bad" : share >= OVERDUE_WARN ? "warn" : "good",
        { amount: money(owed.total), overdue: money(owed.overdue ?? 0), share: Math.round(share * 100) },
        { link: "/main/reports/receivable-aging", asks: share >= OVERDUE_WARN ? "owed" : undefined });
    if (top && top.share >= 25)
      say("owedTop", "info", { name: top.name, amount: money(top.amount), share: Math.round(top.share) }, { link: "/main/reports/receivable" });
  }

  // the nearest deadline that certainly concerns the organization
  const deadline = tasks?.items.find((x) => !x.conditional && x.date);
  if (deadline?.date) {
    const days = dayjs(deadline.date).startOf("day").diff(dayjs().startOf("day"), "day");
    say(days === 0 ? "deadlineToday" : days === 1 ? "deadlineTomorrow" : "deadline", days <= DEADLINE_WARN_DAYS ? "warn" : "info",
      { what: t(`dashboard.tasks.code.${deadline.code}`), date: dayjs(deadline.date).format("DD.MM.YYYY"), days },
      { asks: days <= DEADLINE_WARN_DAYS ? "deadline" : undefined });
  }

  // how far the figures above may be trusted
  if (work) {
    if (work.openMonths > 0)
      say("monthsOpen", work.openMonths > 1 ? "bad" : "warn",
        { count: work.openMonths, from: dayjs(work.firstOpenMonth).format("MM.YYYY") },
        { link: "/main/accountings/periods", asks: "monthsOpen" });
    if (work.daysBehind !== null && work.enteredThrough && work.daysBehind > work.lateAfterDays)
      say("behind", work.daysBehind > 10 ? "bad" : "warn", { date: dayjs(work.enteredThrough).format("DD.MM.YYYY"), days: work.daysBehind }, { asks: "behind" });
    if (work.drafts > 0)
      say("drafts", "warn", { count: work.drafts, date: dayjs(work.oldestDraft).format("DD.MM.YYYY") }, { link: "/main/accountings/document-journal", asks: "drafts" });
  }
  const priorYear = findings.find((x) => x.ruleCode === "PRIOR_YEAR_RESULT_OPEN");
  if (priorYear)
    say("priorYear", "warn", { amount: money(Math.abs(priorYear.amount ?? 0)), year: dayjs(data.dateTo).year() - 1 },
      { link: priorYear.link ?? undefined, asks: "priorYear" });
  const noInvoice = findings.filter((x) => x.ruleCode === "PURCHASE_VAT_NO_ESF");
  if (noInvoice.length > 0)
    say("vatNoInvoice", "warn", { amount: money(noInvoice.reduce((sum, x) => sum + (x.amount ?? 0), 0)) },
      { link: noInvoice[0].link ?? undefined, asks: "vatNoInvoice" });
  const notSent = findings.filter((x) => x.ruleCode === "SALE_NO_ESF");
  if (notSent.length > 0)
    say("saleNoInvoice", "warn", { amount: money(notSent.reduce((sum, x) => sum + (x.amount ?? 0), 0)) },
      { link: notSent[0].link ?? undefined, asks: "saleNoInvoice" });
  // what the check found beyond the sentences above, in its own words
  for (const finding of findings)
    if (finding.severity !== "INFO" && !SAID.has(finding.ruleCode))
      points.push({ key: `finding-${finding.id}`, tone: finding.severity === "ERROR" ? "bad" : "warn", text: `${finding.title}.`, link: finding.link ?? undefined });

  if (!checked) say("notChecked", "info");
  else if (findings.every((x) => x.severity === "INFO")) say("noIssues", "good");

  points.sort((a, b) => toneRank[a.tone] - toneRank[b.tone]);
  const bad = points.filter((x) => x.tone === "bad").length;
  const warn = points.filter((x) => x.tone === "warn").length;
  return {
    verdict: bad >= 2 ? "serious" : bad + warn > 0 ? "attention" : "good",
    points,
    questions: points.flatMap((x) => (x.ask ? [x.ask] : [])),
  };
}
