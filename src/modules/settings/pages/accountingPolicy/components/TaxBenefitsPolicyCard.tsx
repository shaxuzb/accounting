import { filterByLabel } from "@/shared/utils/foldUz";
import {
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Radio,
  Select,
  Switch,
  Table,
  Tag,
  Tooltip,
  type TableColumnsType,
} from "antd";
import { AlertTriangle, ExternalLink, Pencil, Plus, Scale, Trash2 } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import dayjs, { type Dayjs } from "dayjs";
import Card from "@/components/ui/card/Card";
import { usePayrollEmployeeLookup } from "@/modules/payroll/hooks/usePayrollEmployeeLookup";
import { useAppSelector } from "@/store/hooks";
import { useLinkHighlight } from "@/shared/hooks/useLinkHighlight";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { accountingPolicyPermissions } from "../constants/permissions";
import {
  type AppliedTaxBenefit,
  type TaxBenefitBrief,
  type TaxBenefitEffect,
  useGroupOptions,
  useApplyTaxBenefit,
  useOkedSearch,
  useOrganizationTaxProfile,
  useRemoveTaxBenefit,
  useSetOrganizationOkeds,
  useSetSpecialStatuses,
  useSetVatPolicy,
  useSpecialStatusOptions,
  useTaxBenefitCatalog,
} from "../hooks/useTaxBenefits";

const prefix = "settings.taxBenefitsPolicy";
const dateFormat = "DD.MM.YYYY";
const fmt = (value: string | null | undefined) => (value ? dayjs(value).format(dateFormat) : "");

interface ApplyForm {
  taxBenefitId?: number;
  validFrom?: Dayjs;
  validTo?: Dayjs | null;
  certificateNumber?: string;
  certificateDate?: Dayjs | null;
  note?: string;
  departmentIds?: number[];
  positionIds?: number[];
  employeeIds?: number[];
}

/** What a benefit changes, one tag per effect: «VAT — Exempt · MXIK: 06202». */
function EffectTags({ effects }: { effects: TaxBenefitEffect[] }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap gap-1">
      {effects.map((effect, index) => {
        const kind =
          effect.effectKind === "REDUCED_RATE" && effect.rate != null
            ? `${effect.rate}%`
            : t(`${prefix}.effectKinds.${effect.effectKind}`);
        const scope =
          effect.scopeKind === "ORGANIZATION"
            ? ""
            : ` · ${t(`${prefix}.scopeKinds.${effect.scopeKind}`)}${
                effect.scopeValues.length ? `: ${effect.scopeValues.join(", ")}` : ""
              }`;
        return (
          <Tag key={index} color="green" className="m-0 max-w-full whitespace-normal!">
            {t(`${prefix}.taxKinds.${effect.taxKind}`)} — {kind}
            {scope}
          </Tag>
        );
      })}
    </div>
  );
}

