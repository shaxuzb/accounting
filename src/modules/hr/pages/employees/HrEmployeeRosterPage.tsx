import { useMemo, useState } from "react";
import { DatePicker, Table } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import { getJson } from "@/modules/accountings/services/request";

interface RosterRow {
  employeeId: number;
  employeeNumber: string;
  employeeName: string;
  departmentId?: number | null;
  departmentName?: string | null;
  positionName?: string | null;
  employmentRate: number;
  hiredOn: string;
}

type Line = { key: string; department: string; count: number } | (RosterRow & { key: string; no: number });
const isGroup = (line: Line): line is Extract<Line, { count: number }> => "count" in line;

/** 1C «Списки работников»: who works on the day, by department. */
export default function HrEmployeeRosterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [asOf, setAsOf] = useState(() => dayjs());
  const date = asOf.format("YYYY-MM-DD");
  const { data = [], isFetching } = useQuery({
    queryKey: ["hr", "roster", date],
    queryFn: () => getJson<RosterRow[]>("hr/roster", { asOf: date }),
  });

  const lines = useMemo(() => {
    const result: Line[] = [];
    data.forEach((row, index) => {
      if (index === 0 || data[index - 1].departmentId !== row.departmentId)
        result.push({
          key: `d${row.departmentId ?? 0}`,
          department: row.departmentName ?? t("hr.roster.noDepartment"),
          count: data.filter((x) => x.departmentId === row.departmentId).length,
        });
      result.push({ ...row, key: `${row.employeeId}-${index}`, no: index + 1 });
    });
    return result;
  }, [data, t]);

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center gap-3 border border-border p-3">
        <span className="text-sm text-text-muted">{t("hr.roster.asOf")}</span>
        <DatePicker format="DD.MM.YYYY" allowClear={false} value={asOf} onChange={(value) => value && setAsOf(value)} />
        <span className="ml-auto text-sm font-semibold">{t("hr.roster.total", { count: new Set(data.map((x) => x.employeeId)).size })}</span>
      </Card>
      <Card className="overflow-hidden border border-border">
        <Table<Line> rowKey="key" size="small" bordered loading={isFetching} dataSource={lines} pagination={false}
          scroll={{ x: 800, y: "calc(100vh - 280px)" }}
          rowClassName={(line) => (isGroup(line) ? "bg-surface-secondary font-semibold" : "cursor-pointer")}
          onRow={(line) => (isGroup(line) ? {} : { onDoubleClick: (event) => { event.preventDefault(); navigate(`/main/hr/employees/${line.employeeId}`); } })}
          columns={[
            { title: "№", width: 60, align: "center", onCell: (l) => (isGroup(l) ? { colSpan: 6, style: { textAlign: "left" } } : {}),
              render: (_, l) => (isGroup(l) ? `${l.department} — ${l.count}` : l.no) },
            { title: t("hr.roster.number"), width: 140, onCell: (l) => ({ colSpan: isGroup(l) ? 0 : 1 }), render: (_, l) => (isGroup(l) ? null : l.employeeNumber) },
            { title: t("payroll.fields.employee"), onCell: (l) => ({ colSpan: isGroup(l) ? 0 : 1 }), render: (_, l) => (isGroup(l) ? null : l.employeeName) },
            { title: t("hr.roster.position"), onCell: (l) => ({ colSpan: isGroup(l) ? 0 : 1 }), render: (_, l) => (isGroup(l) ? null : l.positionName ?? "—") },
            { title: t("hr.roster.rate"), width: 90, align: "right", onCell: (l) => ({ colSpan: isGroup(l) ? 0 : 1 }), render: (_, l) => (isGroup(l) ? null : l.employmentRate) },
            { title: t("hr.roster.hiredOn"), width: 140, onCell: (l) => ({ colSpan: isGroup(l) ? 0 : 1 }), render: (_, l) => (isGroup(l) ? null : dayjs(l.hiredOn).format("DD.MM.YYYY")) },
          ]} />
      </Card>
    </div>
  );
}
