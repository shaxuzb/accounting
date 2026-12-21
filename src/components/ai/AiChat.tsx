import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import i18n from "@/config/i18n";
import { Dropdown, Input, Popconfirm, Tag, Tooltip } from "antd";
import {
  Receipt,
  AlertTriangle,
  BadgePercent,
  Users,
  ArrowUp,
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  Database,
  FileText,
  History,
  Loader2,
  ArrowDown,
  MoreVertical,
  RefreshCw,
  Sparkles,
  SquarePen,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
  X,
  XCircle,
  Brain,
} from "lucide-react";
import toast from "react-hot-toast";
import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";
import { AnimatePresence, motion } from "motion/react";
import { AiBlock, money } from "./aiBlocks";
import { argsText, cleanAnswer, Markdown } from "./aiMarkdown";
import { pagesByHref, pagesForAssistant, trailText, usePageMap } from "@/app/navigation/pageMap";
import PageLinks from "./PageLinks";

/** One event of the answer stream (backend AiAgentEvent). */
interface AgentEvent {
  type: "thinking" | "text" | "tool_start" | "tool_end" | "error" | "check" | "retract" | "done";
  text?: string;
  id?: string;
  name?: string;
  title?: string;
  args?: Record<string, unknown>;
  ok?: boolean;
  summary?: string;
  result?: unknown;
  elapsedMs?: number;
  usage?: Usage;
}

/** How fast the model wrote this answer (Ollama's own counts). */
interface Usage {
  model: string;
  steps: number;
  promptTokens: number;
  outputTokens: number;
  outputPerSecond: number;
  promptPerSecond: number;
  loadSeconds: number;
}

/** A piece of the assistant's turn as the chat shows it, in the order it happened. */
type Part =
  | { kind: "thinking"; text: string; startedAt: number; endedAt?: number }
  | { kind: "text"; text: string }
  | {
      kind: "tool";
      id: string;
      title: string;
      name: string;
      args?: Record<string, unknown>;
      ok?: boolean;
      summary?: string;
      result?: unknown;
      startedAt?: number;
      endedAt?: number;
      chart?: ChartSpec | null;
      findings?: Finding[] | null;
      benefits?: Benefit[] | null;
      balances?: Balance[] | null;
      list?: DataList | null;
      pages?: FoundPages | null;
      expenses?: Expense[] | null;
      payroll?: Payroll | null;
    }
  | { kind: "error"; text: string }
  | { kind: "check"; text: string };

/** A chart drawn from a tool's own figures — the model does not have to write it (or get it wrong). */
interface ChartSpec {
  type: "line" | "bar";
  title: string;
  labels: string[];
  series: { name: string; data: number[] }[];
}

/** A problem of the organization's books, as data_health found it — shown by the program, not retold by the model. */
interface Finding {
  severity?: string;
  title: string;
  body?: string;
}

const findingsOf = (name: string, result: unknown): Finding[] | null => {
  const data = result as { findings?: Finding[] } | null;
  return name === "data_health" && Array.isArray(data?.findings) ? data.findings : null;
};

/** A counterparty's debt as counterparty_balances found it — names and sums shown by the program, not retyped by the model. */
interface Balance {
  counterparty: string;
  account: string;
  closing: number;
}

const balancesOf = (name: string, result: unknown): Balance[] | null => {
  const data = result as { items?: Balance[] } | null;
  return name === "counterparty_balances" && Array.isArray(data?.items) && data.items.length > 0 ? data.items.slice(0, 10) : null;
};

/** The pages find_page found, by address only: the way is drawn from today's menu, so an old answer never shows an old name. */
interface FoundPages {
  /** The question names them surely; otherwise they are only the nearest, and the answer says which it means. */
  exact: boolean;
  paths: string[];
}

const pagesOf = (name: string, result: unknown): FoundPages | null => {
  const data = result as { exact?: boolean; pages?: { path: string }[] } | null;
  return name === "find_page" && data?.pages?.length ? { exact: data.exact === true, paths: data.pages.map((page) => page.path) } : null;
};

/**
 * A list a tool found (stock, overdue debts, employees, documents, contracts), drawn by the program:
 * a small model retyping it renamed «прожектор» to «светильник» and regrouped the sums.
 */
interface DataList {
  titleKey: string;
  total: number;
  rows: { label: string; hint?: string; value: string; negative?: boolean }[];
}

const qty = (value: number, unit?: string | null) =>
  `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 }).format(value)}${unit ? ` ${unit}` : ""}`;

const listOf = (name: string, result: unknown): DataList | null => {
  const data = result as Record<string, unknown> | null;
  const moved = name === "contracts" ? (data?.movedInPeriod as { items?: Record<string, unknown>[] } | null) : null;
  if (moved?.items?.length) {
    const kinds = ["sales", "purchases", "received", "paid"];
    return {
      titleKey: "aiChat.listMoved",
      // the last row already sums up those not listed
      total: moved.items.length,
      rows: moved.items.map((x) => ({
        label: String(x.counterparty ?? ""),
        hint: [
          x.contracts ? String(x.contracts) : null,
          ...kinds.filter((kind) => typeof x[kind] === "number" && x[kind] !== 0).map((kind) => `${i18n.t(`aiChat.moved.${kind}`)} ${money(x[kind] as number)}`),
        ]
          .filter(Boolean)
          .join(" · "),
        value: "",
      })),
    };
  }
  const items = Array.isArray(data?.items) ? (data!.items as Record<string, unknown>[]) : [];
  if (items.length === 0) return null;
  const count = (key: string) => (typeof data?.[key] === "number" ? (data[key] as number) : items.length);
  const num = (value: unknown) => (typeof value === "number" ? value : 0);
  const str = (value: unknown) => (value == null ? "" : String(value));
  switch (name) {
    case "product_stock":
      return {
        titleKey: "aiChat.listStock",
        total: count("found"),
        rows: items.map((x) => ({ label: str(x.name), value: qty(num(x.quantity), str(x.unit)), negative: num(x.quantity) < 0 })),
      };
    case "debt_aging":
      return {
        titleKey: "aiChat.listAging",
        total: count("count"),
        rows: items.map((x) => ({
          label: str(x.counterparty),
          hint: `${num(x.oldestDays)} kun`,
          value: money(num(x.over90) || num(x.balance)),
        })),
      };
    case "employees":
      return {
        titleKey: "aiChat.listEmployees",
        total: count("total"),
        rows: items.map((x) => ({
          label: str(x.name),
          hint: [x.department, x.position].filter(Boolean).map(str).join(" · ") || undefined,
          value: x.monthlySalary ? money(num(x.monthlySalary)) : "",
        })),
      };
    case "documents":
      return {
        titleKey: "aiChat.listDocuments",
        total: count("count"),
        rows: items.map((x) => ({
          label: `${str(x.type)} № ${str(x.number)}`,
          hint: [x.date, x.counterparty, x.status].filter(Boolean).map(str).join(" · "),
          value: money(num(x.amount)),
        })),
      };
    case "contracts":
      return {
        titleKey: "aiChat.listContracts",
        total: items.length,
        rows: items.map((x) => ({
          label: `№ ${str(x.number)} — ${str(x.counterparty)}`,
          hint: [x.date, x.endDate ? `→ ${str(x.endDate)}` : null, x.type].filter(Boolean).map(str).join(" · "),
          value: "",
        })),
      };
    default:
      return null;
  }
};