function BenefitTitle({ benefit }: { benefit: TaxBenefitBrief }) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      <div className="font-medium text-heading">{benefit.title}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary-text">
        {benefit.legalBasis && <span>{benefit.legalBasis}</span>}
        {benefit.soliqCode && (
          <span>
            {t(`${prefix}.soliqCode`)}: {benefit.soliqCode}
          </span>
        )}
        {(benefit.benefitValidFrom || benefit.benefitValidTo) && (
          <span>
            {t(`${prefix}.lawPeriod`)}: {fmt(benefit.benefitValidFrom) || "…"} —{" "}
            {fmt(benefit.benefitValidTo) || "…"}
          </span>
        )}
        {benefit.sourceUrl && (
          <a
            href={benefit.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1"
          >
            lex.uz <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * The accounting policy's «Tax benefits» section (1C «Виды льгот по налогообложению» held by the
 * organization): its OKEDs and special statuses, the catalog benefits they match, the ones it applies
 * by certificate and dates, and how exempt sales and input VAT are kept.
 */
export default function TaxBenefitsPolicyCard() {
  const { t } = useTranslation();
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions ?? []);
  const canUpdate = permissions.includes(accountingPolicyPermissions.update);
  const canSetStatuses = permissions.includes("ORGANIZATION_UPDATE");

  const profile = useOrganizationTaxProfile();
  const statusOptions = useSpecialStatusOptions();
  const setOkeds = useSetOrganizationOkeds();
  const setStatuses = useSetSpecialStatuses();
  const setVat = useSetVatPolicy();
  const apply = useApplyTaxBenefit();
  const remove = useRemoveTaxBenefit();

  const [okedSearch, setOkedSearch] = useState("");
  const deferredSearch = useDeferredValue(okedSearch.trim());
  const okedOptions = useOkedSearch(deferredSearch);

  const [modal, setModal] = useState<{ open: boolean; edit?: AppliedTaxBenefit; fixed?: TaxBenefitBrief }>({
    open: false,
  });
  const catalog = useTaxBenefitCatalog(modal.open && !modal.edit && !modal.fixed);
  const [form] = Form.useForm<ApplyForm>();

  const data = profile.data;
  // ?highlight=benefit:5 / applied:6 (a dashboard finding): that benefit's row flashed
  const { flashing } = useLinkHighlight(Boolean(data));
  const otherCodes = useMemo(() => data?.otherOkeds.map((x) => x.code) ?? [], [data?.otherOkeds]);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      toast.success(t(`${prefix}.saved`));
      return true;
    } catch (error) {
      errorHandlers(error);
      return false;
    }
  };

  const okedSelectOptions = useMemo(() => {
    const rows = (okedOptions.data ?? [])
      .filter((x) => x.level === 5 || x.level === 4 || x.level === 3 || x.level === 2)
      .filter((x) => x.code !== data?.mainOked?.code && !otherCodes.includes(x.code))
      .map((x) => ({ value: x.code, label: `${x.code} — ${x.name}`, disabled: x.code.length !== 5 }));
    // the classifier may hold only the divisions: a 5-digit code is taken as typed
    if (/^\d{5}$/.test(deferredSearch) && !rows.some((x) => x.value === deferredSearch))
      rows.unshift({ value: deferredSearch, label: `${deferredSearch} — ${t(`${prefix}.okedCodeOnly`)}`, disabled: false });
    return rows;
  }, [okedOptions.data, deferredSearch, data?.mainOked?.code, otherCodes, t]);

  const openApply = (fixed?: TaxBenefitBrief) => {
    form.resetFields();
    form.setFieldsValue({
      taxBenefitId: fixed?.taxBenefitId,
      validFrom: fixed?.benefitValidFrom && dayjs(fixed.benefitValidFrom).isAfter(dayjs())
        ? dayjs(fixed.benefitValidFrom)
        : dayjs().startOf("month"),
    });
    setModal({ open: true, fixed });
  };

  const openEdit = (row: AppliedTaxBenefit) => {
    form.resetFields();
    form.setFieldsValue({
      taxBenefitId: row.taxBenefitId,
      validFrom: dayjs(row.validFrom),
      validTo: row.validTo ? dayjs(row.validTo) : null,
      certificateNumber: row.certificateNumber ?? undefined,
      certificateDate: row.certificateDate ? dayjs(row.certificateDate) : null,
      note: row.note ?? undefined,
      departmentIds: row.departmentIds ?? [],
      positionIds: row.positionIds ?? [],
      employeeIds: row.employeeIds ?? [],
    });
    setModal({ open: true, edit: row });
  };

  const submit = async () => {
    const values = await form.validateFields();
    const ok = await run(() =>
      apply.mutateAsync({
        id: modal.edit?.id,
        taxBenefitId: modal.edit?.taxBenefitId ?? modal.fixed?.taxBenefitId ?? values.taxBenefitId!,
        validFrom: values.validFrom!.format("YYYY-MM-DD"),
        validTo: values.validTo ? values.validTo.format("YYYY-MM-DD") : null,
        certificateNumber: values.certificateNumber?.trim() || null,
        certificateDate: values.certificateDate ? values.certificateDate.format("YYYY-MM-DD") : null,
        note: values.note?.trim() || null,
        departmentIds: values.departmentIds ?? [],
        positionIds: values.positionIds ?? [],
        employeeIds: values.employeeIds ?? [],
      }),
    );
    if (ok) setModal({ open: false });
  };

  const statusColor = { ACTIVE: "green", NOT_STARTED: "blue", ENDED: "default" } as const;
  const columns: TableColumnsType<AppliedTaxBenefit> = [
    {
      title: t(`${prefix}.benefit`),
      key: "benefit",
      render: (_, row) => (
        <div className="flex flex-col gap-1.5">
          <BenefitTitle benefit={row} />
          <EffectTags effects={row.effects} />
          {row.effects.some((x) => x.scopeKind === "EMPLOYEE_GROUP") && (
            <span className="text-xs text-secondary-text">
              {row.departmentIds.length + row.positionIds.length + row.employeeIds.length === 0
                ? t(`${prefix}.group.none`)
                : t(`${prefix}.group.summary`, {
                    departments: row.departmentIds.length,
                    positions: row.positionIds.length,
                    employees: row.employeeIds.length,
                  })}
            </span>
          )}
          {row.matchedOn === null && (
            <Tooltip title={t(`${prefix}.notMatchedHint`)}>
              <span className="inline-flex w-fit items-center gap-1 text-xs text-warning">
                <AlertTriangle className="size-3.5" /> {t(`${prefix}.notMatched`)}
              </span>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: t(`${prefix}.period`),
      key: "period",
      width: 190,
      render: (_, row) => (
        <div className="flex flex-col items-start gap-1">
          <span className="whitespace-nowrap">
            {fmt(row.validFrom)} — {fmt(row.validTo) || "…"}
          </span>
          <Tag color={statusColor[row.status]} className="m-0">
            {t(`${prefix}.status.${row.status}`)}
          </Tag>
        </div>
      ),
    },
    {
      title: t(`${prefix}.certificate`),
      key: "certificate",
      width: 180,
      render: (_, row) =>
        row.certificateNumber || row.certificateDate ? (
          <span>
            {row.certificateNumber}
            {row.certificateDate ? ` (${fmt(row.certificateDate)})` : ""}
          </span>
        ) : (
          <span className="text-secondary-text">—</span>
        ),
    },
    {
      key: "actions",
      width: 96,
      align: "right",
      render: (_, row) =>
        canUpdate && (
          <div className="flex justify-end gap-1">
            <Button type="text" size="small" icon={<Pencil className="size-4" />} onClick={() => openEdit(row)} />
            <Popconfirm
              title={t(`${prefix}.removeConfirm`)}
              onConfirm={() => run(() => remove.mutateAsync(row.id))}
            >
              <Button type="text" size="small" danger icon={<Trash2 className="size-4" />} />
            </Popconfirm>
          </div>
        ),
    },
  ];

  const chosen = modal.edit ?? modal.fixed;
  const pickedId = Form.useWatch("taxBenefitId", form);
  const picked = chosen ?? catalog.data?.find((x) => x.taxBenefitId === pickedId);
  // a benefit for a group of employees (Tax Code art. 405: the disabled in specialized workshops ...)
  const hasGroup = modal.open && Boolean(picked?.effects.some((x) => x.scopeKind === "EMPLOYEE_GROUP"));
  const departments = useGroupOptions("manuals/departments", hasGroup);
  const positions = useGroupOptions("manuals/positions", hasGroup);
  const employees = usePayrollEmployeeLookup();
  const employeeOptions = useMemo(
    () => (hasGroup ? (employees.data ?? []).map((x) => ({ value: x.id, label: x.label })) : []),
    [employees.data, hasGroup],
  );
  const catalogOptions = (catalog.data ?? []).map((x) => ({
    value: x.taxBenefitId,
    label: `${x.title}${x.legalBasis ? ` — ${x.legalBasis}` : ""}`,
  }));

  return (
    <Card className="border border-border p-4">
      <div className="flex flex-col gap-5">
        <div className="flex max-w-3xl gap-3">
          <Scale className="mt-0.5 size-6 shrink-0 text-primary" />
          <div>
            <h3 className="text-base font-semibold text-heading">{t(`${prefix}.title`)}</h3>
            <p className="mt-1 text-sm text-secondary-text">{t(`${prefix}.hint`)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 pl-9 xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="text-sm font-medium text-text">{t(`${prefix}.okeds`)}</div>
            <div className="flex flex-wrap gap-1.5">
              {data?.mainOked ? (
                <Tooltip title={t(`${prefix}.mainOkedHint`)}>
                  <Tag color="blue" className="m-0 max-w-full whitespace-normal!">
                    {t(`${prefix}.mainOked`)}: {data.mainOked.code}
                    {data.mainOked.name ? ` — ${data.mainOked.name}` : ""}
                  </Tag>
                </Tooltip>
              ) : (
                <span className="text-sm text-secondary-text">{t(`${prefix}.noMainOked`)}</span>
              )}
              {data?.otherOkeds.map((oked) => (
                <Tag
                  key={oked.code}
                  className="m-0 max-w-full whitespace-normal!"
                  closable={canUpdate}
                  onClose={(event) => {
                    event.preventDefault();
                    void run(() => setOkeds.mutateAsync(otherCodes.filter((x) => x !== oked.code)));
                  }}
                >
                  {oked.code}
                  {oked.name ? ` — ${oked.name}${oked.exact ? "" : ` (${t(`${prefix}.groupName`)})`}` : ""}
                </Tag>
              ))}
            </div>
            {canUpdate && (
              <Select
                showSearch
                value={null}
                placeholder={t(`${prefix}.addOked`)}
                filterOption={false}
                onSearch={setOkedSearch}
                loading={okedOptions.isFetching || setOkeds.isPending}
                options={okedSelectOptions}
                notFoundContent={t(`${prefix}.okedSearch`)}
                onSelect={(code: string) => {
                  setOkedSearch("");
                  void run(() => setOkeds.mutateAsync([...otherCodes, code]));
                }}
                className="w-full max-w-xl"
              />
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-2">
            <div className="text-sm font-medium text-text">{t(`${prefix}.statuses`)}</div>
            <Select
              mode="multiple"
              value={data?.specialStatusCodes ?? []}
              placeholder={t(`${prefix}.statusesPlaceholder`)}
              disabled={!canSetStatuses}
              loading={statusOptions.isLoading || setStatuses.isPending}
              options={(statusOptions.data ?? []).map((x) => ({ value: x.code, label: x.name }))}
              onChange={(codes: string[]) => void run(() => setStatuses.mutateAsync(codes))}
              className="w-full max-w-xl"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-4 pl-9">
          <div className="text-sm font-medium text-text">{t(`${prefix}.suggested`)}</div>
          {data?.suggested.length ? (
            <div className="flex flex-col gap-2">
              {data.suggested.map((benefit) => (
                <div
                  key={benefit.taxBenefitId}
                  data-flash={`benefit:${benefit.taxBenefitId}`}
                  className={`flex flex-wrap items-start justify-between gap-3 rounded-lg border border-dashed border-border p-3 ${
                    flashing(`benefit:${benefit.taxBenefitId}`) ? "flash-block" : ""
                  }`}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <BenefitTitle benefit={benefit} />
                    <EffectTags effects={benefit.effects} />
                    {benefit.matchedOn?.length ? (
                      <div className="text-xs text-secondary-text">
                        {t(`${prefix}.matchedOn`)}: {benefit.matchedOn.join(", ")}
                      </div>
                    ) : null}
                  </div>
                  {canUpdate && (
                    <Button type="primary" ghost onClick={() => openApply(benefit)}>
                      {t(`${prefix}.apply`)}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <span className="text-sm text-secondary-text">{t(`${prefix}.suggestedEmpty`)}</span>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-4 pl-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-medium text-text">{t(`${prefix}.applied`)}</div>
            {canUpdate && (
              <Button icon={<Plus className="size-4" />} onClick={() => openApply()}>
                {t(`${prefix}.applyOther`)}
              </Button>
            )}
          </div>
          <Table
            rowKey="id"
            size="small"
            columns={columns}
            onRow={(row) => ({ "data-flash": `applied:${row.id}` }) as React.HTMLAttributes<HTMLElement>}
            rowClassName={(row) => (flashing(`applied:${row.id}`) ? "flash-block" : "")}
            dataSource={data?.applied ?? []}
            loading={profile.isLoading}
            pagination={false}
            scroll={{ x: 760 }}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t(`${prefix}.appliedEmpty`)} /> }}
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-4 pl-9">
          <div className="text-sm font-medium text-text">{t(`${prefix}.vat`)}</div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <p className="max-w-3xl text-sm text-secondary-text">{t(`${prefix}.vatExemptSalesHint`)}</p>
            <label className="flex items-center gap-3 text-sm font-medium text-text">
              {t(`${prefix}.vatExemptSales`)}
              <Switch
                checked={data?.vatExemptSales ?? false}
                loading={setVat.isPending}
                disabled={!canUpdate || !data}
                onChange={(checked) =>
                  void run(() =>
                    setVat.mutateAsync({
                      vatExemptSales: checked,
                      inputVatSplit: data!.inputVatSplit,
                      inputVatFullCostUnder5: data!.inputVatFullCostUnder5,
                    }),
                  )
                }
              />
            </label>
          </div>
          {data?.vatExemptSales && (
            <div className="flex flex-col gap-2">
              <div className="text-sm text-text">{t(`${prefix}.inputVatSplit`)}</div>
              <Radio.Group
                value={data.inputVatSplit}
                disabled={!canUpdate || setVat.isPending}
                onChange={(event) =>
                  void run(() =>
                    setVat.mutateAsync({
                      vatExemptSales: true,
                      inputVatSplit: event.target.value,
                      inputVatFullCostUnder5: data.inputVatFullCostUnder5,
                    }),
                  )
                }
                className="flex flex-col gap-1"
              >
                <Radio value="SEPARATE">{t(`${prefix}.split.SEPARATE`)}</Radio>
                <Radio value="PROPORTIONAL">{t(`${prefix}.split.PROPORTIONAL`)}</Radio>
              </Radio.Group>
              <label className="mt-1 flex items-start gap-3 text-sm text-text">
                <Switch
                  size="small"
                  className="mt-0.5"
                  checked={data.inputVatFullCostUnder5}
                  loading={setVat.isPending}
                  disabled={!canUpdate}
                  onChange={(checked) =>
                    void run(() =>
                      setVat.mutateAsync({
                        vatExemptSales: true,
                        inputVatSplit: data.inputVatSplit,
                        inputVatFullCostUnder5: checked,
                      }),
                    )
                  }
                />
                <span>
                  {t(`${prefix}.fullCost5`)}
                  <span className="block text-secondary-text">{t(`${prefix}.fullCost5Hint`)}</span>
                </span>
              </label>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={modal.open}
        title={t(modal.edit ? `${prefix}.editTitle` : `${prefix}.applyTitle`)}
        onCancel={() => setModal({ open: false })}
        onOk={() => void submit()}
        confirmLoading={apply.isPending}
        width={640}
        destroyOnHidden
      >
        <div className="flex flex-col gap-3">
          {chosen ? (
            <div className="flex flex-col gap-1.5 rounded-lg border border-border p-3">
              <BenefitTitle benefit={chosen} />
              <EffectTags effects={chosen.effects} />
            </div>
          ) : null}
          <Form form={form} layout="vertical" requiredMark>
            {!chosen && (
              <Form.Item
                name="taxBenefitId"
                label={t(`${prefix}.chooseBenefit`)}
                rules={[{ required: true }]}
              >
                <Select
                  showSearch
                  filterOption={filterByLabel}
                  loading={catalog.isLoading}
                  options={catalogOptions}
                />
              </Form.Item>
            )}
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Form.Item name="validFrom" label={t(`${prefix}.validFrom`)} rules={[{ required: true }]}>
                <DatePicker format={dateFormat} className="w-full" />
              </Form.Item>
              <Form.Item name="validTo" label={t(`${prefix}.validTo`)} extra={t(`${prefix}.validToHint`)}>
                <DatePicker format={dateFormat} className="w-full" />
              </Form.Item>
              <Form.Item name="certificateNumber" label={t(`${prefix}.certificateNumber`)}>
                <Input maxLength={100} />
              </Form.Item>
              <Form.Item name="certificateDate" label={t(`${prefix}.certificateDate`)}>
                <DatePicker format={dateFormat} className="w-full" />
              </Form.Item>
            </div>
            {hasGroup && (
              <div className="mb-3 flex flex-col gap-1 rounded-lg border border-border p-3">
                <div className="font-medium">{t(`${prefix}.group.title`)}</div>
                <div className="mb-2 text-xs text-secondary-text">{t(`${prefix}.group.hint`)}</div>
                <Form.Item name="departmentIds" label={t(`${prefix}.group.departments`)} className="mb-2">
                  <Select mode="multiple" allowClear filterOption={filterByLabel} loading={departments.isLoading} options={departments.data ?? []} />
                </Form.Item>
                <Form.Item name="positionIds" label={t(`${prefix}.group.positions`)} className="mb-2">
                  <Select mode="multiple" allowClear filterOption={filterByLabel} loading={positions.isLoading} options={positions.data ?? []} />
                </Form.Item>
                <Form.Item name="employeeIds" label={t(`${prefix}.group.employees`)} className="mb-0">
                  <Select mode="multiple" allowClear filterOption={filterByLabel} loading={employees.isLoading} options={employeeOptions} />
                </Form.Item>
              </div>
            )}
            <Form.Item name="note" label={t(`${prefix}.note`)}>
              <Input.TextArea rows={2} />
            </Form.Item>
          </Form>
        </div>
      </Modal>
    </Card>
  );
}
