import type { FormikProps } from "formik";
import { Col, Form, Row } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import CounterpartySelect from "@/components/fields/CounterpartySelect";
import InputText from "@/components/fields/InputText";
import SelectCustom from "@/components/fields/SelectCustom";
import SelectDate from "@/components/fields/SelectDate";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import type { SaleDocForm } from "../types/form";

const col = { span: 24, sm: 12, lg: 8, xl: 6 };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <div className="mb-1.5 text-xs font-semibold text-secondary-text">{title}</div>
      <Row gutter={[12, 0]}>{children}</Row>
    </>
  );
}

/**
 * The sale's less used fields (1C «Дополнительно»): who ships and receives the goods and where, the
 * account to pay to, the buyer's power of attorney, the factura's own number, the export declaration.
 */
export default function SaleExtraFields({ formik }: { formik: FormikProps<SaleDocForm> }) {
  const { t } = useTranslation();
  return (
    <>
      <Section title={t("sale.extra.shipping")}>
        <Col {...col}>
          <CounterpartySelect kind="client" formik={formik} fieldName="consignorId" label="sale.extra.consignor" placeholder={t("sale.extra.consignorHint")} />
        </Col>
        <Col {...col}>
          <CounterpartySelect kind="client" formik={formik} fieldName="consigneeId" label="sale.extra.consignee" placeholder={t("sale.extra.consigneeHint")} />
        </Col>
        <Col {...col}>
          <InputText formik={formik} fieldName="deliveryAddress" label="sale.extra.deliveryAddress" />
        </Col>
        <Col {...col}>
          <SelectCustom
            path={selectListEndpoints.orgBankAccountsSelectList}
            formik={formik}
            fieldName="orgBankAccountId"
            label="sale.extra.orgBankAccount"
            placeholder={t("sale.extra.orgBankAccountHint")}
            search
          />
        </Col>
        <Col {...col}>
          <InputText formik={formik} fieldName="lotNumber" label="sale.extra.lotNumber" />
        </Col>
        {formik.values.responsibleName && (
          <Col {...col}>
            <Form.Item label={t("sale.extra.responsible")}>{formik.values.responsibleName}</Form.Item>
          </Col>
        )}
      </Section>
      {/* the buyer's agent's power (1C «Доверенность покупателя»): the ESF's empowerment */}
      <Section title={t("sale.buyerPower.title")}>
        <Col {...col}>
          <InputText formik={formik} fieldName="buyerEmpowermentNumber" label="sale.buyerPower.number" />
        </Col>
        <Col {...col}>
          <SelectDate formik={formik} fieldName="buyerEmpowermentDate" label={t("sale.buyerPower.date")} valueFormat="YYYY-MM-DD" clearable />
        </Col>
        <Col {...col}>
          <InputText formik={formik} fieldName="buyerAgentName" label="sale.buyerPower.agent" />
        </Col>
        <Col {...col}>
          <InputText formik={formik} fieldName="buyerAgentPinfl" label="sale.buyerPower.pinfl" />
        </Col>
      </Section>
      {/* 1C «Счет-фактура выданный»: a number and date of its own, else the sale's */}
      <Section title={t("sale.factura.title")}>
        <Col {...col}>
          <InputText formik={formik} fieldName="facturaNumber" label="sale.factura.number" />
        </Col>
        <Col {...col}>
          <SelectDate formik={formik} fieldName="facturaDate" label={t("sale.factura.date")} valueFormat="YYYY-MM-DD" clearable />
        </Col>
      </Section>
      {/* export at 0% (Tax Code art. 261): the cargo customs declaration the goods left under */}
      <Section title={t("sale.exportDeclaration.title")}>
        <Col {...col}>
          <InputText formik={formik} fieldName="exportDeclarationNumber" label="sale.exportDeclaration.number" />
        </Col>
        <Col {...col}>
          <SelectDate formik={formik} fieldName="exportDeclarationDate" label={t("sale.exportDeclaration.date")} valueFormat="YYYY-MM-DD" clearable />
        </Col>
      </Section>
    </>
  );
}
