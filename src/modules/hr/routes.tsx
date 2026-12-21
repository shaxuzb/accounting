import { lazy } from "react";
import PermissionCard from "@/components/ui/card/PermissionCard";
const PayrollEmployeeDetailPage = lazy(() => import("@/modules/settings/pages/payrollEmployees/screens/PayrollEmployeeDetailPage"));
const PayrollEmployeeListPage = lazy(() => import("@/modules/settings/pages/payrollEmployees/screens/PayrollEmployeeListPage"));
import { Outlet, type RouteObject } from "react-router";
import {
  hrAbsencePermissions,
  hrEmployeePermissions,
  hrOrderPermissions,
  hrViewPermissions,
} from "./constants/permissions";
const HrAbsenceListPage = lazy(() => import("./pages/absences/screens/HrAbsenceListPage"));
const HrVacationListPage = lazy(() => import("./pages/vacations/HrVacationListPage"));
const HrEmployeeRosterPage = lazy(() => import("./pages/employees/HrEmployeeRosterPage"));
const HrStaffChangesPage = lazy(() => import("./pages/employees/HrStaffChangesPage"));
const EmployeeReferencePrintPage = lazy(() => import("./pages/employees/EmployeeReferencePrintPage"));
const EmployeeCardPrintPage = lazy(() => import("./pages/employees/EmployeeCardPrintPage"));
const HrStaffSchedulePage = lazy(() => import("./pages/staffSchedule/HrStaffSchedulePage"));
import { payrollDocumentPermissions } from "@/modules/payroll/constants/permissions";
const HrOrderDetailPage = lazy(() => import("./pages/orders").then((m) => ({ default: m.HrOrderDetailPage })));
const HrOrderListPage = lazy(() => import("./pages/orders").then((m) => ({ default: m.HrOrderListPage })));

const withPermission = (
  element: React.ReactElement,
  permission: string | readonly string[],
) => {
  const permissionValue =
    typeof permission === "string" ? permission : [...permission];
  return (
    <PermissionCard permission={permissionValue} mode="redirect">
      {element}
    </PermissionCard>
  );
};

export const hrRoutes: RouteObject = {
  path: "hr",
  element: withPermission(<Outlet />, hrViewPermissions),
  handle: { title: "hr.title" },
  children: [
    {
      index: true,
      element: withPermission(
        <PayrollEmployeeListPage />,
        hrEmployeePermissions.view,
      ),
    },
    {
      path: "employees",
      handle: { title: "hr.employees.title" },
      children: [
        {
          index: true,
          element: withPermission(
            <PayrollEmployeeListPage />,
            hrEmployeePermissions.view,
          ),
        },
        {
          // 1C «Личная карточка» (T-2)
          path: ":id/print",
          handle: { title: "hr.card.title", showBack: true, backTo: ".." },
          element: withPermission(<EmployeeCardPrintPage />, hrEmployeePermissions.view),
        },
        {
          // 1C «Справка-объективка»
          path: ":id/reference",
          handle: { title: "hr.reference.print", showBack: true, backTo: ".." },
          element: withPermission(<EmployeeReferencePrintPage />, hrEmployeePermissions.view),
        },
        {
          path: ":id",
          handle: {
            title: "hr.employees.detailTitle",
            showBack: true,
            backTo: "..",
          },
          element: withPermission(
            <PayrollEmployeeDetailPage />,
            hrEmployeePermissions.view,
          ),
        },
      ],
    },
    {
      path: "absences",
      handle: { title: "hr.absences.title" },
      element: withPermission(
        <HrAbsenceListPage />,
        hrAbsencePermissions.view,
      ),
    },
    {
      // 1C «Отпуска»
      path: "vacations",
      handle: { title: "payroll.leave.vacations" },
      element: withPermission(<HrVacationListPage />, payrollDocumentPermissions.view),
    },
    {
      // 1C «Списки работников»
      path: "roster",
      handle: { title: "hr.roster.title" },
      element: withPermission(<HrEmployeeRosterPage />, hrEmployeePermissions.view),
    },
    {
      // 1C «Свод по кадровым изменениям»
      path: "changes",
      handle: { title: "hr.changes.title" },
      element: withPermission(<HrStaffChangesPage />, hrEmployeePermissions.view),
    },
    {
      // 1C «Штатное расписание»
      path: "staff-schedule",
      handle: { title: "hr.staff.title" },
      element: withPermission(<HrStaffSchedulePage />, hrEmployeePermissions.view),
    },
    {
      path: "orders",
      handle: { title: "hr.orders.title" },
      children: [
        { index: true, element: withPermission(<HrOrderListPage />, hrOrderPermissions.view) },
        { path: "add", handle: { title: "hr.orders.create", showBack: true, backTo: ".." }, element: withPermission(<HrOrderDetailPage />, hrOrderPermissions.create) },
        { path: ":id", handle: { title: "hr.orders.detailTitle", showBack: true, backTo: ".." }, element: withPermission(<HrOrderDetailPage />, hrOrderPermissions.view) },
      ],
    },
  ],
};