/** The largest expense accounts, as financial_result ranked them — shown by the program when the question is about expenses. */
interface Expense {
  rank: number;
  account: string;
  name?: string | null;
  amount: number;
}

const expensesOf = (name: string, result: unknown, question: string): Expense[] | null => {
  const data = result as { topExpenses?: Expense[] } | null;
  if (name !== "financial_result" || !/xarajat|chiqim|расход|затрат|expense/i.test(question)) return null;
  if (!Array.isArray(data?.topExpenses) || data.topExpenses.length === 0) return null;
  // «eng katta 5 ta xarajat» — as many as asked, else ten
  const asked = Number(/(\d+)\s*(?:ta|та)\b/i.exec(question)?.[1] ?? 10);
  return data.topExpenses.slice(0, Math.min(Math.max(asked, 1), 10));
};

/** The payroll totals payroll_summary computed — shown by the program, so «hisoblangan» is never called revenue. */
interface Payroll {
  accrued: number;
  paid: number;
  taxesWithheld: number;
  otherDeductions?: number;
  socialTax: number;
  debtAtStart?: number;
  debtAtEnd: number;
  debtMeaning?: string;
}

const payrollOf = (name: string, result: unknown): Payroll | null => {
  const data = result as Payroll | null;
  return name === "payroll_summary" && typeof data?.accrued === "number" ? data : null;
};

/** A tax benefit from the platform's catalog, as tax_benefits found it — shown by the program. */
interface Benefit {
  title: string;
  legalBasis?: string | null;
  summary?: string | null;
  validTo?: string | null;
  active?: boolean;
  applies?: boolean | null;
  taken?: boolean;
}

const benefitsOf = (name: string, result: unknown): Benefit[] | null => {
  const data = result as { items?: Benefit[] } | null;
  return name === "tax_benefits" && Array.isArray(data?.items) && data.items.length > 0 ? data.items : null;
};

const MONTHS = ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"];
const monthLabel = (key: string) => {
  const match = /^(\d{4})-(\d{2})/.exec(key);
  return match ? `${MONTHS[Number(match[2]) - 1]} ${match[1].slice(2)}` : key;
};

/** The chart a tool result makes: months of a financial result, or a turnover grouped by month or by names. */
const chartOf = (name: string, args: Record<string, unknown> | undefined, result: unknown): ChartSpec | null => {
  const data = result as Record<string, unknown> | null;
  if (!data || typeof data !== "object") return null;
  if (name === "financial_result" && Array.isArray(data.months) && data.months.length > 1) {
    const months = data.months as { month: string; revenue: number; netProfit: number }[];
    return {
      type: "line",
      title: "Tushum va sof foyda",
      labels: months.map((m) => monthLabel(m.month)),
      series: [
        { name: "Tushum", data: months.map((m) => m.revenue) },
        { name: "Sof foyda", data: months.map((m) => m.netProfit) },
      ],
    };
  }
  if (name === "ledger_turnover" && Array.isArray(data.groups) && data.groups.length > 1) {
    const groups = data.groups as { key: string; name: string; debit: number; credit: number; net: number }[];
    const byTime = args?.group_by === "month" || args?.group_by === "day";
    if (!byTime && groups.length > 15) return null;
    const side = args?.side === "credit" ? "credit" : args?.side === "debit" ? "debit" : null;
    const account = String(args?.account ?? "");
    return {
      type: byTime ? "line" : "bar",
      title: `${account} ${side === "credit" ? "kredit" : side === "debit" ? "debet" : ""} aylanmasi`.trim(),
      labels: groups.map((g) => (args?.group_by === "month" ? monthLabel(g.key) : g.name || g.key)),
      series: side
        ? [{ name: side === "credit" ? "Kredit" : "Debet", data: groups.map((g) => (side === "credit" ? g.credit : g.debit)) }]
        : [
            { name: "Debet", data: groups.map((g) => g.debit) },
            { name: "Kredit", data: groups.map((g) => g.credit) },
          ],
    };
  }
  return null;
};

type ToolPart = Extract<Part, { kind: "tool" }>;

interface Turn {
  role: "user" | "assistant";
  text: string;
  parts: Part[];
  at?: number;
  elapsedMs?: number;
  usage?: Usage;
  rating?: "up" | "down";
}

interface Conversation {
  id: string;
  title: string;
  updatedAt: number;
  turns: Turn[];
}

const apiBase = import.meta.env.VITE_API_BASE_URL_PATH + "/api";
const MAX_CONVERSATIONS = 30;
const MAX_TURNS = 40;

/**
 * What the model is told about an earlier answer: its text and, briefly, the tools it called with what they
 * found — so «and the creditors?» or «that period» are understood without asking again.
 */
const turnContent = (turn: Turn): string => {
  if (turn.role === "user") return turn.text;
  const tools = turn.parts
    .filter((part): part is ToolPart => part.kind === "tool")
    .map((part) => `- ${part.name}(${argsText(part.args)}) → ${part.summary ?? ""}`);
  return tools.length ? `${turn.text}\n\n[Shu javob uchun chaqirilgan vositalar:\n${tools.join("\n")}]` : turn.text;
};

const storageKey = (userId: number, organizationId: number) => `ai-chats:${userId}:${organizationId}`;

/** The conversations kept in this browser for one user and organization (without the tools' raw results). */
const loadConversations = (key: string): Conversation[] => {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]") as Conversation[];
    if (!Array.isArray(list)) return [];
    // a tool still running when the page was left will not finish now
    return list.map((conversation) => ({
      ...conversation,
      turns: conversation.turns.map((turn) => ({
        ...turn,
        parts: turn.parts.map((part) => (part.kind === "tool" && part.ok === undefined ? { ...part, ok: false, summary: "—" } : part)),
      })),
    }));
  } catch {
    return [];
  }
};

const saveConversations = (key: string, list: Conversation[]) => {
  try {
    const slim = list
      .filter((conversation) => conversation.turns.length > 0)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_CONVERSATIONS)
      .map((conversation) => ({
        ...conversation,
        turns: conversation.turns.slice(-MAX_TURNS).map((turn) => ({
          ...turn,
          parts: turn.parts.map((part) => (part.kind === "tool" ? { ...part, result: undefined } : part)),
        })),
      }));
    localStorage.setItem(key, JSON.stringify(slim));
  } catch {
    // storage full: the conversation still works, it is only not kept
  }
};

