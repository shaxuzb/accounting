import { filterByLabel } from "@/shared/utils/foldUz";
import InputNumber from "@/components/fields/InputNumber";
import InputTextArea from "@/components/fields/InputTextArea";
import SelectDate from "@/components/fields/SelectDate";
import SelectStatic from "@/components/fields/SelectStatic";
import PayrollComponentSelect from "@/modules/payroll/components/PayrollComponentSelect";
import PayrollEmployeeSelect from "@/modules/payroll/components/PayrollEmployeeSelect";
import PayrollPeriodSelect from "@/modules/payroll/components/PayrollPeriodSelect";
import {
  correctionPayoutModeOptions,
  documentKindOptions,
} from "@/modules/payroll/constants/options";
import { correctionAdjustmentModeOptions } from "@/modules/payroll/constants/options";
import { DATE_TIME_FORMAT } from "@/modules/payroll/utils/format";
import DocumentAccountSelect from "@/components/fields/DocumentAccountSelect";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { Button, Col, Empty, Form, Modal, Row, Select } from "antd";
import { usePayrollEmployeeLookup } from "@/modules/payroll/hooks/usePayrollEmployeeLookup";
import { bonusModeOptions } from "@/modules/payroll/constants/options";
import dayjs from "dayjs";
import { useFormik } from "formik";
import { Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import {
  useCalculatePayrollDocument,
  useGetPayrollCorrectionBasis,
  usePayrollDocumentLookup,
} from "../hooks";
import type { PayrollCalculateForm, PayrollDocumentAdjustmentForm } from "../types/form";
import { payrollCalculateSchema } from "../types/schema";
import {
  PAYROLL_ACCRUAL_DOCUMENT_TYPE_ID,
  payrollDocumentAccountFields,
} from "../constants/accounts";
import { normalizeManualAdjustment } from "../utils/correction";

const createDefaultValues = (): PayrollCalculateForm => ({
  periodId: null,
  docDate: dayjs().format(DATE_TIME_FORMAT),
  documentKind: "REGULAR",
  correctionOfDocId: null,
  correctionPayoutMode: "SEPARATE",
  salaryExpenseAccountId: null,
  salaryPayableAccountId: null,
  note: null,
  adjustments: [],
  bonus: null,
});

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated?: (id: number) => void;
}

/**
 * Maoshni hisoblash oynasi.
 * Backend tasdiqlangan tabel va komponentlar asosida qoralama hujjat yaratadi.
 */
