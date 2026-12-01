import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Chart } from "react-chartjs-2";
import dayjs from "@/config/dayjs";
import type { CeoMonth } from "./types";

ChartJS.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend);

export type ResultsMode = "profit" | "revenue" | "expenses" | "gross";

interface Props {
  months: CeoMonth[];
  mode: ResultsMode;
  labels: { revenue: string; expenses: string; netProfit: string; gross: string; mln: string };
}

const GREEN = "#34c77b";
const BLUE_LIGHT = "#a9c8f5";
const BLUE = "#1d4ed8";

/** The results month by month: revenue and expense bars with the net profit as a line (or one series alone). */
export default function ResultsChart({ months, mode, labels }: Props) {
  const names = months.map((x) => {
    const name = dayjs(x.month).format("MMMM");
    return name.charAt(0).toUpperCase() + name.slice(1);
  });
  const inMln = (value: number) => Math.round((value / 1e6) * 10) / 10;

  const bar = (label: string, data: number[], color: string) => ({
    type: "bar" as const,
    label,
    data,
    backgroundColor: color,
    borderRadius: 3,
    barPercentage: 0.75,
    categoryPercentage: 0.6,
    order: 2,
  });

  const datasets =
    mode === "profit"
      ? [
          bar(labels.revenue, months.map((x) => inMln(x.revenue)), GREEN),
          bar(labels.expenses, months.map((x) => inMln(x.expenses)), BLUE_LIGHT),
          {
            type: "line" as const,
            label: labels.netProfit,
            data: months.map((x) => inMln(x.netProfit)),
            borderColor: BLUE,
            backgroundColor: BLUE,
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: BLUE,
            order: 1,
          },
        ]
      : mode === "revenue"
        ? [bar(labels.revenue, months.map((x) => inMln(x.revenue)), GREEN)]
        : mode === "expenses"
          ? [bar(labels.expenses, months.map((x) => inMln(x.expenses)), BLUE_LIGHT)]
          : [bar(labels.gross, months.map((x) => inMln(x.grossProfit)), GREEN)];

  return (
    <div className="h-64">
      <Chart
        type="bar"
        data={{ labels: names, datasets }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { position: "top", align: "start", labels: { boxWidth: 10, boxHeight: 10, font: { size: 11 } } },
            tooltip: {
              callbacks: {
                label: (item) => `${item.dataset.label}: ${Number(item.raw).toLocaleString("ru-RU")} ${labels.mln}`,
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { font: { size: 11 } } },
            y: {
              grid: { color: "rgba(148,163,184,0.2)" },
              ticks: { font: { size: 11 }, callback: (value) => `${Number(value).toLocaleString("ru-RU")} ${labels.mln}` },
            },
          },
        }}
      />
    </div>
  );
}
