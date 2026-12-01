import type {
  PayrollCalculationMethod,
  PayrollComponentType,
  PayrollDocumentKind,
} from "../../../constants/options";

export interface PayrollCalcLine {
  id?: number;
  componentId: number;
  componentCode?: string | null;
  componentName?: string | null;
  componentType?: PayrollComponentType | null;
  calculationMethod?: PayrollCalculationMethod | null;
  baseAmount?: number | null;
  quantity?: number | null;
  rate?: number | null;
  amount: number;
  isManual?: boolean;
  note?: string | null;
  debitAccountId?: number | null;
  creditAccountId?: number | null;
}

export interface PayrollTaxLine {
  id?: number;
  taxDefinitionId: number;
  taxCode?: string | null;
  taxName?: string | null;
  taxType?: "WITHHOLDING" | "EMPLOYER" | string | null;
  baseType?: string | null;
  baseAmount: number;
  exemptionAmount: number;
  taxableBase: number;
  rate: number;
  /** Soliq hisoblangan summa — offsetdan oldingi to'liq stavka. */
  amount: number;
  /** Boshqa soliq hisobidan qoplangan qismi (INPS -> NDFL). */
  offsetAmount?: number | null;
  /** Haqiqatda ushlab qolinadigan va provodka qilinadigan summa. */
  payableAmount?: number | null;
  reducesTaxCode?: string | null;
  liabilityAccountId: number;
  /** The tax regime whose rate the line was charged by. */
  taxRegimeName?: string | null;
  /** The tax benefit whose rate charged the line (IT Park: PIT 7.5% ...). */
  taxBenefitTitle?: string | null;
  taxBenefitLegalBasis?: string | null;
  /** The minimum base the tax was charged on, and the minimum wage it came from. */
  minimumBase?: number | null;
  minimumWageAmount?: number | null;
  minimumWageFrom?: string | null;
}

export interface PayrollLineSegment {
  id?: number;
  employmentId?: number;
  segmentStartDate: string;
  segmentEndDate: string;
  monthlySalary: number;
  employmentRate: number;
  workedDays: number;
  workedHours: number;
  normWorkDays: number;
  normWorkHours: number;
  componentSnapshotJson?: string | null;
}

export interface PayrollDocumentLine {
  id?: number;
  employeeId: number;
  /** the job of the line (its hire interval) and its kind: a main and a part-time job are two lines */
  jobId?: number | null;
  employmentType?: string | null;
  employeeName?: string | null;
  employeeNumber?: string | null;
  departmentName?: string | null;
  positionName?: string | null;
  workedDays?: number | null;
  workedHours?: number | null;
  paidLeaveDays?: number | null;
  paidSickDays?: number | null;
  overtimeHours?: number | null;
  nightHours?: number | null;
  holidayHours?: number | null;
  weekendHours?: number | null;
  grossAmount: number;
  deductionAmount: number;
  employerTaxAmount: number;
  advanceAmount?: number | null;
  netAmount: number;
  payableAmount: number;
  paidAmount?: number | null;
  outstandingAmount?: number | null;
  calcLines?: PayrollCalcLine[];
  taxLines?: PayrollTaxLine[];
  segments?: PayrollLineSegment[];
}

export interface PayrollDocument {
  id: number;
  organizationId?: number | null;
  docNumber?: string | null;
  docDate: string;
  periodId: number;
  periodYear?: number | null;
  periodMonth?: number | null;
  periodName?: string | null;
  documentKind: PayrollDocumentKind;
  correctionOfDocId?: number | null;
  correctionOfDocNumber?: string | null;
  correctionPayoutMode?: "WITH_SALARY" | "WITH_ADVANCE" | "SEPARATE" | null;
  /** A vacation or a dismissal settlement: its employee and leave. */
  employeeId?: number | null;
  employeeName?: string | null;
  leaveStart?: string | null;
  leaveEnd?: string | null;
  leaveCalendarDays?: number | null;
  leavePaidDays?: number | null;
  averageDaily?: number | null;
  leaveDetails?: string | null;
  settlementNoRecovery?: boolean;
  absenceId?: number | null;
  salaryExpenseAccountId?: number | null;
  salaryPayableAccountId?: number | null;
  currencyId?: number | null;
  note?: string | null;
  employeeCount?: number | null;
  grossAmount?: number | null;
  deductionAmount?: number | null;
  employerTaxAmount?: number | null;
  advanceAmount?: number | null;
  netAmount?: number | null;
  payableAmount?: number | null;
  paidAmount?: number | null;
  outstandingAmount?: number | null;
  currencyName?: string | null;
  statusId?: number | null;
  statusName?: string | null;
  stateId?: number | null;
  createdDate?: string | null;
  postedAt?: string | null;
  cancelledAt?: string | null;
  hasPendingRecalculation?: boolean;
  pendingRecalculationId?: number | null;
  lines?: PayrollDocumentLine[];
}

export interface PayrollCorrectionBasisLine {
  employeeId: number;
  employeeNumber: string;
  employeeName: string;
  componentId: number;
  componentCode: string;
  componentName: string;
  componentType: string;
  currentAmount: number;
}

export interface PayrollCorrectionBasis {
  sourceDocId: number;
  lines: PayrollCorrectionBasisLine[];
}