export default function PayrollCalculateModal({
  open,
  onClose,
  onCreated,
}: Props) {
  const { t } = useTranslation();
  const calculateMutation = useCalculatePayrollDocument();

  const formik = useFormik<PayrollCalculateForm>({
    initialValues: createDefaultValues(),
    validationSchema: payrollCalculateSchema,
    onSubmit: async (values, helpers) => {
      try {
        const created = await calculateMutation.mutateAsync({
          ...values,
          correctionOfDocId:
            values.documentKind === "CORRECTION"
              ? values.correctionOfDocId
              : null,
          adjustments:
            values.documentKind === "CORRECTION"
              ? values.adjustments.map((item) => normalizeManualAdjustment({
                  employeeId: item.employeeId,
                  componentId: item.componentId,
                  mode: item.mode ?? "AMOUNT",
                  value: item.mode === "TARGET" ? item.targetAmount ?? null : item.amount ?? null,
                  note: item.note,
                }))
              : [],
          bonus:
            values.documentKind === "REGULAR" && values.bonus
              ? {
                  ...values.bonus,
                  employeeIds: values.bonus.employeeIds?.length ? values.bonus.employeeIds : null,
                }
              : null,
        });
        toast.success(t("payroll.messages.documentCalculated"));
        helpers.resetForm({ values: createDefaultValues() });
        onClose();
        const createdId =
          typeof created === "number" ? created : Number(created.id);
        if (Number.isFinite(createdId) && createdId > 0) onCreated?.(createdId);
      } catch (error) {
        errorHandlers(error);
      }
    },
  });

  const { resetForm, setFieldValue, values } = formik;
  const isCorrection = values.documentKind === "CORRECTION";
  const { data: employeeLookup } = usePayrollEmployeeLookup();

  const { data: postedDocuments, isFetching: isDocumentsFetching } =
    usePayrollDocumentLookup(isCorrection ? values.periodId : null);
  const { data: correctionBasis } = useGetPayrollCorrectionBasis(
    isCorrection ? values.correctionOfDocId : null,
  );

  useEffect(() => {
    if (open) resetForm({ values: createDefaultValues() });
  }, [open, resetForm]);

  const addAdjustment = () =>
    setFieldValue(
      "adjustments",
      [
        ...values.adjustments,
        { employeeId: null, componentId: null, amount: null, targetAmount: null, mode: "AMOUNT", note: null },
      ],
      false,
    );

  const prefillTarget = (index: number, next: Partial<PayrollDocumentAdjustmentForm>) => {
    const current = values.adjustments[index];
    const employeeId = next.employeeId ?? current?.employeeId;
    const componentId = next.componentId ?? current?.componentId;
    if (current?.mode === "TARGET" && employeeId && componentId && current.targetAmount == null) {
      const basisLine = correctionBasis?.lines?.find((line) => line.employeeId === employeeId && line.componentId === componentId);
      if (basisLine) setFieldValue(`adjustments[${index}].targetAmount`, basisLine.currentAmount, false);
    }
  };

  const removeAdjustment = (index: number) =>
    setFieldValue(
      "adjustments",
      values.adjustments.filter((_, current) => current !== index),
      false,
    );

  const handleClose = () => {
    resetForm({ values: createDefaultValues() });
    onClose();
  };

  return (
    <Modal maskClosable={false}
      title={t("payroll.documents.calculateTitle")}
      open={open}
      onCancel={handleClose}
      footer={null}
      centered
      width={860}
      destroyOnHidden
    >
      <Form layout="vertical" onFinish={formik.handleSubmit}>
        {/* <Alert
          type="info"
          showIcon
          className="mb-4"
          message={t("payroll.documents.calculateHintTitle")}
          description={t("payroll.documents.calculateHintText")}
        /> */}

        <Row gutter={[16, 0]}>
          <Col xs={24} md={8}>
            <SelectStatic
              formik={formik}
              fieldName="documentKind"
              label="payroll.fields.documentKind"
              options={documentKindOptions}
              required
              marginBottom="mb-4"
              resetFields={["correctionOfDocId"]}
            />
          </Col>
          <Col xs={24} md={8}>
            <PayrollPeriodSelect
              formik={formik}
              fieldName="periodId"
              onlyOpen
              required
            />
          </Col>
          <Col xs={24} md={8}>
            <SelectDate
              formik={formik}
              fieldName="docDate"
              label="payroll.fields.docDate"
              required
            />
          </Col>

          {isCorrection && (
            <Col xs={24} md={12}>
              <Form.Item
                className="flex! flex-col! mb-4"
                label={
                  <span>
                    {t("payroll.fields.correctionOfDoc")}{" "}
                    <span className="text-red-500">*</span>
                  </span>
                }
                validateStatus={
                  formik.touched.correctionOfDocId &&
                  formik.errors.correctionOfDocId
                    ? "error"
                    : ""
                }
                help={
                  formik.touched.correctionOfDocId
                    ? formik.errors.correctionOfDocId
                    : undefined
                }
              >
                <Select
                  value={values.correctionOfDocId ?? undefined}
                  onChange={(value) =>
                    setFieldValue("correctionOfDocId", value ?? null, true)
                  }
                  loading={isDocumentsFetching}
                  disabled={!values.periodId}
                  placeholder={t("payroll.placeholders.selectDocument")}
                  options={(postedDocuments ?? []).map((document) => ({
                    value: document.id,
                    label: document.docNumber ?? String(document.id),
                  }))}
                  style={{ height: 30, width: "100%" }}
                />
              </Form.Item>
            </Col>
          )}

          {isCorrection && (
            <Col xs={24} md={12}>
              <SelectStatic
                formik={formik}
                fieldName="correctionPayoutMode"
                label="payroll.fields.correctionPayoutMode"
                options={correctionPayoutModeOptions}
                required
                marginBottom="mb-4"
              />
            </Col>
          )}

          <Col span={24}>
            <InputTextArea
              formik={formik}
              fieldName="note"
              label="payroll.fields.note"
            />
          </Col>
        </Row>

        <div className="mb-4 rounded-xl border border-border p-3">
          <div className="mb-3">
            <div className="text-sm font-semibold">
              {t("payroll.documents.accountsTitle")}
            </div>
            <div className="text-xs text-secondary-text">
              {t("payroll.documents.accountsHint")}
            </div>
          </div>
          <Row gutter={[16, 0]}>
            {payrollDocumentAccountFields.map((account) => (
              <Col xs={24} md={12} key={account.fieldName}>
                <DocumentAccountSelect
                  formik={formik}
                  fieldName={account.fieldName}
                  label={account.label}
                  documentTypeId={PAYROLL_ACCRUAL_DOCUMENT_TYPE_ID}
                  documentRoleCode={account.roleCode}
                  allowUserSelection
                  preselectDefault
                  fallbackToAllAccounts
                  search
                  clearable
                  marginBottom="mb-4"
                />
              </Col>
            ))}
          </Row>
        </div>

        {values.documentKind === "REGULAR" && (
          <div className="mb-4 rounded-xl border border-border p-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">{t("payroll.bonus.title")}</div>
                <div className="text-xs text-secondary-text">{t("payroll.bonus.hint")}</div>
              </div>
              <Button
                type="dashed"
                icon={values.bonus ? <Trash2 className="size-4" /> : <Plus className="size-4" />}
                danger={Boolean(values.bonus)}
                onClick={() =>
                  setFieldValue(
                    "bonus",
                    values.bonus
                      ? null
                      : { componentId: null, mode: "EQUAL", value: null, employeeIds: [], note: null },
                    false,
                  )
                }
              >
                {t(values.bonus ? "payroll.bonus.remove" : "payroll.bonus.add")}
              </Button>
            </div>
            {values.bonus && (
              <Row gutter={[12, 0]}>
                <Col xs={24} md={8}>
                  <PayrollComponentSelect
                    formik={formik}
                    fieldName="bonus.componentId"
                    label="payroll.bonus.component"
                    componentType="EARNING"
                    marginBottom="mb-3"
                  />
                </Col>
                <Col xs={24} md={9}>
                  <SelectStatic
                    formik={formik}
                    fieldName="bonus.mode"
                    label="payroll.bonus.mode"
                    options={bonusModeOptions}
                    marginBottom="mb-3"
                  />
                </Col>
                <Col xs={24} md={7}>
                  <InputNumber
                    formik={formik}
                    fieldName="bonus.value"
                    label={values.bonus.mode === "PERCENT_OF_SALARY" ? "payroll.fields.rate" : "payroll.fields.amount"}
                    min={0}
                    precision={2}
                  />
                </Col>
                <Col xs={24}>
                  <Form.Item label={t("payroll.bonus.employees")} className="mb-3">
                    <Select
                      mode="multiple"
                      allowClear
                      showSearch
                      filterOption={filterByLabel}
                      value={values.bonus.employeeIds ?? []}
                      onChange={(ids: number[]) => setFieldValue("bonus.employeeIds", ids, false)}
                      options={(employeeLookup ?? []).map((employee) => ({ value: employee.id, label: employee.label }))}
                    />
                  </Form.Item>
                </Col>
              </Row>
            )}
          </div>
        )}

        {isCorrection && (
          <div className="mb-4 rounded-xl border border-border p-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">
                  {t("payroll.documents.adjustmentsTitle")}
                </div>
                <div className="text-xs text-secondary-text">
                  {t("payroll.documents.adjustmentsHint")}
                </div>
              </div>
              <Button
                type="dashed"
                icon={<Plus className="size-4" />}
                onClick={addAdjustment}
              >
                {t("common.add")}
              </Button>
            </div>

            {!values.adjustments.length && (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={t("payroll.documents.noAdjustments")}
              />
            )}

            {values.adjustments.map((_, index) => (
              <Row
                gutter={[12, 0]}
                key={`adjustment-${index}`}
                className="mb-1 items-end"
              >
                <Col xs={24} md={7}>
                  <PayrollEmployeeSelect
                    formik={formik}
                    fieldName={`adjustments[${index}].employeeId`}
                    label="payroll.fields.employee"
                    marginBottom="mb-3"
                    onChange={(employeeId) => prefillTarget(index, { employeeId })}
                  />
                </Col>
                <Col xs={24} md={7}>
                  <PayrollComponentSelect
                    formik={formik}
                    fieldName={`adjustments[${index}].componentId`}
                    label="payroll.fields.component"
                    marginBottom="mb-3"
                    onChange={(componentId) => prefillTarget(index, { componentId })}
                  />
                </Col>
                <Col xs={24} md={5}>
                  <SelectStatic
                    formik={formik}
                    fieldName={`adjustments[${index}].mode`}
                    label="payroll.fields.adjustmentMode"
                    options={correctionAdjustmentModeOptions}
                    marginBottom="mb-3"
                  />
                </Col>
                <Col xs={24} md={5}>
                  <InputNumber
                    formik={formik}
                    fieldName={values.adjustments[index]?.mode === "TARGET" ? `adjustments[${index}].targetAmount` : `adjustments[${index}].amount`}
                    label={values.adjustments[index]?.mode === "TARGET" ? "payroll.fields.targetAmount" : "payroll.fields.amount"}
                    precision={2}
                  />
                  {(() => {
                    const adjustment = values.adjustments[index];
                    const basisLine = correctionBasis?.lines?.find((line) => line.employeeId === adjustment?.employeeId && line.componentId === adjustment?.componentId);
                    return basisLine ? <div className="-mt-2 mb-2 text-xs text-secondary-text">{t("payroll.fields.baseAmount", { defaultValue: "Joriy" })}: {basisLine.currentAmount}</div> : null;
                  })()}
                </Col>
                <Col xs={20} md={4}>
                  <InputTextArea
                    formik={formik}
                    fieldName={`adjustments[${index}].note`}
                    label="payroll.fields.note"
                    rows={1}
                  />
                </Col>
                <Col xs={4} md={1}>
                  <Button
                    type="text"
                    danger
                    icon={<Trash2 className="size-4" />}
                    onClick={() => removeAdjustment(index)}
                    className="mb-6"
                  />
                </Col>
              </Row>
            ))}
            {correctionBasis?.lines?.length ? <div className="mt-2 text-xs text-secondary-text">{t("payroll.documents.correctionBasisHint", { defaultValue: `${correctionBasis.lines.length} ta asosiy summa mavjud` })}</div> : null}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button onClick={handleClose} size="large" className="h-11!">
            {t("common.cancel")}
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={calculateMutation.isPending}
            className="h-11! min-w-48 font-semibold"
          >
            {t("payroll.documents.calculate")}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
