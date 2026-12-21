import { useMemo, type ReactNode } from "react";
import { Button, Empty, Spin } from "antd";
import { Printer } from "lucide-react";
import { useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@/store/hooks";
import { displayDate, employeeFullName, money } from "@/modules/payroll/utils/format";
import { useGetDetailPayrollEmployee, useGetPayrollEmployeeHistory } from "@/modules/settings/pages/payrollEmployees/hooks";
import { useHrAbsences } from "@/modules/hr/pages/absences/hooks";
import { useHrOrders } from "@/modules/hr/pages/orders/hooks";

/** pay_hr_order.status_id of a confirmed order. */
const CONFIRMED = 2;
const cell = "border border-black p-1";

/** A field of the form: an unknown one stays an empty line to be filled in by hand, as on the blank. */
function Field({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="flex items-end gap-2 py-0.5">
      <span className="whitespace-nowrap">{label}</span>
      <span className="min-h-5 flex-1 border-b border-black font-semibold">{children}</span>
    </div>
  );
}

/** A table of the form the program keeps no data for: empty rows, filled in by hand as on the blank. */
function BlankTable({ columns, rows }: { columns: string[]; rows: number }) {
  return (
    <table className="w-full border-collapse">
      <thead><tr>{columns.map((x) => <th key={x} className={cell}>{x}</th>)}</tr></thead>
      <tbody>
        {Array.from({ length: rows }, (_, row) => (
          <tr key={row}>{columns.map((x) => <td key={x} className={`${cell} h-6`} />)}</tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The employee's personal card (1C «Личная карточка», form T-2), with its ten sections: the person, every hire,
 * transfer and dismissal, and the leaves. What the program does not keep (education, family, passport,
 * military record, certification, awards, benefits) is left blank for handwriting, as 1C prints it.
 */
export default function EmployeeCardPrintPage() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { data: employee, isLoading } = useGetDetailPayrollEmployee(id);
  const { data: history, isLoading: historyLoading } = useGetPayrollEmployeeHistory(id);
  const { data: absences, isLoading: absencesLoading } = useHrAbsences({ employeeId: Number(id), page: 1, pageSize: 200 });
  const { data: orders, isLoading: ordersLoading } = useHrOrders(
    useMemo(() => new URLSearchParams({ employeeId: id, page: "1", pageSize: "200" }), [id]),
  );
  const organization = useAppSelector((state) => state.organization.name);
  if (isLoading || historyLoading || absencesLoading || ordersLoading) return <Spin />;
  if (!employee) return <Empty description={t("payroll.employees.notFound")} />;

  const jobs = [...(history ?? employee.employments ?? [])].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const leaves = [...(absences?.items ?? [])].filter((x) => x.absenceTypeCode?.includes("LEAVE"))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  // the order behind the line (1C «Основание»): the confirmed one taking effect on its first day
  const basis = (startDate: string) => {
    const order = orders?.items?.find((x) => x.statusId === CONFIRMED && x.effectiveDate.slice(0, 10) === startDate.slice(0, 10));
    return order ? `${order.orderNumber} · ${displayDate(order.orderDate)}` : "";
  };
  const k = (key: string) => t(`hr.card.${key}`);
  const heading = "mt-4 mb-1 text-center font-bold";

  return (
    <div className="space-y-3">
      <div className="print:hidden">
        <Button type="primary" icon={<Printer className="size-4" />} onClick={() => window.print()}>{t("cashPrint.print")}</Button>
      </div>
      <style>{`@media print {
        body * { visibility: hidden; }
        .employee-card-print, .employee-card-print * { visibility: visible; }
        .employee-card-print { position: absolute; left: 0; top: 0; width: 100%; max-width: none; box-shadow: none; }
        .employee-card-print tr { break-inside: avoid; }
      }`}</style>
      <div className="employee-card-print mx-auto max-w-4xl bg-white p-6 text-[12px] leading-snug text-black shadow">
        <div className="mb-2 flex justify-between"><span className="font-semibold">{organization}</span><span>{k("form")}</span></div>
        <h1 className="mb-3 text-center text-base font-bold">{k("title")}</h1>

        <div className="grid grid-cols-2 gap-x-8">
          <Field label={k("number")}>{employee.employeeNumber}</Field>
          <Field label={k("gender")}>{employee.gender ? k(employee.gender === "F" ? "female" : "male") : ""}</Field>
          <Field label={t("payroll.fields.pinfl")}>{employee.pinfl}</Field>
          <Field label={k("tin")}>{employee.tin}</Field>
        </div>

        <h2 className={heading}>{k("general")}</h2>
        <Field label={k("fullName")}>{employeeFullName(employee)}</Field>
        <div className="grid grid-cols-2 gap-x-8">
          <Field label={k("birthDate")}>{employee.birthDate ? displayDate(employee.birthDate) : ""}</Field>
          <Field label={k("experienceSince")}>{employee.experienceSince ? displayDate(employee.experienceSince) : ""}</Field>
          <Field label={k("birthPlace")} />
          <Field label={k("citizenship")} />
          <Field label={k("languages")} />
          <Field label={k("education")} />
        </div>
        <div className="my-2"><BlankTable rows={2} columns={["institution", "diploma", "graduated", "qualification", "speciality"].map(k)} /></div>
        <div className="grid grid-cols-2 gap-x-8">
          <Field label={k("profession")} />
          <Field label={k("maritalStatus")} />
        </div>
        <div className="mt-2 mb-1">{k("family")}</div>
        <BlankTable rows={4} columns={["relation", "fullName", "birthYear"].map(k)} />
        <div className="mt-2 grid grid-cols-2 gap-x-8">
          <Field label={k("passport")} />
          <Field label={k("passportIssued")} />
        </div>
        <Field label={k("address")} />
        <Field label={k("phone")}>{employee.phoneNumber}</Field>

        <h2 className={heading}>{k("military")}</h2>
        <div className="grid grid-cols-2 gap-x-8">
          {["reserve", "militaryOffice", "rank", "generalRecord", "corps", "specialRecord", "speciality2", "removed", "fitness"].map((x) => (
            <Field key={x} label={k(x)} />
          ))}
        </div>

        <h2 className={heading}>{k("jobs")}</h2>
        <table className="w-full border-collapse">
          <thead><tr>
            {["date", "action", "department", "position", "rate", "salary", "until", "basis", "sign"].map((x) => <th key={x} className={cell}>{k(x)}</th>)}
          </tr></thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td className={cell}>{displayDate(job.startDate)}</td>
                <td className={cell}>{job.actionType ? t(`payroll.enums.hrOrderType.${job.actionType}`, { defaultValue: job.actionType }) : ""}</td>
                <td className={cell}>{job.departmentName}</td>
                <td className={cell}>{job.positionName}</td>
                <td className={`${cell} text-right`}>{job.employmentRate}</td>
                <td className={`${cell} text-right`}>{money(job.monthlySalary)}</td>
                <td className={cell}>{job.endDate ? displayDate(job.endDate) : ""}</td>
                <td className={cell}>{basis(job.startDate)}</td>
                <td className={cell} />
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className={heading}>{k("attestation")}</h2>
        <BlankTable rows={3} columns={["date", "decision", "document", "basis"].map(k)} />
        <h2 className={heading}>{k("training")}</h2>
        <BlankTable rows={3} columns={["from", "to", "trainingKind", "institution", "document", "basis"].map(k)} />
        <h2 className={heading}>{k("retraining")}</h2>
        <BlankTable rows={3} columns={["from", "to", "speciality", "document", "basis"].map(k)} />
        <h2 className={heading}>{k("awards")}</h2>
        <BlankTable rows={3} columns={["award", "document", "date"].map(k)} />

        <h2 className={heading}>{k("leaves")}</h2>
        <table className="w-full border-collapse">
          <thead><tr>{["leaveType", "from", "to", "days", "basis"].map((x) => <th key={x} className={cell}>{k(x)}</th>)}</tr></thead>
          <tbody>
            {leaves.map((leave) => (
              <tr key={leave.id}>
                <td className={cell}>{leave.absenceTypeName}</td>
                <td className={cell}>{displayDate(leave.startDate)}</td>
                <td className={cell}>{displayDate(leave.endDate)}</td>
                <td className={`${cell} text-right`}>{leave.calendarDays}</td>
                <td className={cell}>{[leave.docNumber, leave.docDate && displayDate(leave.docDate)].filter(Boolean).join(" · ")}</td>
              </tr>
            ))}
            {leaves.length === 0 && <tr><td className={`${cell} h-6`} colSpan={5} /></tr>}
          </tbody>
        </table>

        <h2 className={heading}>{k("benefits")}</h2>
        <BlankTable rows={3} columns={["benefit", "document", "basis"].map(k)} />

        <h2 className={heading}>{k("extra")}</h2>
        <div className="h-6 border-b border-black" /><div className="h-6 border-b border-black" />
        <div className="mt-6 grid grid-cols-2 gap-x-8">
          <Field label={k("hrWorker")} />
          <Field label={k("employeeSign")} />
        </div>
      </div>
    </div>
  );
}
