import { useRef, useState } from "react";
import { Button, Col, Form, Row, Select, Switch } from "antd";
import type { FormikProps } from "formik";
import { useTranslation } from "react-i18next";
import InputNumberFormat from "@/components/fields/InputNumber";
import InputText from "@/components/fields/InputText";
import SelectCustom from "@/components/fields/SelectCustom";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import MxikField, { MxikPackageSelect } from "@/shared/mxik/MxikField";
import { filledByMxik, mxikProductPatch, unitIdOfPackage, useMxikUnits, type MxikFilled, type MxikItem, type MxikPackage } from "@/shared/mxik/mxik";
import { accountLabel, useProductKinds } from "@/shared/productAccounts";
import TaxBenefitCodeSelect from "@/shared/taxBenefits/TaxBenefitCodeSelect";
import { NO_VAT_RATE_ID } from "../types/form";
import type { ProductRecord } from "../types/type";

// inv_product_kind: goods and services, the kinds a product saved without one is read as
const GOODS_KIND_ID = 1;
const SERVICE_KIND_ID = 7;

interface ProductFieldsProps {
  formik: FormikProps<ProductRecord>;
  isService: boolean;
  isNew: boolean;
}

/** The product's own fields, the same wherever a product is entered or opened. */
export default function ProductFields({ formik, isService, isNew }: ProductFieldsProps) {
  const { t } = useTranslation();
  const { values } = formik;
  const { data: kinds = [], isLoading: kindsLoading } = useProductKinds();
  const { data: mxikUnits = [] } = useMxikUnits();
  const [packages, setPackages] = useState<MxikPackage[]>([]);

  const kindOptions = kinds
    .filter((kind) => kind.isService === isService)
    .map((kind) => ({ value: kind.id, label: kind.name }));
  const kindId = values.productKindId ?? (isService ? SERVICE_KIND_ID : GOODS_KIND_ID);
  const kind = kinds.find((item) => item.id === kindId);

  const filled = useRef<MxikFilled | null>(null);
  const applyMxik = (item: MxikItem, barcode: string | null) => {
    setPackages(item.packages);
    void formik.setValues((current) => {
      const patch = mxikProductPatch(item, current, mxikUnits, barcode, filled.current);
      filled.current = filledByMxik(patch, current, filled.current);
      return {
        ...current,
        ...patch,
        // the classifier marks the code as one whose goods carry a marking; a product that exists
        // may already have moved without one, so it is left to the user
        isPieceTracked: isNew && !isService && item.requiresMarking ? true : current.isPieceTracked,
      };
    });
  };

  return (
    <Row gutter={12}>
      <Col span={24} md={12}>
        <InputText label="products.fields.name" formik={formik} fieldName="name" />
      </Col>
      <Col span={24} md={12}>
        <SelectCustom
          label="productCard.group"
          path={selectListEndpoints.productGroupsSelectList}
          formik={formik}
          fieldName="productGroupId"
          getFieldName="productGroupName"
          search
        />
      </Col>
      <Col span={24} md={12}>
        <MxikField label="products.fields.mxik" formik={formik} onResolved={applyMxik} />
      </Col>
      {packages.length > 1 ? (
        <Col span={24} md={12}>
          <MxikPackageSelect
            packages={packages}
            value={values.packageCode}
            onChange={(pack) =>
              void formik.setValues((current) => ({
                ...current,
                packageCode: pack.code,
                packageName: pack.name,
                // the unit of a product that exists is the one its stock is kept in
                unitId: isNew ? (unitIdOfPackage(pack, mxikUnits) ?? current.unitId) : current.unitId,
              }))
            }
          />
        </Col>
      ) : (
        <>
          <Col span={24} md={6}>
            <InputText label="products.fields.packageCode" formik={formik} fieldName="packageCode" />
          </Col>
          <Col span={24} md={6}>
            <InputText label="products.fields.packageName" formik={formik} fieldName="packageName" />
          </Col>
        </>
      )}
      <Col span={24} md={12}>
        <SelectCustom
          label="products.fields.unit"
          path={selectListEndpoints.unitsSelectList}
          createWith="unit"
          formik={formik}
          fieldName="unitId"
          getFieldName="unitName"
        />
      </Col>
      {/* The kind (1C «Вид номенклатуры») says which account keeps the item: goods 2910,
          materials 1010, finished products 2810 ... A service is always a service. */}
      <Col span={24} md={12}>
        <Form.Item
          label={t("products.fields.productKind")}
          tooltip={t("products.fields.productKindHint")}
          extra={
            kind?.stockAccount
              ? t("products.fields.productKindAccount", { account: accountLabel(kind.stockAccount) })
              : kind?.stockAccountNumber
                ? t("products.fields.productKindAccountMissing", { number: kind.stockAccountNumber })
                : undefined
          }
        >
          <Select
            loading={kindsLoading}
            value={kindId}
            onChange={(value: number) => void formik.setFieldValue("productKindId", value)}
            options={kindOptions}
          />
        </Form.Item>
      </Col>
      <Col span={24} md={12}>
        <InputText label="products.fields.barcode" formik={formik} fieldName="barcode" />
      </Col>
      <Col span={24} md={12}>
        <InputText label="products.fields.article" formik={formik} fieldName="article" />
      </Col>
      <Col span={24} md={12}>
        <SelectCustom
          label="products.fields.defaultVatRate"
          path={selectListEndpoints.vatRatesSelectList}
          formik={formik}
          fieldName="defaultVatRateId"
          search
          clearable
        />
      </Col>
      {values.defaultVatRateId === NO_VAT_RATE_ID && (
        <Col span={24} md={12}>
          <Form.Item label={t("taxBenefitCodes.productField")} tooltip={t("taxBenefitCodes.productHint")}>
            <TaxBenefitCodeSelect
              value={values.vatBenefitCodeId ?? null}
              onChange={(value) => void formik.setFieldValue("vatBenefitCodeId", value)}
            />
          </Form.Item>
        </Col>
      )}
      {!isService && (
        <Col span={24} md={12}>
          <InputNumberFormat label="products.fields.minStock" formik={formik} fieldName="minStock" min={0} />
        </Col>
      )}
      <Col span={24}>
        <InputText label="products.fields.description" formik={formik} fieldName="description" />
      </Col>
      {!isNew && (
        <Col span={24} md={12}>
          <SelectCustom
            label="products.fields.status"
            path={selectListEndpoints.statesSelectList}
            formik={formik}
            fieldName="stateId"
          />
        </Col>
      )}
      {/* Marked goods keep one row per unit, each with its own code; unmarked goods
          are kept by quantity. A service has no units, so it is not asked. */}
      {!isService && (
        <Col span={24} md={12}>
          <Form.Item label={t("products.fields.pieceTracked")}>
            <div className="flex items-center gap-2">
              <Switch
                checked={Boolean(values.isPieceTracked)}
                onChange={(checked) => void formik.setFieldValue("isPieceTracked", checked)}
              />
              <span className="text-xs text-secondary-text">
                {t(values.isPieceTracked ? "products.messages.pieceTrackedOn" : "products.messages.pieceTrackedOff")}
              </span>
            </div>
          </Form.Item>
        </Col>
      )}
      <Col span={24}>
        <div className="mb-3 flex flex-wrap gap-2">
          <Button
            type={values.isSold ? "primary" : "default"}
            onClick={() => void formik.setFieldValue("isSold", !values.isSold)}
          >
            {values.isSold ? t("products.fields.sold") : t("products.fields.notSold")}
          </Button>
          <Button
            type={values.isPurchased ? "primary" : "default"}
            onClick={() => void formik.setFieldValue("isPurchased", !values.isPurchased)}
          >
            {values.isPurchased ? t("products.fields.purchased") : t("products.fields.notPurchased")}
          </Button>
        </div>
      </Col>
    </Row>
  );
}
