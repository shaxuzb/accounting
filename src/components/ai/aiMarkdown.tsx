import type { ReactNode } from "react";
import { FileBarChart } from "lucide-react";
import { AiBlock, blockKind, parseBlock } from "./aiBlocks";

/** Bold (**…**) and inline code (`…`) — enough markdown for short answers, nothing as HTML. */
export const inline = (line: string): ReactNode[] =>
  line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((piece, index) =>
    piece.startsWith("**") && piece.endsWith("**") ? (
      <strong key={index}>{piece.slice(2, -2)}</strong>
    ) : piece.startsWith("`") && piece.endsWith("`") ? (
      <code key={index} className="rounded bg-secondary px-1 text-[12px]">
        {piece.slice(1, -1)}
      </code>
    ) : (
      <span key={index}>{piece}</span>
    ),
  );

const isTableRow = (line: string) => /^\s*\|.*\|\s*$/.test(line);
const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

/** A markdown table: the first row is the header, the |---| row is skipped. */
const Table = ({ rows }: { rows: string[] }) => {
  const body = rows.filter((row) => !/^\s*\|[\s:|-]+\|\s*$/.test(row)).map(cells);
  const [head, ...rest] = body;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            {head?.map((cell, index) => (
              <th key={index} className="border border-border bg-secondary px-2 py-1 text-left font-semibold">
                {inline(cell)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rest.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, index) => (
                <td key={index} className={`border border-border px-2 py-1 ${/^[-+]?[\d\s,.]+$/.test(cell.replace(/\*/g, "")) ? "text-right whitespace-nowrap" : ""}`}>
                  {inline(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** Groups consecutive table lines so each table renders as one block. */
/** A fenced answer component (```kpi …```); open = its closing fence has not come yet (still streaming). */
interface Fence {
  fence: string;
  body: string[];
  open: boolean;
}

const blocks = (text: string): (string | string[] | Fence)[] => {
  const out: (string | string[] | Fence)[] = [];
  let fence: Fence | null = null;
  for (const line of text.split("\n")) {
    const last = out[out.length - 1];
    if (fence) {
      if (/^\s*```\s*$/.test(line)) {
        fence.open = false;
        fence = null;
      } else fence.body.push(line);
      continue;
    }
    // «```chart {…}» — the small model also writes the JSON on the fence's own line
    const inline = /^\s*```\s*([a-z]+)\s+(\{.*)$/i.exec(line);
    if (inline) {
      const closed = /```\s*$/.test(inline[2]);
      const body = closed ? inline[2].replace(/```\s*$/, "") : inline[2];
      const block: Fence = { fence: inline[1].toLowerCase(), body: [body], open: !closed };
      out.push(block);
      if (!closed) fence = block;
      continue;
    }
    const start = /^\s*```\s*([a-z]*)\s*$/i.exec(line);
    if (start) {
      fence = { fence: start[1].toLowerCase(), body: [], open: true };
      out.push(fence);
      continue;
    }
    if (isTableRow(line)) {
      if (Array.isArray(last)) last.push(line);
      else out.push([line]);
    } else out.push(line);
  }
  return out;
};

/** «Hisobot tayyorlanmoqda» — a component whose JSON is still streaming in. */
const BuildingBlock = () => (
  <div className="my-2 overflow-hidden rounded-xl border border-border bg-primary-bg p-4">
    <div className="mb-3 flex items-center gap-2 text-sm text-secondary-text">
      <FileBarChart className="size-4 animate-pulse" /> Hisobot tayyorlanmoqda…
    </div>
    <div className="ai-shimmer h-6 w-1/2 rounded" />
    <div className="ai-shimmer mt-2 h-3 w-3/4 rounded" />
  </div>
);

const FenceBlock = ({ fence: raw, done }: { fence: Fence; done?: boolean }) => {
  // «```json» + «kpi» on the next line: the small model mixes the two forms — the word names the block
  const first = raw.body.findIndex((line) => line.trim());
  const named = first >= 0 && /^[a-z]+$/i.test(raw.body[first].trim()) && (!raw.fence || raw.fence === "json");
  const fence = named ? { ...raw, fence: raw.body[first].trim().toLowerCase(), body: raw.body.slice(first + 1) } : raw;
  const body = fence.body.join("\n");
  // the answer has ended: a block left without its closing fence is shown as it is, not as «tayyorlanmoqda» forever
  if (fence.open && !done) return body.trimStart().startsWith("{") || fence.fence ? <BuildingBlock /> : null;
  const data = parseBlock(body);
  const kind = data ? blockKind(fence.fence, { ...data, ...(data.chart_type ? { labels: data.labels, series: data.series } : {}) }) : null;
  if (kind) {
    const rendered = AiBlock({ kind, body });
    if (rendered) return rendered;
  }
  return <pre className="my-1 overflow-x-auto rounded-lg bg-secondary p-2 text-xs">{body}</pre>;
};

// tool fields a small model echoes in brackets: «Hisoblangan (accrued): …»
const FIELD = /\s*\((?:[a-z]+[A-Z][A-Za-z]*|accrued|paid|revenue|charged|closing|opening|net|total|amount|items|months)\)/g;
const WORDS: Record<string, Array<[RegExp, string]>> = {
  uz: [
    [/(\d)\s*(?:billion|milliard)\b/gi, "$1 mlrd"],
    [/(\d)\s*million\b/gi, "$1 mln"],
    [/(\d)\s*thousand\b/gi, "$1 ming"],
    [/\$\s?(?=\d)/g, ""],
  ],
  ru: [
    [/(\d)\s*billion\b/gi, "$1 млрд"],
    [/(\d)\s*million\b/gi, "$1 млн"],
    [/(\d)\s*thousand\b/gi, "$1 тыс."],
    [/\$\s?(?=\d)/g, ""],
  ],
};

/**
 * What the reader sees of a small model's slips, cleaned outside code blocks (a KPI block is JSON and keeps its keys):
 * a tool field's English name in brackets, «thousand» and «$» before a sum in so'm.
 */
export const cleanAnswer = (text: string, language: string) =>
  text
    .split("```")
    .map((piece, index) => {
      if (index % 2 === 1) return piece;
      // «[Hisob holati](data_health)»: a tool's name, not an address — shown as its text
      let out = piece.replace(FIELD, "").replace(/\[([^\]\n]+)\]\((?![a-z]+:\/\/|www\.)[^)\s]*\)/gi, "$1");
      // «10,391,116,673.04» as Uzbek and Russian write it: «10 391 116 673,04»
      if (/^(uz|ru)/.test(language))
        out = out.replace(/(?<![\d.,])(\d{1,3}(?:,\d{3})+)(?:\.(\d+))?(?![\d,])/g, (all: string, whole: string, fraction?: string) =>
          // «27,500» alone may be a decimal comma: only a sure grouping is rewritten
          (whole.match(/,/g) ?? []).length < 2 && !fraction ? all : whole.replace(/,/g, "\u00a0") + (fraction ? `,${fraction}` : ""),
        );
      for (const [from, to] of WORDS[language.slice(0, 2)] ?? []) out = out.replace(from, to);
      return out;
    })
    .join("```");

export const Markdown = ({ text, done }: { text: string; done?: boolean }) => (
  <div className="space-y-1 text-sm leading-relaxed">
    {blocks(text).map((line, index) => {
      if (Array.isArray(line)) return <Table key={index} rows={line} />;
      if (typeof line !== "string") return <FenceBlock key={index} fence={line} done={done} />;
      if (/^#{1,6}\s/.test(line)) return <div key={index} className="font-semibold">{inline(line.replace(/^#+\s/, ""))}</div>;
      if (/^\s*[-*]\s/.test(line))
        return (
          <div key={index} className="flex gap-1.5 pl-1">
            <span>•</span>
            <span>{inline(line.replace(/^\s*[-*]\s/, ""))}</span>
          </div>
        );
      return line.trim() ? <div key={index}>{inline(line)}</div> : <div key={index} className="h-1" />;
    })}
  </div>
);

export const argsText = (args?: Record<string, unknown>) =>
  args && Object.keys(args).length
    ? Object.entries(args)
        .map(([key, value]) => `${key}: ${typeof value === "string" ? `"${value}"` : JSON.stringify(value)}`)
        .join(", ")
    : "";
