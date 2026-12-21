import type { ReactNode } from "react";
import { Button, Empty, Spin } from "antd";
import { Printer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { useGetDetailPayrollEmployee, useGetPayrollEmployeeHistory } from "@/modules/settings/pages/payrollEmployees/hooks";
import { displayDate, employeeFullName } from "@/modules/payroll/utils/format";
import { useAppSelector } from "@/store/hooks";

const cell = "border border-black p-1";

/** A question of the reference; one the program keeps no answer to is a line to fill in by hand. */
function Question({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="py-1">
      <div className="font-bold">{label}</div>
      <div className="min-h-5 border-b border-dotted border-black">{children}</div>
    </div>
  );
}

/**
 * 1C «Справка-объективка»: the reference on a person, with the work record from the staff register and the table of
 * relatives. What the program does not keep (birth place, nationality, education …) is left to be filled in by hand.
 */
export default function EmployeeReferencePrintPage() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { data: employee, isLoading } = useGetDetailPayrollEmployee(id);
  const { data: history, isLoading: historyLoading } = useGetPayrollEmployeeHistory(id);
  const organization = useAppSelector((state) => state.organization.name);
  if (isLoading || historyLoading) return <Spin />;
  if (!employee) return <Empty description={t("payroll.employees.notFound")} />;

  const k = (key: string) => t(`hr.reference.${key}`);
  const jobs = [...(history ?? employee.employments ?? [])]
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    // a change of pay alone is the same post: one line of the work record
    .reduce<{ from: string; to?: string | null; post: string }[]>((list, job) => {
      const post = [job.departmentName, job.positionName].filter(Boolean).join(", ");
      const last = list[list.length - 1];
      if (last && last.post === post && job.actionType === "PAY_CHANGE") last.to = job.endDate;
      else list.push({ from: job.startDate, to: job.endDate, post });
      return list;
    }, []);
  const current = jobs[jobs.length - 1];

  return (
    <div className="space-y-3">
      <div className="print:hidden">
        <Button type="primary" icon={<Printer className="size-4" />} onClick={() => window.print()}>{t("cashPrint.print")}</Button>
      </div>
      <style>{`@media print {
        body * { visibility: hidden; }
        .employee-reference-print, .employee-reference-print * { visibility: visible; }
        .employee-reference-print { position: absolute; left: 0; top: 0; width: 100%; max-width: none; box-shadow: none; }
        .employee-reference-print tr { break-inside: avoid; }
      }`}</style>
      <div className="employee-reference-print mx-auto max-w-3xl bg-white p-8 text-[13px] leading-snug text-black shadow">
        <h1 className="text-center text-base font-bold">{k("title")}</h1>
        <div className="my-2 text-center text-base font-bold">{employeeFullName(employee)}</div>
        <div className="flex items-start justify-between gap-6">
          <div>
            {current && !current.to && (
              <>
                <div>{t("hr.reference.since", { date: displayDate(current.from) })}</div>
                <div className="font-bold">{[organization, current.post].filter(Boolean).join(", ")}</div>
              </>
            )}
          </div>
          <div className="flex h-[4cm] w-[3cm] shrink-0 items-center justify-center border border-black text-center text-[11px]">{k("photo")}</div>
        </div>
        <div className="grid grid-cols-2 gap-x-8">
          <Question label={k("birthDate")}>{employee.birthDate ? displayDate(employee.birthDate) : ""}</Question>
          {["birthPlace", "nationality", "party", "education", "graduated", "speciality", "degree", "academicTitle", "languages", "militaryRank"].map((x) => (
            <Question key={x} label={k(x)} />
          ))}
        </div>
        <Question label={k("awards")} />
        <Question label={k("deputy")} />

        <h2 className="mt-5 mb-2 text-center font-bold">{k("workRecord")}</h2>
        {jobs.map((job) => (
          <div key={job.from + job.post} className="flex gap-3 py-0.5">
            <span className="w-44 shrink-0">{displayDate(job.from)} — {job.to ? displayDate(job.to) : k("now")}</span>
            <span>{[organization, job.post].filter(Boolean).join(", ")}</span>
          </div>
        ))}

        <h2 className="mt-5 text-center font-bold">{k("relativesTitle")}</h2>
        <div className="mb-2 text-center font-bold">{employeeFullName(employee)}</div>
        <table className="w-full border-collapse">
          <thead><tr>{["relation", "fullName", "birth", "work", "address"].map((x) => <th key={x} className={cell}>{k(x)}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: 8 }, (_, row) => (
              <tr key={row}>{Array.from({ length: 5 }, (__, column) => <td key={column} className={`${cell} h-9`} />)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