/** The same headers the program's requests carry: the token, the organization and the language. */
const requestHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    const login = JSON.parse(localStorage.getItem("login") ?? "null") as { token?: string; user?: { organizationId?: number } } | null;
    if (login?.token) headers.Authorization = `Bearer ${login.token}`;
    const org = JSON.parse(localStorage.getItem("org") ?? "null") as { id?: number } | null;
    const orgId = org?.id ?? login?.user?.organizationId;
    if (orgId) headers["X-OrganizationId"] = String(orgId);
  } catch {
    // no session: the server answers 401
  }
  headers["X-Language"] = localStorage.getItem("lang") ?? "uz";
  return headers;
};

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const timeOf = (at?: number) => (at ? new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "");

const BotAvatar = ({ size = "size-8" }: { size?: string }) => (
  <div className={`${size} flex shrink-0 items-center justify-center rounded-[10px] border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900 dark:bg-blue-950`}>
    <Sparkles className="size-[58%]" />
  </div>
);

const seconds = (ms: number) => `${(ms / 1000).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} s`;
const dateText = (value: unknown) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10).split("-").reverse().join(".") : String(value);

/** What a tool call was about, in the user's words: «5110 schyot · kredit · 01.01.2026 – 18.12.2026». */
const describeArgs = (args?: Record<string, unknown>): string => {
  if (!args) return "";
  const out: string[] = [];
  const account = args.account ?? args.account_prefix ?? args.accounts;
  if (account) out.push(`${account} schyot`);
  if (args.side === "debit") out.push("debet");
  if (args.side === "credit") out.push("kredit");
  if (typeof args.query === "string" && args.query) out.push(`«${args.query}»`);
  if (typeof args.counterparty === "string" && args.counterparty) out.push(`«${args.counterparty}»`);
  if (typeof args.group_by === "string") out.push(`${args.group_by} kesimida`);
  if (args.date_from || args.date_to) out.push(`${args.date_from ? dateText(args.date_from) : "…"} – ${args.date_to ? dateText(args.date_to) : "bugun"}`);
  else if (args.date) out.push(dateText(args.date));
  if (typeof args.expression === "string") out.push(args.expression);
  if (typeof args.name === "string" && out.length === 0) out.push(args.name);
  return out.join(" · ");
};

