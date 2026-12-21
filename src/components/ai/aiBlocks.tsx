import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, BarChart3, Info, Scale, Wallet } from "lucide-react";
import { motion } from "motion/react";

ChartJS.register(ArcElement, BarElement, CategoryScale, DoughnutController, Filler, Legend, LineElement, LinearScale, PointElement, Tooltip);

/**
 * The answer components the agent can put in its text as a fenced block (```kpi {…}```, ```chart {…}```,
 * ```compare {…}```, ```warning {…}```): a figure becomes a card, a series a chart — not a wall of text.
 * A block that is not valid JSON is shown as it came, so a slip of the model never hides the answer.
 */
export type AiBlockKind = "kpi" | "chart" | "compare" | "warning";
export const AI_BLOCK_KINDS: AiBlockKind[] = ["kpi", "chart", "compare", "warning"];

const PALETTE = ["#1766e9", "#34c77b", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#64748b"];

const num = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/[\s\u00a0]/g, "").replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

/** 4 176 584 691,89 — the way the program shows sums. */
export const money = (value: number) =>
  value.toLocaleString("ru-RU", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).replace(/\u00a0/g, " ");

/** 9,84 mlrd / 475,5 mln — for chart axes and short labels. */
const short = (value: number) => {
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${(value / 1e9).toLocaleString("ru-RU", { maximumFractionDigits: 2 })} mlrd`;
  if (abs >= 1e6) return `${(value / 1e6).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} mln`;
  if (abs >= 1e3) return `${(value / 1e3).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} ming`;
  return value.toLocaleString("ru-RU");
};

const Appear = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className={className}>
    {children}
  </motion.div>
);

interface KpiItem {
  label?: string;
  value?: unknown;
}

/** One figure that answers the question, the period, its parts and a warning when the figure is a problem. */
function KpiCard({ data }: { data: Record<string, unknown> }) {
  const items = (Array.isArray(data.items) ? data.items : []) as KpiItem[];
  // a list with a placeholder 0 on top («Marja % — 0 %»): the list is the answer, the 0 is not shown
  const raw = num(data.value);
  const value = raw === 0 && items.length > 0 ? null : raw;
  const unit = typeof data.unit === "string" ? data.unit : "so'm";
  const warning = typeof data.warning === "string" && data.warning.trim() ? data.warning : null;
  const negative = value !== null && value < 0;
  return (
    <Appear className="my-2 rounded-xl border border-border bg-primary-bg p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-secondary-text">
        <Wallet className="size-4" /> {String(data.title ?? "")}
      </div>
      {value !== null && (
        <div className={`mt-1 text-2xl font-bold tracking-tight ${negative ? "text-red-500" : "text-primary-text"}`}>
          {money(value)} <span className="text-base font-semibold">{unit}</span>
        </div>
      )}
      {typeof data.period === "string" && data.period && <div className="text-xs text-secondary-text">{data.period}</div>}
      {items.length > 0 && (
        <div className="mt-3 space-y-1 border-t border-border pt-2">
          {items.map((item, index) => {
            const itemValue = num(item.value);
            return (
              <div key={index} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-secondary-text">{item.label}</span>
                <span className={`font-medium tabular-nums ${itemValue !== null && itemValue < 0 ? "text-red-500" : ""}`}>
                  {itemValue !== null ? money(itemValue) : String(item.value ?? "")}
                  {itemValue !== null && unit === "%" ? " %" : ""}
                </span>
              </div>
            );
          })}
        </div>
      )}
      {warning && <WarningCard data={{ title: data.warningTitle ?? "", text: warning }} inner />}
    </Appear>
  );
}

/** A problem found in the data: what it is and what to check. */
function WarningCard({ data, inner }: { data: Record<string, unknown>; inner?: boolean }) {
  const level = data.level === "info" ? "info" : data.level === "error" ? "error" : "warning";
  const styles = {
    warning: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200",
    error: "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200",
    info: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200",
  }[level];
  const Icon = level === "info" ? Info : AlertTriangle;
  const title = typeof data.title === "string" ? data.title : "";
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className={`${inner ? "mt-3" : "my-2"} flex gap-2.5 rounded-xl border p-3 text-sm ${styles}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>
        {title && <div className="font-semibold">{title}</div>}
        <div className={title ? "opacity-80" : ""}>{String(data.text ?? "")}</div>
      </div>
    </motion.div>
  );
}

interface Series {
  name?: string;
  data?: unknown[];
}

