import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Descriptions, Modal, Skeleton, Table, Tag } from "antd";
import { useTranslation } from "react-i18next";
import dayjs from "@/config/dayjs";
import { numberSpacing } from "@/utils/utils";
import { incomingApi, type PurchasePreview } from "./api";

const money = (value?: number | null) => (value == null ? "—" : numberSpacing(value));
const day = (value?: string | null) => (value ? dayjs(value).format("DD.MM.YYYY") : "—");

/** The purchase the invoice would become. Nothing is written until the user agrees. */
export default function AcceptPreviewModal({ id, onAccept, onClose }: { id: number; onAccept: () => void; onClose: () => void }) {
  const { t } = useTranslation();
  const { data, isLoading, error } = useQuery({
    queryKey: ["edo-incoming", "preview", id],
    queryFn: () => incomingApi.preview(id),
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const fresh = <Tag className="m-0 ml-2" color="gold">{t("edoIncoming.preview.new")}</Tag>;

  return (
    <Modal
      open
      centered
      width={1120}
      title={data ? t("edoIncoming.preview.title", { number: data.number ?? "—", date: day(data.date) }) : t("edoIncoming.preview.loading")}
      onCancel={onClose}
      footer={
        <>
          <Button onClick={onClose}>{t("common.close")}</Button>
          <Button type="primary" disabled={!data} onClick={onAccept}>
            {t(data?.question ? "edoIncoming.preview.acceptAndAnswer" : "edoIncoming.preview.accept")}
          </Button>
        </>
      }
    >
      {isLoading ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : !data ? (
        <Alert
          type="error"
          showIcon
          message={t("edoIncoming.preview.failed")}
          description={(error as { response?: { data?: { detail?: string } } } | null)?.response?.data?.detail}
        />
      ) : (
        <div className="space-y-4">
          <Alert type="info" showIcon message={t("edoIncoming.preview.notSaved")} />
          {data.question && (
            <Alert
              type="warning"
              showIcon
              message={t(`edoIncoming.questions.${data.question}`, { number: data.number, defaultValue: t("edoIncoming.questions.ERROR") })}
            />
          )}
          <Descriptions
            size="small"
            column={2}
            items={[
              { key: "s", label: t("edoIncoming.seller"), children: <>{data.supplierName ?? "—"} ({data.supplierTin}){data.isNewSupplier && fresh}</> },
              { key: "c", label: t("edoIncoming.preview.contract"), children: <>{data.contractNumber ? `№ ${data.contractNumber}, ${day(data.contractDate)}` : "—"}{data.isNewContract && fresh}</> },
              ...(data.lines.some((x) => !x.isService) ? [{ key: "w", label: t("edoIncoming.preview.warehouse"), children: data.warehouseName ?? "—" }] : []),
            ]}
          />
          <Table<PurchasePreview["lines"][number]>
            size="small"
            rowKey={(x) => data.lines.indexOf(x)}
            dataSource={data.lines}
            pagination={false}
            scroll={{ x: 1000, y: "45vh" }}
            columns={[
              {
                title: t("edoIncoming.preview.product"),
                key: "product",
                render: (_, x) => (
                  <div>
                    <div>
                      {x.productName ?? x.sellerName ?? "—"}
                      {x.isNewProduct && fresh}
                      {x.isService && <Tag className="m-0 ml-2" color="purple">{t("edoIncoming.contents.SERVICE")}</Tag>}
                      {!x.productName && <Tag className="m-0 ml-2" color="orange">{t("edoIncoming.preview.unknown")}</Tag>}
                    </div>
                    <div className="text-xs text-secondary-text">
                      {[x.productName && x.productName !== x.sellerName ? t("edoIncoming.preview.inInvoice", { name: x.sellerName }) : null, x.mxik, x.markCount > 0 ? t("edoIncoming.preview.marks", { count: x.markCount }) : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                ),
              },
              { title: t("edoIncoming.preview.quantity"), key: "q", width: 120, align: "right", render: (_, x) => `${money(x.quantity)} ${x.packageName ?? ""}` },
              { title: t("edoIncoming.preview.price"), dataIndex: "unitPrice", width: 130, align: "right", render: money },
              { title: t("edoIncoming.withoutVat"), dataIndex: "netAmount", width: 140, align: "right", render: money },
              { title: t("edoIncoming.preview.vat"), key: "v", width: 140, align: "right", render: (_, x) => `${money(x.vatAmount)}${x.vatRate ? ` (${x.vatRate}%)` : ""}` },
              { title: t("edoIncoming.total"), dataIndex: "total", width: 140, align: "right", render: money },
            ]}
          />
          <div className="text-right">
            {t("edoIncoming.withoutVat")}: <b>{money(data.netAmount)}</b> · {t("edoIncoming.preview.vat")}: <b>{money(data.vatAmount)}</b> · {t("edoIncoming.total")}: <b>{money(data.total)}</b>
          </div>
        </div>
      )}
    </Modal>
  );
}
