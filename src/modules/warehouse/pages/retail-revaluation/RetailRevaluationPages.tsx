import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, DatePicker, Form, Input, InputNumber, Table, Tag } from "antd";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import dayjs, { type Dayjs } from "dayjs";
import SelectCustom from "@/components/fields/SelectCustom";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import { $axiosPrivate } from "@/services/AxiosService";
import { errorHandlers } from "@/utils/helpers/errorHandlers";

export const retailRevaluationPermissions = {
  view: "RETAIL_REVALUATION_VIEW",
  create: "RETAIL_REVALUATION_CREATE",
  confirm: "RETAIL_REVALUATION_CONFIRM",
  cancel: "RETAIL_REVALUATION_CANCEL",
} as const;

interface RevaluationLine {
  id?: number | null;
  productId: number | null;
  productName?: string | null;
  newPrice: number | null;
  quantity?: number;
  amount?: number;
}

interface Revaluation {
  id: number;
  docNumber: string;
  docDate: string;
  warehouseId: number;
  warehouseName?: string | null;
  comment?: string | null;
  totalAmount: number;
  statusId: number;
  lines: RevaluationLine[];
}

const endpoint = "/retail-revaluations";
const money = (value?: number | null) =>
  (value ?? 0).toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// every field of the form as tall as the shared select
const fieldHeight = { height: 38 };
const labelClass = "mb-2 block h-5 text-sm leading-5 font-medium";
// the shared select in the form row: its label and height the same as the fields beside it
const formSelectClass =
  "[&_.ant-form-item]:mb-0! [&_.ant-form-item-label]:mb-2! [&_.ant-form-item-label]:h-5! [&_.ant-form-item-label]:p-0! [&_.ant-form-item-label>label]:h-5! [&_.ant-form-item-label>label]:text-sm! [&_.ant-form-item-label>label]:leading-5! [&_.ant-form-item-label>label]:font-medium! [&_.ant-form-item-control-input]:min-h-0! [&_.ant-form-item-additional]:hidden!";
// a select inside a table row: only the control, centred with the cells beside it
const cellSelectClass =
  "[&_.ant-form-item]:mb-0! [&_.ant-form-item-label]:hidden! [&_.ant-form-item-control-input]:min-h-0! [&_.ant-form-item-additional]:hidden!";

function StatusTag({ statusId }: { statusId: number }) {
  const { t } = useTranslation();
  if (statusId === 2) return <Tag color="green">{t("retailRevaluation.posted")}</Tag>;
  if (statusId === 3) return <Tag color="red">{t("retailRevaluation.cancelled")}</Tag>;
  return <Tag>{t("retailRevaluation.draft")}</Tag>;
}

/** 1C «Переоценка товаров в рознице»: the list. */
export function RetailRevaluationListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ["retail-revaluations"],
    queryFn: async () => (await $axiosPrivate.get<Revaluation[]>(endpoint)).data,
  });

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Alert className="min-w-64 flex-1" showIcon type="info" message={t("retailRevaluation.hint")} />
        <div className="flex items-center gap-2">
          <PermissionCard permission={retailRevaluationPermissions.create}>
            <Button type="primary" icon={<Plus className="size-4" />} onClick={() => navigate("add")}>
              {t("common.create")}
            </Button>
          </PermissionCard>
          <Button icon={<RefreshCw className="size-4" />} loading={isFetching} onClick={() => void refetch()} />
        </div>
      </div>
      <Card className="overflow-hidden border border-border">
        <Table<Revaluation>
          rowKey="id"
          size="small"
          loading={isLoading}
          dataSource={data}
          scroll={{ x: 820 }}
          onRow={(row) => ({ onClick: () => navigate(String(row.id)), className: "cursor-pointer" })}
          columns={[
            { title: "№", dataIndex: "docNumber", width: 130 },
            { title: t("retailRevaluation.date"), dataIndex: "docDate", render: (v: string) => dayjs(v).format("DD.MM.YYYY HH:mm"), width: 160 },
            { title: t("retailRevaluation.store"), dataIndex: "warehouseName", ellipsis: true },
            { title: t("retailRevaluation.total"), dataIndex: "totalAmount", align: "right", render: money, width: 240 },
            { title: t("retailRevaluation.status"), dataIndex: "statusId", render: (v: number) => <StatusTag statusId={v} />, width: 140 },
          ]}
        />
      </Card>
    </div>
  );
}

