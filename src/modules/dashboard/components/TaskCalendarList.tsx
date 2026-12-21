import { Alert, Empty, Tag } from "antd";
import { useTranslation } from "react-i18next";
import dayjs from "@/config/dayjs";
import type { TaskSummary } from "../types/type";

const PAYROLL_TAXES = ["INCOME_TAX", "SOCIAL_TAX"];

/** «11.2026», or «01.2026 – 09.2026» when the period is longer than a month. */
const periodText = (from: string | null, to: string | null) => {
  if (!from || !to) return "";
  const start = dayjs(from).format("MM.YYYY");
  const end = dayjs(to).format("MM.YYYY");
  return start === end ? start : `${start} – ${end}`;
};

/** The reports and payments due by the Tax Code, the nearest first. */
export default function TaskCalendarList({ summary }: { summary: TaskSummary }) {
  const { t } = useTranslation();
  const today = dayjs().startOf("day");

  if (!summary.items.length) return <Empty description={t("dashboard.tasks.empty")} image={Empty.PRESENTED_IMAGE_SIMPLE} />;

  return (
    <div className="space-y-3">
      {summary.items.every((x) => PAYROLL_TAXES.includes(x.code)) && (
        <Alert type="warning" showIcon message={t("dashboard.tasks.noRegime")} />
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-(--theme-text-secondary)">
              <th className="py-2 pr-3 font-medium">{t("dashboard.tasks.due")}</th>
              <th className="py-2 pr-3 font-medium">{t("dashboard.tasks.what")}</th>
              <th className="py-2 pr-3 font-medium">{t("dashboard.tasks.period")}</th>
              <th className="py-2 font-medium">{t("dashboard.tasks.article")}</th>
            </tr>
          </thead>
          <tbody>
            {summary.items.map((item) => {
              const days = item.date ? dayjs(item.date).diff(today, "day") : 0;
              return (
                <tr key={item.id} className="border-b border-border last:border-0">
                  <td className="whitespace-nowrap py-2 pr-3">
                    <span className="font-semibold text-heading">{item.date ? dayjs(item.date).format("DD.MM.YYYY") : ""}</span>{" "}
                    <Tag color={days <= 3 ? "red" : days <= 10 ? "orange" : "default"} className="m-0 ml-1">
                      {days <= 0 ? t("dashboard.tasks.today") : t("dashboard.tasks.daysLeft", { count: days })}
                    </Tag>
                  </td>
                  <td className="py-2 pr-3 text-heading">
                    {t(`dashboard.tasks.code.${item.code}`)}
                    {item.conditional && (
                      <span className="ml-1 text-xs text-(--theme-text-secondary)">({t(`dashboard.tasks.only.${item.code}`)})</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3">{periodText(item.periodFrom, item.periodTo)}</td>
                  <td className="whitespace-nowrap py-2 text-(--theme-text-secondary)">{item.article}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