/** A line (months), bars (products, counterparties) or a donut (the make-up of expenses). */
function ChartCard({ data }: { data: Record<string, unknown> }) {
  const labels = (Array.isArray(data.labels) ? data.labels : []).map(String);
  const series = (Array.isArray(data.series) ? data.series : []) as Series[];
  const type = data.type === "line" || data.type === "donut" ? data.type : "bar";
  const values = series.map((item) => (Array.isArray(item.data) ? item.data : []).map((value) => num(value) ?? 0));
  if (labels.length === 0 || values.length === 0) return null;
  // many or long names (counterparties, products) read better as horizontal bars
  const horizontal = labels.length > 6 || labels.some((label) => label.length > 14);
  const shownLabels = horizontal ? labels.map((label) => (label.length > 24 ? `${label.slice(0, 23)}…` : label)) : labels;

  const tooltip = {
    callbacks: {
      label: (context: { dataset: { label?: string }; parsed: number | { y: number } }) => {
        const raw = typeof context.parsed === "number" ? context.parsed : context.parsed.y;
        return `${context.dataset.label ? `${context.dataset.label}: ` : ""}${money(raw)}`;
      },
    },
  };
  const legend = { display: series.length > 1 || type === "donut", position: "bottom" as const, labels: { boxWidth: 10, font: { size: 11 } } };

  return (
    <Appear className="my-2 rounded-xl border border-border bg-primary-bg p-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-secondary-text">
        <BarChart3 className="size-4" /> {String(data.title ?? "")}
      </div>
      <div className={type === "donut" ? "mx-auto h-56 max-w-[260px]" : "h-56"}>
        {type === "donut" ? (
          <Doughnut
            data={{
              labels,
              datasets: [{ label: series[0]?.name ?? "", data: values[0], backgroundColor: PALETTE, borderWidth: 1 }],
            }}
            options={{ maintainAspectRatio: false, cutout: "62%", plugins: { legend, tooltip: tooltip as never } }}
          />
        ) : type === "line" ? (
          <Line
            data={{
              labels,
              datasets: series.map((item, index) => ({
                label: item.name ?? "",
                data: values[index],
                borderColor: PALETTE[index % PALETTE.length],
                backgroundColor: `${PALETTE[index % PALETTE.length]}22`,
                fill: series.length === 1,
                tension: 0.3,
                pointRadius: 3,
              })),
            }}
            options={{
              maintainAspectRatio: false,
              plugins: { legend, tooltip: tooltip as never },
              scales: { y: { ticks: { callback: (value) => short(Number(value)), font: { size: 10 } } }, x: { ticks: { font: { size: 10 } } } },
            }}
          />
        ) : (
          <Bar
            data={{
              labels: shownLabels,
              datasets: series.map((item, index) => ({
                label: item.name ?? "",
                data: values[index],
                backgroundColor: PALETTE[index % PALETTE.length],
                borderRadius: 4,
              })),
            }}
            options={{
              maintainAspectRatio: false,
              indexAxis: horizontal ? "y" : "x",
              plugins: { legend, tooltip: tooltip as never },
              scales: horizontal
                ? { x: { ticks: { font: { size: 10 }, callback: (value) => short(Number(value)) } }, y: { ticks: { font: { size: 10 } } } }
                : { y: { ticks: { font: { size: 10 }, callback: (value) => short(Number(value)) } }, x: { ticks: { font: { size: 10 } } } },
            }}
          />
        )}
      </div>
    </Appear>
  );
}

/** Two periods (or two figures) side by side with the change between them. */
function CompareCard({ data }: { data: Record<string, unknown> }) {
  const a = (data.a ?? {}) as KpiItem;
  const b = (data.b ?? {}) as KpiItem;
  const av = num(a.value);
  const bv = num(b.value);
  const diff = av !== null && bv !== null ? bv - av : null;
  const percent = diff !== null && av ? (diff / Math.abs(av)) * 100 : null;
  const up = diff !== null && diff >= 0;
  return (
    <Appear className="my-2 rounded-xl border border-border bg-primary-bg p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-secondary-text">
        <Scale className="size-4" /> {String(data.title ?? "")}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[a, b].map((side, index) => {
          const value = num(side.value);
          return (
            <div key={index} className="rounded-lg bg-secondary p-3">
              <div className="text-xs text-secondary-text">{side.label}</div>
              <div className={`mt-0.5 font-bold tabular-nums ${value !== null && value < 0 ? "text-red-500" : ""}`}>
                {value !== null ? short(value) : String(side.value ?? "—")}
              </div>
              {value !== null && <div className="text-[11px] text-secondary-text tabular-nums">{money(value)}</div>}
            </div>
          );
        })}
      </div>
      {diff !== null && (
        <div className={`mt-3 flex items-center gap-1.5 text-sm font-medium ${up ? "text-green-600" : "text-red-500"}`}>
          {up ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
          {up ? "+" : ""}
          {money(diff)}
          {percent !== null && <span className="opacity-80">({up ? "+" : ""}{percent.toFixed(1)}%)</span>}
        </div>
      )}
    </Appear>
  );
}

/**
 * The block's JSON, forgiving the slips a small model makes: keys without quotes, single quotes,
 * a trailing comma, text around the braces.
 */
export const parseBlock = (body: string): Record<string, unknown> | null => {
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  const raw = body.slice(start, end + 1);
  const attempts = [
    raw,
    raw
      .replace(/([{,]\s*)([A-Za-z_][\w]*)\s*:/g, '$1"$2":')
      .replace(/:\s*'([^']*)'/g, ': "$1"')
      .replace(/,\s*([}\]])/g, "$1"),
  ];
  for (const attempt of attempts) {
    try {
      const data = JSON.parse(attempt) as unknown;
      if (data && typeof data === "object" && !Array.isArray(data)) return data as Record<string, unknown>;
    } catch {
      // the next, more forgiving try
    }
  }
  return null;
};

/** Which component a block is, when its fence names none or a wrong one: told by its fields. */
export const blockKind = (fence: string, data: Record<string, unknown>): AiBlockKind | null => {
  if (AI_BLOCK_KINDS.includes(fence as AiBlockKind)) return fence as AiBlockKind;
  if (Array.isArray(data.labels) && Array.isArray(data.series)) return "chart";
  if ("a" in data && "b" in data) return "compare";
  if ("value" in data) return "kpi";
  if ("text" in data && ("level" in data || "title" in data)) return "warning";
  return null;
};

/** Renders one fenced block; null when it does not parse, so the caller shows the raw text. */
export function AiBlock({ kind, body }: { kind: AiBlockKind; body: string }) {
  const parsed = parseBlock(body);
  if (!parsed) return null;
  const data: Record<string, unknown> = { ...parsed };
  if (data.type === undefined && typeof data.chart_type === "string") data.type = data.chart_type;
  switch (kind) {
    case "kpi":
      return <KpiCard data={data} />;
    case "chart":
      return <ChartCard data={data} />;
    case "compare":
      return <CompareCard data={data} />;
    case "warning":
      return <WarningCard data={data} />;
  }
}