/** 1C «Переоценка товаров в рознице»: the store, the date and the new prices. */
export function RetailRevaluationEditorPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { modal } = App.useApp();
  const { id } = useParams();
  const docId = id && id !== "add" ? Number(id) : null;
  const [docDate, setDocDate] = useState<Dayjs>(dayjs());
  const [warehouseId, setWarehouseId] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [lines, setLines] = useState<RevaluationLine[]>([{ productId: null, newPrice: null }]);
  const [busy, setBusy] = useState(false);

  const { data, refetch } = useQuery({
    queryKey: ["retail-revaluations", docId],
    queryFn: async () => (await $axiosPrivate.get<Revaluation>(`${endpoint}/${docId}`)).data,
    enabled: Boolean(docId),
  });

  useEffect(() => {
    if (!data) return;
    setDocDate(dayjs(data.docDate));
    setWarehouseId(data.warehouseId);
    setComment(data.comment ?? "");
    setLines(data.lines);
  }, [data]);

  const readOnly = Boolean(data && data.statusId !== 1);
  const body = () => ({
    docDate: docDate.format("YYYY-MM-DDTHH:mm:ss"),
    warehouseId,
    comment: comment || null,
    lines: lines.filter((line) => line.productId).map((line) => ({ productId: line.productId, newPrice: Number(line.newPrice) || 0 })),
  });

  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      await queryClient.invalidateQueries({ queryKey: ["retail-revaluations"] });
    } catch (error) {
      errorHandlers(error);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (docId) {
      await $axiosPrivate.put(`${endpoint}/${docId}`, body());
      return docId;
    }
    const { data: created } = await $axiosPrivate.post<number>(endpoint, body());
    return created;
  };

  return (
    <Form layout="vertical" component={false}>
      <div className="w-full space-y-3">
        <Card className="border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div>
                <div className="text-sm text-secondary-text">{t("retailRevaluation.title")}</div>
                <div className="text-lg font-semibold">{data?.docNumber ? `№ ${data.docNumber}` : t("payroll.common.newDocument")}</div>
              </div>
              {data && <StatusTag statusId={data.statusId} />}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!readOnly && (
                <PermissionCard permission={retailRevaluationPermissions.create}>
                  <Button
                    loading={busy}
                    onClick={() =>
                      void run(async () => {
                        const savedId = await save();
                        if (!docId) navigate(`../${savedId}`, { relative: "path", replace: true });
                        else await refetch();
                      }, t("retailRevaluation.saved"))
                    }
                  >
                    {t("retailRevaluation.saveDraft")}
                  </Button>
                </PermissionCard>
              )}
              {!readOnly && (
                <PermissionCard permission={retailRevaluationPermissions.confirm}>
                  <Button
                    type="primary"
                    loading={busy}
                    onClick={() =>
                      void run(async () => {
                        const savedId = await save();
                        await $axiosPrivate.post(`${endpoint}/${savedId}/confirm`);
                        if (!docId) navigate(`../${savedId}`, { relative: "path", replace: true });
                        else await refetch();
                      }, t("retailRevaluation.postedMessage"))
                    }
                  >
                    {t("retailRevaluation.post")}
                  </Button>
                </PermissionCard>
              )}
              {data?.statusId === 2 && (
                <PermissionCard permission={retailRevaluationPermissions.cancel}>
                  <Button
                    danger
                    loading={busy}
                    onClick={() =>
                      modal.confirm({
                        title: t("retailRevaluation.cancelConfirm"),
                        okButtonProps: { danger: true },
                        onOk: () =>
                          run(async () => {
                            await $axiosPrivate.post(`${endpoint}/${docId}/cancel`);
                            await refetch();
                          }, t("retailRevaluation.cancelledMessage")),
                      })
                    }
                  >
                    {t("retailRevaluation.cancel")}
                  </Button>
                </PermissionCard>
              )}
            </div>
          </div>
        </Card>

        <Card className="border border-border p-4">
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-[220px_minmax(240px,1fr)_minmax(280px,1.5fr)]">
            <div>
              <label className={labelClass}>{t("retailRevaluation.date")}</label>
              <DatePicker
                className="w-full"
                style={fieldHeight}
                showTime
                format="DD.MM.YYYY HH:mm"
                value={docDate}
                disabled={readOnly}
                onChange={(value) => value && setDocDate(value)}
              />
            </div>
            <div className={formSelectClass}>
              <SelectCustom
                label="retailRevaluation.store"
                fieldName="warehouseId"
                path={selectListEndpoints.warehousesSelectList}
                value={warehouseId}
                disabled={readOnly}
                marginBottom="mb-0"
                onChange={(value) => setWarehouseId(Number(value) || null)}
              />
            </div>
            <div className="md:col-span-2 xl:col-span-1">
              <label className={labelClass}>{t("retailRevaluation.comment")}</label>
              <Input style={fieldHeight} value={comment} disabled={readOnly} onChange={(event) => setComment(event.target.value)} />
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden border border-border">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="font-semibold">{t("retailRevaluation.linesTitle")}</div>
            {!readOnly && (
              <Button icon={<Plus className="size-4" />} onClick={() => setLines((current) => [...current, { productId: null, newPrice: null }])}>
                {t("retailRevaluation.addLine")}
              </Button>
            )}
          </div>
          <Table<RevaluationLine>
            rowKey={(_, index) => String(index)}
            size="small"
            pagination={false}
            dataSource={lines}
            scroll={{ x: 860 }}
            columns={[
              {
                title: t("retailRevaluation.product"),
                render: (_, line, index) =>
                  readOnly ? (
                    line.productName
                  ) : (
                    <div className={cellSelectClass}>
                      <SelectCustom
                        fieldName={`product-${index}`}
                        path={selectListEndpoints.productsSelectList}
                        value={line.productId}
                        search
                        marginBottom="mb-0"
                        onChange={(value) =>
                          setLines((current) => current.map((row, i) => (i === index ? { ...row, productId: Number(value) || null } : row)))
                        }
                      />
                    </div>
                  ),
              },
              {
                title: t("retailRevaluation.newPrice"),
                width: 190,
                align: "right",
                render: (_, line, index) => (
                  <InputNumber
                    min={0}
                    disabled={readOnly}
                    className="w-full! [&_input]:h-9! [&_input]:text-right!"
                    value={line.newPrice}
                    onChange={(value) =>
                      setLines((current) => current.map((row, i) => (i === index ? { ...row, newPrice: value } : row)))
                    }
                  />
                ),
              },
              {
                title: t("retailRevaluation.quantity"),
                dataIndex: "quantity",
                align: "right",
                width: 140,
                render: (value?: number) => value ?? "—",
              },
              {
                title: t("retailRevaluation.amount"),
                dataIndex: "amount",
                align: "right",
                width: 170,
                render: (value?: number) => (value == null ? "—" : money(value)),
              },
              {
                key: "remove",
                width: 52,
                align: "center",
                render: (_, __, index) =>
                  !readOnly && (
                    <Button
                      size="small"
                      danger
                      type="text"
                      icon={<Trash2 className="size-4" />}
                      onClick={() => setLines((current) => current.filter((_, i) => i !== index))}
                    />
                  ),
              },
            ]}
          />
          {data && data.statusId === 2 && (
            <div className="flex justify-end gap-3 border-t border-border px-4 py-3 font-semibold">
              <span>{t("retailRevaluation.total")}:</span>
              <span>{money(data.totalAmount)}</span>
            </div>
          )}
        </Card>
      </div>
    </Form>
  );
}
