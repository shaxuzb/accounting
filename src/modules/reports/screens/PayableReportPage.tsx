import { CounterpartyBalanceReport } from "../components";
import { operationalReportPermissions } from "../constants/permissions";

/** Kreditor qarz: 6000/6100 hisoblari, berilgan avanslar (4300) alohida. */
export default function PayableReportPage() {
  return (
    <CounterpartyBalanceReport
      report="payable"
      exportPermission={operationalReportPermissions.payable.export}
      balanceLabelKey="reports.fields.payableBalance"
      advanceLabelKey="reports.fields.advancePaid"
      scopeNoteKey="reports.messages.payableScope"
    />
  );
}
