import { useState } from "react";
import { InputNumber, Modal, Radio, Select, Table } from "antd";
import { useTranslation } from "react-i18next";
import { numberSpacing } from "@/utils/utils";
import type { SaleSelectedProduct } from "../types/type";
import { changedPrice, type LineChange } from "../utils/changeLines";

const steps = [1, 10, 100, 1000];

/** 1C «Изменить»: one change of the price or the VAT rate over the ticked lines, shown before it is made. */
export default function SaleChangeLinesModal({
  lines,
  vatPayer,
  vatRates,
  docCost,
  onApply,
  onClose,
}: {
  lines: SaleSelectedProduct[];
  vatPayer: boolean;
  vatRates: { value: number; label: string }[];
  docCost: (cost: number) => number;
  onApply: (keys: string[], change: LineChange) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<LineChange["kind"]>("costPlus");
  const [percent, setPercent] = useState<number | null>(null);
  const [step, setStep] = useState(100);
  const [vatRateId, setVatRateId] = useState<number | null>(null);
  const [keys, setKeys] = useState<string[]>(() => lines.map((line) => line.rowKey ?? ""));

  const change: LineChange | null =
    kind === "round"
      ? { kind, step }
      : kind === "vatRate"
        ? vatRateId === null ? null : { kind, vatRateId }
        : percent === null ? null : { kind, percent };

  return (
    <Modal
      open
      width={860}
      title={t("sale.change.title")}
      okText={t("sale.change.apply")}
      cancelText={t("common.cancel")}
      okButtonProps={{ disabled: !change || keys.length === 0 }}
      onOk={() => change && onApply(keys, change)}
      onCancel={onClose}
    >
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Radio.Group
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          options={[
            { value: "costPlus", label: t("sale.change.costPlus") },
            { value: "percent", label: t("sale.change.percent") },
            { value: "round", label: t("sale.change.round") },
            ...(vatPayer ? [{ value: "vatRate", label: t("sale.change.vatRate") }] : []),
          ]}
        />
        {(kind === "costPlus" || kind === "percent") && (
          <InputNumber autoFocus className="w-32" suffix="%" min={-99} max={10000} precision={2} value={percent} onChange={(value) => setPercent(value === null ? null : Number(value))} />
        )}
        {kind === "round" && (
          <Select className="w-28" value={step} onChange={(value: number) => setStep(value)} options={steps.map((value) => ({ value, label: numberSpacing(value) }))} />
        )}
        {kind === "vatRate" && (
          <Select className="w-44" value={vatRateId} onChange={setVatRateId} options={vatRates} placeholder={t("sale.change.vatRate")} />
        )}
      </div>
      <Table<SaleSelectedProduct>
        size="small"
        rowKey={(line) => line.rowKey ?? ""}
        dataSource={lines}
        pagination={false}
        scroll={{ y: 360 }}
        rowSelection={{ selectedRowKeys: keys, onChange: (next) => setKeys(next as string[]) }}
        columns={[
          { title: t("sale.fields.product"), dataIndex: "productName", ellipsis: true },
          { title: t("sale.fields.quantity"), dataIndex: "quantity", width: 90, align: "right", render: (value: number) => numberSpacing(value) },
          { title: t("warehouse.fields.costPrice"), width: 130, align: "right", render: (_, line) => numberSpacing(docCost(line.costPrice), undefined, true) },
          { title: t("sale.change.priceNow"), width: 130, align: "right", render: (_, line) => numberSpacing(line.unitPrice, undefined, true) },
          {
            title: t("sale.change.priceNext"),
            width: 130,
            align: "right",
            render: (_, line) => {
              const next = change && keys.includes(line.rowKey ?? "") ? changedPrice(change, line.unitPrice, docCost(line.costPrice)) : null;
              return next === null ? "—" : <b>{numberSpacing(next, undefined, true)}</b>;
            },
          },
        ]}
      />
    </Modal>
  );
}
