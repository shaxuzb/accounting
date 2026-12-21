import { CounterpartyBalanceReport } from "../components";
import { operationalReportPermissions } from "../constants/permissions";

/** Debitor qarz: 4000/4100 hisoblari, olingan avanslar (6300) alohida. */
export default function ReceivableReportPage() {
  return (
    <CounterpartyBalanceReport
      report="receivable"
      exportPermission={operationalReportPermissions.receivable.export}
      balanceLabelKey="reports.fields.receivableBalance"
      advanceLabelKey="reports.fields.advanceReceived"
      scopeNoteKey="reports.messages.receivableScope"
    />
  );
}
