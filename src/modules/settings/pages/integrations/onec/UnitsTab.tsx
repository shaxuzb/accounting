import { Alert, Button, Table, Tag, type TableColumnsType } from "antd";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { errorText, useOneCUnitMatches, useSaveOneCUnitMatches, useUnitlessGoods, useUnits, type OneCUnitMatch } from "./api";
import { UnitlessGoods } from "./UnitlessGoods";
import { UnitSelect } from "./UnitSelect";

const T = "settings.integrations.onec";
const U = `${T}.preflight.units`;

/** The choice «a new unit under the 1C name», beside our units' ids. */
const AS_IS = "AS_IS";

const statusColor: Record<OneCUnitMatch["status"], string> = {
  AUTO: "success",
  CHOSEN: "processing",
  NEEDED: "warning",
  UNUSED: "default",
  LINKED: "default",
};

/** «Birliklar»: every 1C unit and ours it becomes — those found by themselves too — then goods 1C keeps without one. */
export function UnitsTab({ runId, version, editable }: { runId: number; version: string; editable: boolean }) {
  const { t } = useTranslation();
  const matches = useOneCUnitMatches(runId, version);
  const units = useUnits(true);
  const unitless = useUnitlessGoods(runId, version);
  const save = useSaveOneCUnitMatches();
  const [changed, setChanged] = useState<Record<string, string>>({});
  const changes = Object.keys(changed).length;

  const options = useMemo(
    () => (units.data ?? []).map((unit) => ({ value: String(unit.id), label: unit.name })),
    [units.data],
  );
  const valueOf = (row: OneCUnitMatch) => changed[row.ref] ?? (row.asIs ? AS_IS : row.unitId !== null ? String(row.unitId) : undefined);

  const columns: TableColumnsType<OneCUnitMatch> = [
    {
      title: t(`${U}.name`),
      key: "name",
      render: (_, row) => (
        <div>
          <span className="font-medium">{row.name}</span>
          {row.fullName && <span className="text-secondary-text"> ({row.fullName})</span>}
          {row.samples.length > 0 && <div className="text-xs text-secondary-text">{row.samples.join("; ")}</div>}
        </div>
      ),
    },
    { title: t(`${U}.products`), dataIndex: "products", width: 120, align: "right" },
    {
      title: t(`${U}.ours`),
      key: "ours",
      width: 320,
      render: (_, row) => (
        <UnitSelect
          initial={{ code: row.name, name: row.fullName || row.name }}
          className="w-full"
          disabled={!editable || row.status === "LINKED"}
          placeholder={t(`${T}.preflight.chooseUnit`)}
          loading={units.isLoading}
          value={valueOf(row)}
          onChange={(value) => setChanged((before) => ({ ...before, [row.ref]: value }))}
          // «as in 1C» is said on the question itself; here it is only shown where it was said
          options={row.asIs ? [{ value: AS_IS, label: t(`${U}.asIs`) }, ...options] : options}
        />
      ),
    },
    {
      title: t(`${U}.status`),
      key: "status",
      width: 200,
      render: (_, row) =>
        changed[row.ref] !== undefined ? (
          <Tag color="gold">{t(`${U}.unsaved`)}</Tag>
        ) : (
          <Tag color={statusColor[row.status]}>{t(`${U}.statuses.${row.status}`)}</Tag>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-semibold">{t(`${U}.title`)}</div>
            <div className="text-sm text-secondary-text">{t(`${U}.hint`)}</div>
          </div>
          {editable && (
            <Button
              type="primary"
              disabled={changes === 0}
              loading={save.isPending}
              onClick={() =>
                save.mutate(
                  { runId, items: Object.entries(changed).map(([ref, value]) => ({ ref, unitId: value === AS_IS ? null : Number(value) })) },
                  {
                    onSuccess: () => {
                      setChanged({});
                      toast.success(t(`${T}.preflight.goods.saved`));
                    },
                    onError: (error) => toast.error(errorText(error, t(`${T}.error`))),
                  },
                )
              }
            >
              {t(`${T}.preflight.goods.save`, { count: changes })}
            </Button>
          )}
        </div>
        {matches.isError ? (
          <Alert showIcon type="error" message={errorText(matches.error, t(`${T}.error`))} />
        ) : (
          <Table
            size="small"
            rowKey="ref"
            loading={matches.isLoading}
            columns={columns}
            dataSource={matches.data ?? []}
            pagination={false}
            scroll={{ x: 900 }}
          />
        )}
      </section>
      {(unitless.data?.length ?? 0) > 0 && (
        <section className="space-y-3">
          <div>
            <div className="font-semibold">{t(`${U}.goodsTitle`)}</div>
            <div className="text-sm text-secondary-text">{t(`${U}.goodsHint`)}</div>
          </div>
          <UnitlessGoods runId={runId} version={version} editable={editable} />
        </section>
      )}
    </div>
  );
}