/** ① Nothing has come back yet: the question is being worked out. */
function AnalyzingState() {
  const { t } = useTranslation();
  return (
    <div className="rounded-2xl border border-border bg-primary-bg px-6 py-8 text-center">
      <div className="relative mx-auto mb-4 flex size-20 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full border border-blue-200 opacity-60" />
        <div className="absolute inset-2 rounded-full border border-blue-300" />
        <div className="flex size-12 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950">
          <Sparkles className="size-6 animate-pulse text-blue-600" />
        </div>
      </div>
      <div className="mb-4 font-semibold">{t("aiChat.analyzing")}</div>
      <div className="space-y-2">
        {[85, 60, 40].map((width) => (
          <div key={width} className="flex items-center gap-2">
            <div className="size-3 rounded-full bg-blue-100 dark:bg-blue-900" />
            <div className="h-2.5 animate-pulse rounded-full bg-blue-100 dark:bg-blue-900" style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** ② The steps the agent took — an activity panel: each tool with what it read and how long it took. */
function StepsCard({ parts, live }: { parts: Part[]; live: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const [details, setDetails] = useState(false);
  const tools = parts.filter((part): part is ToolPart => part.kind === "tool");
  const thinking = parts.filter((part): part is Extract<Part, { kind: "thinking" }> => part.kind === "thinking");
  const toolRunning = live && tools.some((tool) => tool.ok === undefined);
  const analysing = live && !toolRunning && !parts.some((part) => part.kind === "text");
  const running = toolRunning || analysing;
  const failed = tools.filter((tool) => tool.ok === false).length;
  const starts = tools.map((tool) => tool.startedAt ?? 0).filter(Boolean);
  const ends = tools.map((tool) => tool.endedAt ?? 0).filter(Boolean);
  const total = starts.length && ends.length ? Math.max(...ends) - Math.min(...starts) : 0;

  // once the answer is written the panel folds away, as a finished checklist
  useEffect(() => {
    if (!live) setOpen(false);
  }, [live]);

  if (tools.length === 0 && thinking.length === 0) return null;
  const headerIcon = running ? (
    <Database className="size-4 shrink-0 animate-pulse text-blue-600" />
  ) : failed ? (
    <XCircle className="size-4 shrink-0 text-red-500" />
  ) : (
    <motion.div initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] border-green-500 text-green-500">
      <Check className="size-2.5" strokeWidth={3.5} />
    </motion.div>
  );
  const headerText = toolRunning
    ? t("aiChat.working")
    : analysing
      ? t("aiChat.analysingReports")
      : tools.length === 0
        ? t("aiChat.thoughtShort")
        : failed
          ? t("aiChat.stepsFailed", { count: tools.length, failed })
          : t("aiChat.stepsDone", { count: tools.length });

  return (
    <div className="mb-3 overflow-hidden rounded-xl border border-border bg-secondary/40">
      <button type="button" className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13px]" onClick={() => setOpen(!open)}>
        {headerIcon}
        <span className="flex-1 font-semibold">{headerText}</span>
        <span className="text-[11px] text-secondary-text">{running ? t("aiChat.inProgress") : total ? seconds(total) : ""}</span>
        <ChevronDown className={`size-4 text-secondary-text transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && (
        <div className="border-t border-border px-3 pt-1 pb-2">
          {tools.map((tool, index) => (
            <div key={tool.id} className="relative flex items-start gap-2.5 py-2">
              {index < tools.length - 1 && <div className="absolute top-8 bottom-[-6px] left-[10px] w-px bg-border" />}
              <div
                className={`flex size-[21px] shrink-0 items-center justify-center rounded-full ${
                  tool.ok === undefined
                    ? "bg-blue-50 text-blue-600 dark:bg-blue-950"
                    : tool.ok
                      ? "bg-green-50 text-green-600 dark:bg-green-950"
                      : "bg-red-50 text-red-500 dark:bg-red-950"
                }`}
              >
                {tool.ok === undefined ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : tool.ok ? (
                  <motion.span initial={{ scale: 0.3 }} animate={{ scale: 1 }}>
                    <Check className="size-3" strokeWidth={3} />
                  </motion.span>
                ) : (
                  <X className="size-3" strokeWidth={3} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className={`text-[13px] font-semibold ${tool.ok === undefined ? "text-blue-600" : ""}`}>{tool.title}</div>
                <div className="truncate text-[11px] text-secondary-text">
                  {[describeArgs(tool.args), tool.ok !== undefined ? tool.summary : ""].filter(Boolean).join(" — ")}
                </div>
              </div>
              <div className="shrink-0 pt-0.5 text-[11px] text-secondary-text">
                {tool.endedAt && tool.startedAt ? seconds(tool.endedAt - tool.startedAt) : tool.ok === undefined ? "…" : ""}
              </div>
            </div>
          ))}
          {analysing && (
            <div className="flex items-center gap-2.5 py-2 text-[13px] text-blue-600">
              <Loader2 className="size-[21px] animate-spin p-1" /> {t("aiChat.analysingReports")}
            </div>
          )}
          <button
            type="button"
            className="mt-1 flex items-center gap-1 text-[11px] text-secondary-text hover:text-primary-text"
            onClick={() => setDetails(!details)}
          >
            {t("aiChat.details")}
            <ChevronDown className={`size-3 transition-transform ${details ? "rotate-180" : ""}`} />
          </button>
          {details && (
            <div className="mt-2 space-y-2 text-xs">
              {thinking.length > 0 && (
                <div className="border-l-2 border-orange-300 pl-2 whitespace-pre-wrap text-secondary-text italic">
                  {thinking.map((part) => part.text).join("\n")}
                </div>
              )}
              {tools.map((tool) => (
                <div key={tool.id} className="rounded-lg border border-border bg-primary-bg p-2 font-mono">
                  <div className="font-semibold">
                    {tool.name}({argsText(tool.args)})
                  </div>
                  {tool.result !== undefined && (
                    <pre className="mt-1 max-h-48 overflow-auto text-[11px]">{JSON.stringify(tool.result, null, 2)}</pre>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** ③ The answer could not come: what happened and a retry. */
function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-2xl border border-border bg-primary-bg px-6 py-7 text-center">
      <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950">
        <AlertTriangle className="size-7 text-orange-500" />
      </div>
      <div className="font-semibold">{t("aiChat.errorTitle")}</div>
      <div className="mt-1 mb-4 text-xs text-secondary-text">{text}</div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <RefreshCw className="size-4" /> {t("aiChat.retry")}
        </button>
      )}
    </div>
  );
}

/** The written answer, with the reports it rests on and the actions under it. */
function AnswerCard({
  turn,
  live,
  onRegenerate,
  onRate,
  onOpenPage,
}: {
  turn: Turn;
  live: boolean;
  onRegenerate?: () => void;
  onRate: (rating: "up" | "down") => void;
  onOpenPage: () => void;
}) {
  const { t, i18n } = useTranslation();
  const text = turn.parts.filter((part) => part.kind === "text").map((part) => (part as { text: string }).text).join("");
  const sources = Array.from(
    new Set(turn.parts.filter((part): part is ToolPart => part.kind === "tool" && part.ok === true).map((part) => part.title)),
  );
  const charts = turn.parts
    .filter((part): part is ToolPart => part.kind === "tool" && !!part.chart)
    .map((part) => part.chart as ChartSpec);
  const findings = turn.parts
    .filter((part): part is ToolPart => part.kind === "tool" && !!part.findings)
    .map((part) => part.findings as Finding[]);
  const balances = turn.parts
    .filter((part): part is ToolPart => part.kind === "tool" && !!part.balances)
    .map((part) => part.balances as Balance[])
    .slice(-1);
  const lists = turn.parts
    .filter((part): part is ToolPart => part.kind === "tool" && !!part.list)
    .map((part) => part.list as DataList)
    .slice(-2);
  const expenses = turn.parts
    .filter((part): part is ToolPart => part.kind === "tool" && !!part.expenses)
    .map((part) => part.expenses as Expense[])
    .slice(-1);
  const payroll = turn.parts
    .filter((part): part is ToolPart => part.kind === "tool" && !!part.payroll)
    .map((part) => part.payroll as Payroll)
    .slice(-1);
  // the last call's list: a model asking twice shows it once
  const benefits = turn.parts
    .filter((part): part is ToolPart => part.kind === "tool" && !!part.benefits)
    .map((part) => part.benefits as Benefit[])
    .slice(-1);
  const check = turn.parts.find((part): part is Extract<Part, { kind: "check" }> => part.kind === "check");
  const pageMap = usePageMap();
  const found = turn.parts.filter((part): part is ToolPart => part.kind === "tool" && !!part.pages).at(-1)?.pages;
  const foundPages = pagesByHref(pageMap, found?.paths ?? []);
  const said = text.toLowerCase();
  const named = found?.exact ? foundPages : foundPages.filter((page) => said.includes(t(page.trail[page.trail.length - 1].titleKey).toLowerCase()));
  // nothing named surely: the nearest three
  const pages = named.length > 0 ? named : foundPages.slice(0, 3);
  if (!text) return null;
  const copy = () => {
    void navigator.clipboard.writeText([text, ...pages.map((page) => `${trailText(page, t)}\n${window.location.origin}${page.href}`)].join("\n"));
    toast.success(t("aiChat.copied"));
  };
  return (
    <div>
      <Markdown
        text={cleanAnswer(
          // the program's own table stands for these figures: the model's KPI retelling of them (often padded) is not shown
          !live && (expenses.length > 0 || payroll.length > 0 || balances.length > 0 || lists.length > 0) ? text.replace(/```\s*kpi[\s\S]*?```/gi, "").trim() : text,
          i18n.language,
        )}
        done={!live}
      />
      {live && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-blue-500 align-middle" />}
      {!live && !/```\s*chart/i.test(text) && charts.map((chart, index) => (
        <AiBlock key={index} kind="chart" body={JSON.stringify(chart)} />
      ))}
      {!live &&
        findings.map((list, index) => (
          <div key={`f${index}`} className="my-2 rounded-xl border border-border bg-primary-bg p-3">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <AlertTriangle className="size-4 text-amber-500" />
              {t("aiChat.findingsTitle", { count: list.length })}
            </div>
            {list.length === 0 ? (
              <div className="text-sm text-green-600">{t("aiChat.findingsNone")}</div>
            ) : (
              <ul className="space-y-1.5">
                {list.map((item, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <span
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${/error|critical/i.test(item.severity ?? "") ? "bg-red-500" : "bg-amber-400"}`}
                    />
                    <span>
                      <span className="font-medium">{item.title}</span>
                      {item.body && <span className="block text-xs text-secondary-text">{item.body}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      {!live &&
        benefits.map((list, index) => (
          <div key={`b${index}`} className="my-2 rounded-xl border border-border bg-primary-bg p-3">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <BadgePercent className="size-4 text-primary" />
              {t("aiChat.benefitsTitle", { count: list.length })}
            </div>
            <ul className="space-y-2">
              {list.map((item, i) => (
                <li key={i} className="text-sm">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{item.title}</span>
                    {item.taken ? (
                      <Tag color="green">{t("aiChat.benefitTaken")}</Tag>
                    ) : item.applies ? (
                      <Tag color="blue">{t("aiChat.benefitApplies")}</Tag>
                    ) : null}
                    {item.active === false && <Tag color="orange">{t("aiChat.benefitUnverified")}</Tag>}
                  </div>
                  <div className="text-xs text-secondary-text">
                    {item.legalBasis}
                    {item.validTo ? ` · ${t("aiChat.benefitValidTo", { date: item.validTo })}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      {!live && <PageLinks pages={pages} onOpen={onOpenPage} />}
      {!live &&
        balances.map((list, index) => (
          <div key={`d${index}`} className="my-2 overflow-hidden rounded-xl border border-border bg-primary-bg">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm font-semibold">
              <Users className="size-4 text-primary" />
              {t("aiChat.balancesTitle")}
            </div>
            <table className="w-full text-sm">
              <tbody>
                {list.map((row, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td className="px-3 py-1.5">
                      {row.counterparty}
                      <span className="ml-1.5 text-xs text-secondary-text">{row.account}</span>
                    </td>
                    <td className={`px-3 py-1.5 text-right whitespace-nowrap tabular-nums ${row.closing < 0 ? "text-red-600" : ""}`}>
                      {money(Math.abs(row.closing))}
                      <span className="ml-1 text-xs text-secondary-text">
                        {row.closing >= 0 ? t("aiChat.balanceOwedToUs") : t("aiChat.balanceWeOwe")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {!live &&
        lists.map((list, index) => (
          <div key={`l${index}`} className="my-2 overflow-hidden rounded-xl border border-border bg-primary-bg">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm font-semibold">
              <FileText className="size-4 text-primary" />
              {t(list.titleKey)}
              <span className="ml-auto text-xs font-normal text-secondary-text">{list.total}</span>
            </div>
            <table className="w-full text-sm">
              <tbody>
                {list.rows.map((row, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td className="px-3 py-1.5">
                      {row.label}
                      {row.hint && <div className="text-xs text-secondary-text">{row.hint}</div>}
                    </td>
                    <td className={`px-3 py-1.5 text-right whitespace-nowrap tabular-nums ${row.negative ? "text-red-600" : ""}`}>
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {list.total > list.rows.length && (
              <div className="border-t border-border px-3 py-1.5 text-xs text-secondary-text">
                {t("aiChat.listMore", { count: list.total - list.rows.length })}
              </div>
            )}
          </div>
        ))}
      {!live &&
        payroll.map((row, index) => (
          <div key={`p${index}`} className="my-2 overflow-hidden rounded-xl border border-border bg-primary-bg">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm font-semibold">
              <Users className="size-4 text-primary" />
              {t("aiChat.payrollTitle")}
            </div>
            <table className="w-full text-sm">
              <tbody>
                {(
                  [
                    ["payrollAccrued", row.accrued],
                    ["payrollPaid", row.paid],
                    ["payrollWithheld", row.taxesWithheld],
                    ["payrollOther", row.otherDeductions ?? 0],
                    ["payrollSocial", row.socialTax],
                    ["payrollDebtStart", row.debtAtStart ?? 0],
                    ["payrollDebtEnd", row.debtAtEnd],
                  ] as const
                )
                  .filter(([key, value]) => value !== 0 || key === "payrollAccrued" || key === "payrollDebtEnd")
                  .map(([key, value]) => (
                    <tr key={key} className="border-b border-border last:border-0">
                      <td className="px-3 py-1.5">{t(`aiChat.${key}`)}</td>
                      <td className="px-3 py-1.5 text-right whitespace-nowrap tabular-nums">{money(value)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {row.debtMeaning && <div className="border-t border-border px-3 py-1.5 text-xs text-secondary-text">{row.debtMeaning}</div>}
          </div>
        ))}
      {!live &&
        expenses.map((list, index) => (
          <div key={`e${index}`} className="my-2 overflow-hidden rounded-xl border border-border bg-primary-bg">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm font-semibold">
              <Receipt className="size-4 text-primary" />
              {t("aiChat.expensesTitle")}
            </div>
            <table className="w-full text-sm">
              <tbody>
                {list.map((row) => (
                  <tr key={row.account} className="border-b border-border last:border-0">
                    <td className="w-6 px-3 py-1.5 text-secondary-text tabular-nums">{row.rank}</td>
                    <td className="py-1.5 pr-3">
                      {row.name ?? row.account}
                      <span className="ml-1.5 text-xs text-secondary-text">{row.account}</span>
                    </td>
                    <td className="px-3 py-1.5 text-right whitespace-nowrap tabular-nums">{money(row.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {!live && check && (
        <div className="my-2 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div>
            <div className="font-semibold">{t("aiChat.unverifiedTitle")}</div>
            <div className="opacity-80">{t("aiChat.unverified", { figures: check.text })}</div>
          </div>
        </div>
      )}
      {!live && sources.length > 0 && (
        <div className="mt-3 rounded-xl border border-border bg-primary-bg px-3 py-2">
          <div className="mb-1 text-[11px] font-semibold text-secondary-text uppercase">{t("aiChat.sources")}</div>
          {sources.map((source) => (
            <div key={source} className="flex items-center gap-2 py-0.5 text-xs">
              <FileText className="size-3.5 text-blue-600" /> {source}
            </div>
          ))}
        </div>
      )}
      {!live && (
        <div className="mt-2 flex items-center gap-4 pt-1 text-xs text-secondary-text">
          <button type="button" className="flex items-center gap-1.5 hover:text-primary-text" onClick={copy}>
            <Copy className="size-3.5" /> {t("aiChat.copy")}
          </button>
          {onRegenerate && (
            <button type="button" className="flex items-center gap-1.5 hover:text-primary-text" onClick={onRegenerate}>
              <RefreshCw className="size-3.5" /> {t("aiChat.regenerate")}
            </button>
          )}
          {turn.elapsedMs !== undefined && <span>· {(turn.elapsedMs / 1000).toFixed(1)} s</span>}
          {turn.usage && (
            <Tooltip
              title={`${turn.usage.model} · ${turn.usage.steps} qadam · kirish ${turn.usage.promptTokens} token (${turn.usage.promptPerSecond} t/s) · chiqish ${turn.usage.outputTokens} token${turn.usage.loadSeconds ? ` · yuklash ${turn.usage.loadSeconds} s` : ""}`}
            >
              <span className="cursor-help">
                · {turn.usage.outputPerSecond} t/s · {turn.usage.outputTokens} token
              </span>
            </Tooltip>
          )}
          <div className="ml-auto flex items-center gap-2">
            <button type="button" aria-label="+" onClick={() => onRate("up")}>
              <ThumbsUp className={`size-4 ${turn.rating === "up" ? "fill-blue-100 text-blue-600" : "hover:text-primary-text"}`} />
            </button>
            <button type="button" aria-label="-" onClick={() => onRate("down")}>
              <ThumbsDown className={`size-4 ${turn.rating === "down" ? "fill-red-100 text-red-500" : "hover:text-primary-text"}`} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The AI assistant (on every page when the platform has a model): the user asks in words, the agent reads
 * the organization's data with its tools and answers. While it works the chat shows its state as Claude
 * Code does — analysing, each tool call with its result, the answer — and keeps the conversations.
 */
export default function AiChat() {
  const { t } = useTranslation();
  const organizationId = useAppSelector((state) => state.organization.id);
  const organizationName = useAppSelector((state) => state.organization.name);
  const userId = useAppSelector((state) => state.auth.user?.user?.id ?? 0);
  const key = storageKey(userId, organizationId);
  const pageMap = usePageMap();
  const status = useQuery({
    queryKey: ["ai-status"],
    queryFn: () =>
      $axiosPrivate
        .get<{ enabled: boolean; thinking?: { supported: boolean; levels: string[] } }>("ai/status")
        .then((response) => response.data),
    staleTime: 5 * 60_000,
  });
  const [open, setOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  // whose conversations are in the state: until the kept ones are read, the empty list must not be written over them
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [currentId, setCurrentId] = useState<string>(newId);
  const [input, setInput] = useState("");
  // thinking before the answer: «on» / «off», or a level when the model takes one; kept in this browser
  const [think, setThink] = useState<string>(() => localStorage.getItem("ai-think") ?? "on");
  const chooseThink = (value: string) => {
    setThink(value);
    localStorage.setItem("ai-think", value);
  };
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // follows the answer down only while the reader is at the bottom: scrolled up to read, they stay where they are
  const stickRef = useRef(true);
  const [atBottom, setAtBottom] = useState(true);
  const toBottom = (smooth = false) => {
    stickRef.current = true;
    setAtBottom(true);
    const box = scrollRef.current;
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };
  const lastTopRef = useRef(0);
  // when the reader last touched the list (wheel, finger, scrollbar, keys): only their moves change following
  const gestureRef = useRef(0);
  const gesture = () => {
    gestureRef.current = Date.now();
  };
  const unstick = () => {
    stickRef.current = false;
    setAtBottom(false);
  };
  // any move up, even a pixel, lets go of the bottom; only coming back to the very end takes hold again.
  // (the program only ever scrolls down, so a smaller scrollTop is always the reader's own)
  const onScroll = () => {
    const box = scrollRef.current;
    if (!box) return;
    const top = box.scrollTop;
    const gap = box.scrollHeight - top - box.clientHeight;
    // a reader's own move down to the very end takes hold again; content shrinking under the view does not
    if (top < lastTopRef.current - 1) {
      if (Date.now() - gestureRef.current < 400) unstick();
    } else if (gap <= 32 && top > lastTopRef.current && Date.now() - gestureRef.current < 400) {
      stickRef.current = true;
      setAtBottom(true);
    }
    lastTopRef.current = top;
  };

  const current = conversations.find((conversation) => conversation.id === currentId);
  const turns = useMemo(() => current?.turns ?? [], [current]);

  // each organization has its own conversations, kept in this browser
  useEffect(() => {
    abortRef.current?.abort();
    setConversations(loadConversations(key));
    setLoadedKey(key);
    setCurrentId(newId());
  }, [key]);

  useEffect(() => {
    if (!busy && loadedKey === key) saveConversations(key, conversations);
  }, [key, loadedKey, conversations, busy]);

  useEffect(() => {
    if (stickRef.current) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  // opening the chat or another conversation starts at its end
  useEffect(() => {
    if (open) requestAnimationFrame(() => toBottom());
  }, [open, currentId]);

  if (!status.data?.enabled) return null;

  const thinking = status.data.thinking;
  const thinkOptions = !thinking?.supported
    ? []
    : thinking.levels.length
      ? [{ value: "off", label: t("aiChat.thinkOff") }, ...thinking.levels.map((level) => ({ value: level, label: t(`aiChat.think_${level}`) }))]
      : [
          { value: "on", label: t("aiChat.thinkOn") },
          { value: "off", label: t("aiChat.thinkOff") },
        ];
  const thinkNow = thinkOptions.find((option) => option.value === think) ?? thinkOptions[0];

  const setTurns = (id: string, change: (turns: Turn[]) => Turn[]) =>
    setConversations((list) => {
      const found = list.find((conversation) => conversation.id === id);
      const turnsNow = change(found?.turns ?? []);
      const title = found?.title || turnsNow.find((turn) => turn.role === "user")?.text.slice(0, 60) || "";
      const next: Conversation = { id, title, updatedAt: Date.now(), turns: turnsNow };
      return found ? list.map((conversation) => (conversation.id === id ? next : conversation)) : [next, ...list];
    });

  const apply = (id: string, event: AgentEvent) =>
    setTurns(id, (list) => {
      const turn = list[list.length - 1];
      if (!turn) return list;
      const parts = [...turn.parts];
      const last = parts[parts.length - 1];
      const closeThinking = () => {
        if (last?.kind === "thinking" && !last.endedAt) parts[parts.length - 1] = { ...last, endedAt: Date.now() };
      };
      let next: Turn = turn;
      switch (event.type) {
        case "thinking":
          if (last?.kind === "thinking" && !last.endedAt) parts[parts.length - 1] = { ...last, text: last.text + (event.text ?? "") };
          else parts.push({ kind: "thinking", text: event.text ?? "", startedAt: Date.now() });
          next = { ...turn, parts };
          break;
        case "text":
          closeThinking();
          if (last?.kind === "text") parts[parts.length - 1] = { ...last, text: last.text + (event.text ?? "") };
          else parts.push({ kind: "text", text: event.text ?? "" });
          next = { ...turn, parts, text: turn.text + (event.text ?? "") };
          break;
        case "tool_start":
          closeThinking();
          parts.push({
            kind: "tool",
            id: event.id ?? newId(),
            title: event.title ?? event.name ?? "",
            name: event.name ?? "",
            args: event.args,
            startedAt: Date.now(),
          });
          next = { ...turn, parts };
          break;
        case "tool_end":
          next = {
            ...turn,
            parts: parts.map((part) =>
              part.kind === "tool" && part.id === event.id
                ? {
                    ...part,
                    ok: event.ok,
                    summary: event.summary,
                    result: event.result,
                    endedAt: Date.now(),
                    chart: event.ok ? chartOf(part.name, part.args, event.result) : null,
                    findings: event.ok ? findingsOf(part.name, event.result) : null,
                    benefits: event.ok ? benefitsOf(part.name, event.result) : null,
                    balances: event.ok ? balancesOf(part.name, event.result) : null,
                    list: event.ok ? listOf(part.name, event.result) : null,
                    pages: event.ok ? pagesOf(part.name, event.result) : null,
                    expenses: event.ok ? expensesOf(part.name, event.result, list.at(-2)?.text ?? "") : null,
                    payroll: event.ok ? payrollOf(part.name, event.result) : null,
                  }
                : part,
            ),
          };
          break;
        case "retract": {
          // the answer had a sum no tool returned: it is written again — the first text goes
          const kept = parts.filter((part) => part.kind !== "text");
          parts.length = 0;
          parts.push(...kept);
          next = { ...turn, parts, text: "" };
          break;
        }
        case "check":
          parts.push({ kind: "check", text: event.text ?? "" });
          next = { ...turn, parts };
          break;
        case "error":
          closeThinking();
          parts.push({ kind: "error", text: event.text ?? t("aiChat.failed") });
          next = { ...turn, parts };
          break;
        case "done":
          closeThinking();
          next = { ...turn, parts, elapsedMs: event.elapsedMs, usage: event.usage };
          break;
      }
      return [...list.slice(0, -1), next];
    });

  /** Asks the question: the history up to it goes along, the answer streams into a new assistant turn. */
  const ask = async (question: string, before: Turn[]) => {
    if (!question.trim() || busy) return;
    const id = currentId;
    const history = [...before.map((turn) => ({ role: turn.role, content: turnContent(turn) })), { role: "user", content: question }];
    setTurns(id, () => [
      ...before,
      { role: "user", text: question, parts: [], at: Date.now() },
      { role: "assistant", text: "", parts: [], at: Date.now() },
    ]);
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch(`${apiBase}/ai/chat`, {
        method: "POST",
        headers: requestHeaders(),
        body: JSON.stringify({ messages: history, think: thinkOptions.length ? think : undefined, pages: pagesForAssistant(pageMap, t) }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        apply(id, { type: "error", text: `${t("aiChat.failed")} (${response.status})` });
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";
        for (const chunk of chunks) {
          const data = chunk.replace(/^data: ?/, "").trim();
          if (data) apply(id, JSON.parse(data) as AgentEvent);
        }
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") apply(id, { type: "error", text: t("aiChat.failed") });
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const send = () => {
    const question = input.trim();
    if (!question || busy) return;
    setInput("");
    // one's own question is followed down, wherever one had scrolled
    toBottom();
    void ask(question, turns);
  };

  /** Asks the question of the answer at index again (retry, regenerate). */
  const reask = (index: number) => {
    const question = turns[index - 1];
    if (question?.role !== "user" || busy) return;
    void ask(question.text, turns.slice(0, index - 1));
  };

  const stop = () => {
    abortRef.current?.abort();
    apply(currentId, { type: "error", text: t("aiChat.stopped") });
  };

  const rate = (index: number, rating: "up" | "down") =>
    setTurns(currentId, (list) => list.map((turn, i) => (i === index ? { ...turn, rating: turn.rating === rating ? undefined : rating } : turn)));

  const startNew = () => {
    if (busy) abortRef.current?.abort();
    setCurrentId(newId());
    setShowHistory(false);
  };

  const remove = (id: string) => {
    setConversations((list) => list.filter((conversation) => conversation.id !== id));
    if (id === currentId) setCurrentId(newId());
  };

  const lastIndex = turns.length - 1;
  const history = conversations.filter((conversation) => conversation.turns.length > 0).sort((a, b) => b.updatedAt - a.updatedAt);

  const panel = (
    <div className="fixed inset-0 z-[1000] flex justify-end">
      <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" onClick={() => setOpen(false)} />
      <div className="relative flex w-full flex-col overflow-hidden bg-primary-bg shadow-2xl sm:m-3 sm:max-w-[520px] sm:rounded-2xl sm:border sm:border-border">
        {/* header */}
        <div className="flex items-center gap-3 border-b border-border bg-primary-bg px-5 py-3.5">
          <BotAvatar size="size-10" />
          <div className="flex-1">
            <div className="text-lg leading-tight font-semibold">{t("aiChat.title")}</div>
            <div className="flex items-center gap-1.5 text-xs text-secondary-text">
              <span className="size-2 rounded-full bg-green-500" /> {t("aiChat.online")}
            </div>
          </div>
          <Tooltip title={t("aiChat.history")}>
            <button
              type="button"
              className={`rounded-lg p-2 hover:bg-secondary ${showHistory ? "bg-secondary text-blue-600" : ""}`}
              onClick={() => setShowHistory(!showHistory)}
            >
              <History className="size-5" />
            </button>
          </Tooltip>
          <Tooltip title={t("aiChat.newChat")}>
            <button type="button" className="rounded-lg p-2 hover:bg-secondary" onClick={startNew}>
              <SquarePen className="size-5" />
            </button>
          </Tooltip>
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                { key: "clear", label: t("aiChat.clear"), icon: <Trash2 className="size-4" />, disabled: busy || turns.length === 0, danger: true },
              ],
              onClick: ({ key: action }) => {
                if (action === "clear") remove(currentId);
              },
            }}
          >
            <button type="button" className="rounded-lg p-2 hover:bg-secondary">
              <MoreVertical className="size-5" />
            </button>
          </Dropdown>
          <button type="button" className="rounded-lg p-2 hover:bg-secondary" onClick={() => setOpen(false)} aria-label={t("aiChat.close")}>
            <X className="size-5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 border-b border-border px-5 py-1.5 text-[11px] text-secondary-text">
          <Database className="size-3.5" /> {t("aiChat.context", { name: organizationName || "—" })}
        </div>

        {showHistory ? (
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
            {history.length === 0 && <div className="p-4 text-center text-sm text-secondary-text">{t("aiChat.noHistory")}</div>}
            {history.map((conversation) => (
              <div
                key={conversation.id}
                className={`group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-primary-bg ${conversation.id === currentId ? "bg-primary-bg" : ""}`}
                onClick={() => {
                  setCurrentId(conversation.id);
                  setShowHistory(false);
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{conversation.title || "—"}</div>
                  <div className="text-xs text-secondary-text">
                    {new Date(conversation.updatedAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })} ·{" "}
                    {t("aiChat.questions", { count: conversation.turns.filter((turn) => turn.role === "user").length })}
                  </div>
                </div>
                <Popconfirm title={t("aiChat.deleteConfirm")} onConfirm={() => remove(conversation.id)}>
                  <button
                    type="button"
                    className="rounded p-1 text-secondary-text opacity-0 group-hover:opacity-100 hover:text-red-500"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </Popconfirm>
              </div>
            ))}
          </div>
        ) : (
          <div className="relative min-h-0 flex-1">
          <div
            ref={scrollRef}
            onScroll={onScroll}
            onWheel={(event) => {
              gesture();
              const box = scrollRef.current;
              // a list too short to scroll has nothing to let go of
              if (event.deltaY < 0 && box && box.scrollHeight > box.clientHeight + 4) unstick();
            }}
            onTouchMove={() => {
              gesture();
              unstick();
            }}
            onPointerDown={gesture}
            onPointerMove={(event) => {
              if (event.buttons) gesture();
            }}
            onKeyDown={gesture}
            className="h-full space-y-5 overflow-y-auto px-5 py-5 [overflow-anchor:none]">
            {turns.length === 0 && (
              <div className="pt-6 text-center">
                <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950">
                  <Sparkles className="size-7 text-blue-600" />
                </div>
                <div className="mb-1 font-semibold">{t("aiChat.welcomeTitle")}</div>
                <div className="mb-5 text-sm text-secondary-text">{t("aiChat.welcome")}</div>
                <div className="space-y-2 text-left">
                  {[t("aiChat.example1"), t("aiChat.example2"), t("aiChat.example3"), t("aiChat.example4")].map((example) => (
                    <button
                      key={example}
                      type="button"
                      className="block w-full rounded-xl border border-border bg-primary-bg px-4 py-2.5 text-sm hover:border-blue-400"
                      onClick={() => void ask(example, turns)}
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {turns.length > 0 && (
              <div className="text-center text-[11px] text-secondary-text">
                {new Date(turns[0].at ?? Date.now()).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })}
              </div>
            )}
            {turns.map((turn, index) => {
              if (turn.role === "user")
                return (
                  <div key={index} className="flex justify-end">
                    <div className="max-w-[85%] rounded-[14px] rounded-br-[4px] bg-blue-50 px-4 py-2.5 dark:bg-blue-950">
                      <div className="flex items-start gap-2.5">
                        <User className="mt-0.5 size-4 shrink-0 text-blue-600" />
                        <div className="text-sm whitespace-pre-wrap">{turn.text}</div>
                      </div>
                      <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-secondary-text">
                        {timeOf(turn.at)} <CheckCheck className="size-3.5 text-blue-500" />
                      </div>
                    </div>
                  </div>
                );
              const live = busy && index === lastIndex;
              const error = turn.parts.find((part): part is Extract<Part, { kind: "error" }> => part.kind === "error");
              const hasText = turn.parts.some((part) => part.kind === "text");
              const hasSteps = turn.parts.some((part) => part.kind === "tool" || part.kind === "thinking");
              return (
                <div key={index} className="flex gap-2.5">
                  <BotAvatar size="size-7" />
                  <div className="min-w-0 flex-1">
                    <div className="mt-1 mb-2 text-xs font-bold">{t("aiChat.title")}</div>
                    {live && !hasSteps && !hasText && <AnalyzingState />}
                    {hasSteps && <StepsCard parts={turn.parts} live={live} />}
                    {hasText && (
                      <AnswerCard
                        turn={turn}
                        live={live}
                        onRegenerate={index === lastIndex && !busy ? () => reask(index) : undefined}
                        onRate={(rating) => rate(index, rating)}
                        onOpenPage={() => setOpen(false)}
                      />
                    )}
                    {error && !live && (
                      <ErrorState text={error.text} onRetry={index === lastIndex && !busy ? () => reask(index) : undefined} />
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
          <AnimatePresence>
            {!atBottom && turns.length > 0 && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 12, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.9 }}
                transition={{ duration: 0.18 }}
                onClick={() => toBottom(true)}
                aria-label={busy ? t("aiChat.toBottomWriting") : t("aiChat.toBottom")}
                title={busy ? t("aiChat.toBottomWriting") : t("aiChat.toBottom")}
                className="absolute bottom-4 left-1/2 z-10 flex size-10 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-white text-text shadow-[0_4px_16px_rgba(0,0,0,0.18)] transition-colors hover:bg-gray-50 dark:bg-neutral-800 dark:hover:bg-neutral-700"
              >
                {busy && (
                  // the answer is still being written below: a ring turning round the arrow
                  <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-blue-500 border-r-blue-500" />
                )}
                <ArrowDown className={`size-5 ${busy ? "text-blue-600" : ""}`} />
                {busy && <span className="absolute -top-0.5 -right-0.5 size-2.5 animate-pulse rounded-full bg-blue-500" />}
              </motion.button>
            )}
          </AnimatePresence>
          </div>
        )}

        {/* composer */}
        <div className="border-t border-border bg-primary-bg px-4 py-3">
          <div className="flex items-end gap-2">
            <Input.TextArea
              className="rounded-xl! py-2.5!"
              autoSize={{ minRows: 1, maxRows: 5 }}
              value={input}
              placeholder={t("aiChat.placeholder")}
              onChange={(event) => setInput(event.target.value)}
              onPressEnter={(event) => {
                if (!event.shiftKey) {
                  event.preventDefault();
                  if (showHistory) setShowHistory(false);
                  send();
                }
              }}
            />
            {busy ? (
              <button
                type="button"
                onClick={stop}
                aria-label={t("aiChat.stop")}
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
              >
                <Square className="size-4 fill-white" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowHistory(false);
                  send();
                }}
                disabled={!input.trim()}
                aria-label={t("aiChat.send")}
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
              >
                <ArrowUp className="size-5" />
              </button>
            )}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-secondary-text">
            {thinkOptions.length > 0 ? (
              <Dropdown
                trigger={["click"]}
                disabled={busy}
                menu={{
                  selectable: true,
                  selectedKeys: thinkNow ? [thinkNow.value] : [],
                  items: thinkOptions.map((option) => ({ key: option.value, label: option.label })),
                  onClick: ({ key: value }) => chooseThink(value),
                }}
              >
                <button
                  type="button"
                  className="flex shrink-0 items-center gap-1 rounded-full border border-border px-2 py-0.5 hover:bg-secondary"
                  title={t("aiChat.thinkHint")}
                >
                  <Brain className={`size-3.5 ${thinkNow?.value === "off" ? "" : "text-blue-600"}`} />
                  {thinkNow?.label}
                  <ChevronDown className="size-3" />
                </button>
              </Dropdown>
            ) : (
              <span />
            )}
            <span className="text-right">{t("aiChat.disclaimer")}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Tooltip title={t("aiChat.open")} placement="left">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed right-5 bottom-5 z-50 flex size-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700"
          aria-label={t("aiChat.open")}
        >
          <Sparkles className="size-5" />
        </button>
      </Tooltip>
      {open && createPortal(panel, document.body)}
    </>
  );
}
