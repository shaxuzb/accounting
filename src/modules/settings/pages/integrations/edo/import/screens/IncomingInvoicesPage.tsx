import { filterByLabel } from "@/shared/utils/foldUz";
import { Alert, Button, DatePicker, Empty, Popconfirm, Select, Skeleton, Switch, Table, Tabs, Tag, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import Card from "@/components/ui/card/Card";
import dayjs from "@/config/dayjs";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { numberSpacing } from "@/utils/utils";
import { incomingApi, incomingKeys, type AwaitingDocument, type IncomingDocument, type IncomingInvoices, type ProductQuestion } from "../incoming/api";
import AcceptPreviewModal from "../incoming/AcceptPreviewModal";
import SignDocumentModal from "../incoming/SignDocumentModal";
import EdoDocumentModal from "../../components/EdoDocumentModal";
import { documentTypeName } from "../../utils/documentType";
import { openOnRowClick } from "../../utils/rowClick";
import { extraCostPath, extraCostPermissions } from "@/modules/extraCosts/constants";
import { useAppSelector } from "@/store/hooks";

const loginPath = "/main/settings/integrations/edo?returnTo=/main/settings/integrations/edo/import";
const stateColor: Record<IncomingDocument["state"], string> = {
  NEW: "blue",
  QUESTION: "orange",
  DRAFT: "green",
  EXTRA_COST: "green",
  DOUBLE: "red",
  EXISTS: "default",
  WORKING: "processing",
  SKIPPED: "default",
  ERROR: "red",
};
const contentColor = { GOODS: "blue", SERVICE: "purple", MIXED: "cyan" } as const;
const day = (value?: string | null) => (value ? dayjs(value).format("DD.MM.YYYY") : "—");
const money = (value?: number | null) => (value == null ? "—" : numberSpacing(value));

/** Incoming invoices: sign or reject, take into purchases or put aside, answer what the program is not sure of. */
export default function IncomingInvoicesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string>();
  const [selected, setSelected] = useState<number[]>([]);
  const [signing, setSigning] = useState<{ document: AwaitingDocument; action: "accept" | "reject" }>();

  const canExtraCost = useAppSelector((x) => x.auth.user?.user.permissions?.includes(extraCostPermissions.create) ?? false);
  const [previewing, setPreviewing] = useState<number>();
  const [opened, setOpened] = useState<IncomingDocument>();
  const [openedUnsigned, setOpenedUnsigned] = useState<AwaitingDocument>();

  const query = useQuery({
    queryKey: incomingKeys.list,
    queryFn: incomingApi.get,
    refetchInterval: (x) => (x.state.data?.isRunning || x.state.data?.documents.some((d) => d.state === "WORKING") ? 3000 : false),
  });
  const data = query.data;
  const awaiting = useQuery({
    queryKey: incomingKeys.awaiting,
    queryFn: incomingApi.awaiting,
    enabled: data?.isSignedIn === true && data.provider === "DIDOX",
  });

  const store = (next: IncomingInvoices) => {
    queryClient.setQueryData(incomingKeys.list, next);
    setSelected([]);
  };
  const options = { onSuccess: store, onError: errorHandlers };
  const run = useMutation({ mutationFn: incomingApi.run, ...options });
  const settings = useMutation({ mutationFn: incomingApi.saveSettings, ...options });
  const accept = useMutation({ mutationFn: incomingApi.accept, ...options });
  const answer = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "SAME" | "CREATE" | "SKIP" }) => incomingApi.answerDocument(id, action),
    ...options,
  });
  const product = useMutation({ mutationFn: incomingApi.answerProduct, ...options });
  const busy = accept.isPending || answer.isPending || product.isPending || data?.isRunning === true;

  // drafts are made in the background after an answer: ask again shortly
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy) {
      const timer = window.setTimeout(() => void queryClient.invalidateQueries({ queryKey: incomingKeys.list }), 2500);
      wasBusy.current = busy;
      return () => window.clearTimeout(timer);
    }
    wasBusy.current = busy;
  }, [busy, queryClient]);

  if (query.isLoading) return <Skeleton active />;
  if (!data) return <Alert type="error" showIcon message={t("edoIncoming.loadFailed")} action={<Button onClick={() => void query.refetch()}>{t("edoIncoming.refresh")}</Button>} />;
  if (!data.isSupported)
    return <Alert type="info" showIcon message={t("edoIncoming.notSupported")} action={<Button onClick={() => navigate("..")}>{t("edoIncoming.connect")}</Button>} />;

  const documents = data.documents;
  const fresh = documents.filter((x) => x.state === "NEW");
  const questions = documents.filter((x) => x.state === "QUESTION" || x.state === "DOUBLE" || x.state === "ERROR");
  // the goods are asked once, not on every invoice they are in
  const documentQuestions = questions.filter((x) => !["AUTO_PRODUCT", "AUTO_UNIT", "AUTO_VAT", "AUTO_PIECE_TRACKING"].includes(x.question ?? "") || x.state !== "QUESTION");
  const accepted = documents.filter((x) => x.state === "DRAFT" || x.state === "EXTRA_COST" || x.state === "WORKING");
  const others = documents.filter((x) => x.state === "EXISTS" || x.state === "SKIPPED");
  const unsigned = awaiting.data ?? [];
  const questionCount = documentQuestions.length + data.products.length;

  const common: TableColumnsType<IncomingDocument> = [
    { title: t("edoIncoming.date"), dataIndex: "date", width: 110, render: day },
    { title: t("edoIncoming.number"), dataIndex: "number", width: 130, render: (x: string) => x || "—" },
    {
      title: t("edoIncoming.type"),
      dataIndex: "content",
      width: 150,
      filters: (["GOODS", "SERVICE", "MIXED"] as const).map((x) => ({ value: x, text: t(`edoIncoming.contents.${x}`) })),
      onFilter: (value, x) => x.content === value,
      render: (_, x) => (
        <div className="flex flex-wrap gap-1">
          {x.content && <Tag className="m-0" color={contentColor[x.content]}>{t(`edoIncoming.contents.${x.content}`)}</Tag>}
          {x.isCorrection && <Tag className="m-0" color="orange">{t("edoIncoming.correction")}</Tag>}
        </div>
      ),
    },
    {
      title: t("edoIncoming.seller"),
      dataIndex: "sellerName",
      render: (_, x) => (
        <div>
          <div>{x.sellerName ?? "—"}</div>
          <div className="text-xs text-secondary-text">{x.sellerTin}</div>
        </div>
      ),
    },
    { title: t("edoIncoming.total"), dataIndex: "total", width: 160, align: "right", render: money },
  ];
  const extraCostButton = (x: IncomingDocument, size: "small" | "middle" = "small") =>
    canExtraCost && x.content === "SERVICE" && (x.total ?? 0) > 0 ? (
      <Tooltip title={t("edoIncoming.extraCostHint")}>
        <Button size={size} disabled={busy} onClick={() => navigate(`${extraCostPath}/new?edo=${x.id}`)}>
          {t("edoIncoming.extraCost")}
        </Button>
      </Tooltip>
    ) : null;
  const purchase = (x: IncomingDocument) =>
    x.extraCostId ? (
      <Link className="text-brand" to={`${extraCostPath}/${x.extraCostId}`}>
        {t("edoIncoming.extraCost")} № {x.extraCostNumber} · {day(x.extraCostDate)} · {money(x.extraCostAmount)} ({t("edoIncoming.withoutVat")})
      </Link>
    ) : x.purchaseId ? (
      <Link className="text-brand" to={`/main/purchases/purchase/${x.purchaseId}`}>
        № {x.purchaseNumber} · {day(x.purchaseDate)} · {money(x.purchaseTotal)} ({t("edoIncoming.withoutVat")})
      </Link>
    ) : (
      "—"
    );
  const state: TableColumnsType<IncomingDocument>[number] = {
    title: t("edoIncoming.state"),
    dataIndex: "state",
    width: 170,
    render: (x: IncomingDocument["state"]) => <Tag color={stateColor[x]}>{t(`edoIncoming.states.${x}`)}</Tag>,
  };
  const table = (rows: IncomingDocument[], columns: TableColumnsType<IncomingDocument>, selectable = false) => (
    <Table
      size="small"
      rowKey="id"
      dataSource={rows}
      onRow={(x) => openOnRowClick(() => setOpened(x))}
      columns={columns}
      scroll={{ x: 1100 }}
      pagination={{ defaultPageSize: 20, showSizeChanger: true, hideOnSinglePage: true }}
      rowSelection={selectable ? { selectedRowKeys: selected, onChange: (keys) => setSelected(keys as number[]) } : undefined}
    />
  );

  const items = [
    {
      key: "new",
      label: `${t("edoIncoming.tabs.new")} (${fresh.length})`,
      children: (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Popconfirm title={t("edoIncoming.acceptSelectedConfirm", { count: selected.length })} disabled={selected.length === 0} onConfirm={() => accept.mutate(selected)}>
              <Button type="primary" disabled={selected.length === 0 || data.isRunning} loading={accept.isPending}>
                {t("edoIncoming.acceptSelected", { count: selected.length })}
              </Button>
            </Popconfirm>
            <span className="text-sm text-secondary-text">{t("edoIncoming.acceptHint")} {t("edoIncoming.serviceHint")}</span>
          </div>
          {table(
            fresh,
            [
              ...common,
              {
                title: "",
                key: "actions",
                width: 340,
                render: (_, x) => (
                  <div className="flex gap-2">
                    <Button size="small" type="primary" disabled={busy} onClick={() => setPreviewing(x.id)}>
                      {t("edoIncoming.accept")}
                    </Button>
                    <Popconfirm title={t("edoIncoming.skipConfirm")} onConfirm={() => answer.mutate({ id: x.id, action: "SKIP" })}>
                      <Button size="small" disabled={busy}>
                        {t("edoIncoming.skip")}
                      </Button>
                    </Popconfirm>
                    {extraCostButton(x)}
                  </div>
                ),
              },
            ],
            true,
          )}
        </div>
      ),
    },
    {
      key: "unsigned",
      label: `${t("edoIncoming.tabs.unsigned")} (${data.isSignedIn ? unsigned.length : "?"})`,
      children: !data.isSignedIn ? (
        <Empty description={t("edoIncoming.signInToSee")} />
      ) : (
        <Table<AwaitingDocument>
          size="small"
          rowKey="id"
          loading={awaiting.isLoading}
          dataSource={unsigned}
          onRow={(x) => openOnRowClick(() => setOpenedUnsigned(x))}
          scroll={{ x: 900 }}
          pagination={{ defaultPageSize: 20, hideOnSinglePage: true }}
          columns={[
            { title: t("edoIncoming.date"), dataIndex: "date", width: 110, render: day },
            { title: t("edoIncoming.number"), dataIndex: "number", width: 130, render: (x) => x || "—" },
            { title: t("edoIncoming.type"), dataIndex: "documentType", width: 170, render: (x: string) => documentTypeName(t, x) },
            {
              title: t("edoIncoming.seller"),
              dataIndex: "sellerName",
              render: (_, x) => (
                <div>
                  <div>{x.sellerName ?? "—"}</div>
                  <div className="text-xs text-secondary-text">{x.sellerTin}</div>
                </div>
              ),
            },
            { title: t("edoIncoming.total"), dataIndex: "total", width: 160, align: "right", render: money },
            {
              title: "",
              key: "actions",
              width: 210,
              render: (_, x) => (
                <div className="flex gap-2">
                  <Button size="small" type="primary" onClick={() => setSigning({ document: x, action: "accept" })}>
                    {t("edoIncoming.sign.accept")}
                  </Button>
                  <Button size="small" danger onClick={() => setSigning({ document: x, action: "reject" })}>
                    {t("edoIncoming.sign.reject")}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      ),
    },
    {
      key: "questions",
      label: `${t("edoIncoming.tabs.questions")} (${questionCount})`,
      children:
        questionCount === 0 ? (
          <Empty description={t("edoIncoming.noQuestions")} />
        ) : (
          <div className="space-y-5">
            {data.products.map((x) => (
              <ProductQuestionRow
                key={x.lineIds.join()}
                question={x}
                busy={busy}
                onAnswer={(body) => product.mutate({ lineIds: x.lineIds, ...body })}
              />
            ))}
            {documentQuestions.length > 0 &&
              table(documentQuestions, [
                ...common,
                {
                  title: t("edoIncoming.why"),
                  key: "why",
                  render: (_, x) => (
                    <div className="space-y-1">
                      <div>
                        {t(`edoIncoming.questions.${x.state === "QUESTION" ? x.question : x.state}`, {
                          number: x.correctsNumber ?? x.number,
                          defaultValue: t("edoIncoming.questions.ERROR"),
                        })}
                      </div>
                      {x.purchaseId && <div className="text-sm">{purchase(x)}</div>}
                    </div>
                  ),
                },
                {
                  title: "",
                  key: "actions",
                  width: 260,
                  render: (_, x) =>
                    x.state === "DOUBLE" ? null : (
                      <div className="flex flex-wrap gap-2">
                        {x.question === "AUTO_POSSIBLE_PURCHASE" && (
                          <Button size="small" type="primary" disabled={busy} onClick={() => answer.mutate({ id: x.id, action: "SAME" })}>
                            {t("edoIncoming.same")}
                          </Button>
                        )}
                        {(x.question === "AUTO_POSSIBLE_PURCHASE" || x.question === "AUTO_CORRECTED_LATER" || (x.question === "AUTO_CORRECTION" && (x.total ?? 0) > 0)) && (
                          <Button size="small" disabled={busy} onClick={() => answer.mutate({ id: x.id, action: "CREATE" })}>
                            {t("edoIncoming.create")}
                          </Button>
                        )}
                        <Popconfirm title={t("edoIncoming.skipConfirm")} onConfirm={() => answer.mutate({ id: x.id, action: "SKIP" })}>
                          <Button size="small" disabled={busy}>
                            {t("edoIncoming.skip")}
                          </Button>
                        </Popconfirm>
                      </div>
                    ),
                },
              ])}
          </div>
        ),
    },
    {
      key: "accepted",
      label: `${t("edoIncoming.tabs.accepted")} (${accepted.length})`,
      children: table(accepted, [...common, state, { title: t("edoIncoming.purchase"), key: "purchase", render: (_, x) => purchase(x) }]),
    },
    {
      key: "others",
      label: `${t("edoIncoming.tabs.others")} (${others.length})`,
      children: table(others, [
        ...common,
        state,
        {
          title: t("edoIncoming.purchase"),
          key: "purchase",
          render: (_, x) =>
            x.state === "SKIPPED" ? (
              <Button size="small" disabled={busy} onClick={() => setPreviewing(x.id)}>
                {t("edoIncoming.accept")}
              </Button>
            ) : (
              purchase(x)
            ),
        },
      ]),
    },
  ];

  return (
    <div className="space-y-4">
      <SettingsCard key={`${data.importFrom}-${data.warehouseId}-${data.isEnabled}`} data={data} saving={settings.isPending} onSave={(x) => settings.mutate(x)}>
        {data.isEnabled && (
          <Button icon={<RefreshCw className="size-4" />} loading={run.isPending || data.isRunning} disabled={!data.isSignedIn} onClick={() => { run.mutate(); void awaiting.refetch(); }}>
            {t("edoIncoming.refresh")}
          </Button>
        )}
      </SettingsCard>
      {data.isEnabled && !data.isSignedIn && (
        <Alert type="warning" showIcon message={t("edoIncoming.notSignedIn")} action={<Button type="primary" onClick={() => navigate(loginPath)}>{t("edoIncoming.signIn")}</Button>} />
      )}
      {data.errorCode && <Alert type="error" showIcon message={t("edoIncoming.scanFailed")} />}
      {data.isEnabled && (
        <Card className="p-4">
          <Tabs activeKey={tab ?? (fresh.length === 0 && questionCount > 0 ? "questions" : "new")} onChange={setTab} items={items} />
        </Card>
      )}
      {opened && (
        <EdoDocumentModal
          source={{ providerDocumentId: opened.providerDocumentId, documentType: opened.documentType ?? undefined }}
          title={`№ ${opened.number ?? "—"} · ${day(opened.date)} · ${money(opened.total)}`}
          subtitle={opened.sellerName ?? opened.sellerTin}
          onClose={() => setOpened(undefined)}
          actions={
            opened.state === "NEW" && (
              <>
                {extraCostButton(opened, "middle")}
                <Popconfirm title={t("edoIncoming.skipConfirm")} onConfirm={() => { answer.mutate({ id: opened.id, action: "SKIP" }); setOpened(undefined); }}>
                  <Button disabled={busy}>{t("edoIncoming.skip")}</Button>
                </Popconfirm>
                <Button type="primary" disabled={busy} onClick={() => { setPreviewing(opened.id); setOpened(undefined); }}>
                  {t("edoIncoming.accept")}
                </Button>
              </>
            )
          }
        />
      )}
      {openedUnsigned && (
        <EdoDocumentModal
          source={{ providerDocumentId: openedUnsigned.id, documentType: openedUnsigned.documentType }}
          title={`№ ${openedUnsigned.number ?? "—"} · ${day(openedUnsigned.date)} · ${money(openedUnsigned.total)}`}
          subtitle={openedUnsigned.sellerName ?? openedUnsigned.sellerTin}
          onClose={() => setOpenedUnsigned(undefined)}
          actions={
            <>
              <Button danger onClick={() => setSigning({ document: openedUnsigned, action: "reject" })}>
                {t("edoIncoming.sign.reject")}
              </Button>
              <Button type="primary" onClick={() => setSigning({ document: openedUnsigned, action: "accept" })}>
                {t("edoIncoming.sign.accept")}
              </Button>
            </>
          }
        />
      )}
      {previewing !== undefined && (
        <AcceptPreviewModal
          key={previewing}
          id={previewing}
          onClose={() => setPreviewing(undefined)}
          onAccept={() => {
            accept.mutate([previewing]);
            setPreviewing(undefined);
          }}
        />
      )}
      {signing && (
        <SignDocumentModal
          key={signing.document.id + signing.action}
          {...signing}
          onClose={() => setSigning(undefined)}
          onDone={() => {
            setSigning(undefined);
            setOpenedUnsigned(undefined);
            void awaiting.refetch();
            if (data.isEnabled) run.mutate();
          }}
        />
      )}
    </div>
  );
}

function SettingsCard({
  data,
  saving,
  onSave,
  children,
}: {
  data: IncomingInvoices;
  saving: boolean;
  onSave: (value: { isEnabled: boolean; importFrom?: string; warehouseId?: number }) => void;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const [from, setFrom] = useState(data.importFrom ?? dayjs().startOf("year").format("YYYY-MM-DD"));
  const [warehouse, setWarehouse] = useState(data.warehouseId ?? (data.warehouses.length === 1 ? data.warehouses[0].id : undefined));
  const changed = from !== data.importFrom || warehouse !== data.warehouseId;
  const save = (isEnabled: boolean) => onSave({ isEnabled, importFrom: from, warehouseId: warehouse });

  return (
    <Card className="flex flex-wrap items-end gap-x-6 gap-y-3 p-4">
      <div className="flex items-center gap-3 self-center">
        <Switch checked={data.isEnabled} loading={saving} disabled={!data.isEnabled && !warehouse} onChange={save} />
        <div>
          <div className="font-medium">{t("edoIncoming.auto")}</div>
          <div className="text-xs text-secondary-text">
            {data.lastRunAt ? t("edoIncoming.lastRun", { time: dayjs(`${data.lastRunAt}Z`).format("DD.MM.YYYY HH:mm") }) : t("edoIncoming.autoHint")}
          </div>
        </div>
      </div>
      <div>
        <div className="mb-1 text-xs text-secondary-text">{t("edoIncoming.from")}</div>
        <DatePicker allowClear={false} format="DD.MM.YYYY" value={dayjs(from)} disabledDate={(x) => x.isAfter(dayjs())} onChange={(x) => x && setFrom(x.format("YYYY-MM-DD"))} />
      </div>
      <div>
        <div className="mb-1 text-xs text-secondary-text">{t("edoIncoming.warehouse")}</div>
        <Select className="w-56" value={warehouse} onChange={setWarehouse} options={data.warehouses.map((x) => ({ value: x.id, label: x.name }))} />
      </div>
      {data.isEnabled && changed && (
        <Button type="primary" loading={saving} disabled={!warehouse} onClick={() => save(true)}>
          {t("common.save")}
        </Button>
      )}
      <div className="ml-auto flex flex-wrap gap-2">
        {children}
        <Link to="/main/settings/integrations/edo/import/stages">
          <Button type="text">{t("edoIncoming.stages")}</Button>
        </Link>
      </div>
    </Card>
  );
}

function ProductQuestionRow({
  question,
  busy,
  onAnswer,
}: {
  question: ProductQuestion;
  busy: boolean;
  onAnswer: (body: { productId?: number; createNew: boolean }) => void;
}) {
  const { t } = useTranslation();
  const [productId, setProductId] = useState<number>();

  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div>
        <div className="font-medium">{question.name}</div>
        <div className="text-xs text-secondary-text">
          {[question.catalogName !== question.name && question.catalogName, question.mxik && `MXIK ${question.mxik}`, question.packageName, t("edoIncoming.inDocuments", { count: question.documentCount })]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>
      <div className="text-sm">{t(`edoIncoming.questions.${question.question}`)}</div>
      <div className="flex flex-wrap items-center gap-2">
        {question.options.length > 0 && (
          <>
            <Select
              className="w-full sm:w-96"
              showSearch
              filterOption={filterByLabel}
              placeholder={t("edoIncoming.chooseProduct")}
              value={productId}
              onChange={setProductId}
              options={question.options.map((x) => ({ value: x.id, label: x.unitName ? `${x.name} (${x.unitName})` : x.name }))}
            />
            <Button type="primary" disabled={!productId || busy} onClick={() => onAnswer({ productId, createNew: false })}>
              {t("edoIncoming.useProduct")}
            </Button>
          </>
        )}
        {question.canCreate && (
          <Button disabled={busy} onClick={() => onAnswer({ createNew: true })}>
            {t("edoIncoming.createProduct")}
          </Button>
        )}
      </div>
    </div>
  );
}
