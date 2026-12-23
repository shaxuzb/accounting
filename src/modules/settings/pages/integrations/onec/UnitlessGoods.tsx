import { Button, Input, Table, type TableColumnsType } from "antd";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { errorText, useSaveUnitlessGoods, useUnitlessGoods, useUnits, type OneCUnitlessGood } from "./api";
import { UnitSelect } from "./UnitSelect";

const T = "settings.integrations.onec";
const U = `${T}.preflight.goods`;

/** Goods 1C keeps without a unit: each is given its own, those marked — one unit at a stroke. */
export function UnitlessGoods({ runId, version, editable }: { runId: number; version: string; editable: boolean }) {
  const { t } = useTranslation();
  const goods = useUnitlessGoods(runId, version);
  const units = useUnits(true);
  const save = useSaveUnitlessGoods();
  const [changed, setChanged] = useState<Record<number, number>>({});
  const [marked, setMarked] = useState<number[]>([]);
  const [forMarked, setForMarked] = useState<number | undefined>();
  const [search, setSearch] = useState("");

  const all = useMemo(() => goods.data ?? [], [goods.data]);
  const rows = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return words.length === 0
      ? all
      : all.filter((row) => {
          const text = `${row.code ?? ""} ${row.name} ${row.group ?? ""}`.toLowerCase();
          return words.every((word) => text.includes(word));
        });
  }, [all, search]);
  const options = useMemo(() => (units.data ?? []).map((unit) => ({ value: String(unit.id), label: unit.name })), [units.data]);

  const unitOf = (row: OneCUnitlessGood) => changed[row.objectId] ?? row.unitId ?? undefined;
  const chosen = all.filter((row) => unitOf(row) !== undefined).length;
  const changes = Object.keys(changed).length;

  const applyToMarked = () => {
    if (forMarked === undefined) return;
    setChanged((before) => ({ ...before, ...Object.fromEntries(marked.map((id) => [id, forMarked])) }));
    setMarked([]);
    setForMarked(undefined);
  };

  const columns: TableColumnsType<OneCUnitlessGood> = [
    { title: t(`${U}.code`), dataIndex: "code", width: 130 },
    { title: t(`${U}.name`), dataIndex: "name" },
    { title: t(`${U}.group`), dataIndex: "group", width: 200 },
    {
      title: t(`${U}.unit`),
      key: "unit",
      width: 240,
      render: (_, row) => (
        <UnitSelect
          className="w-full"
          disabled={!editable}
          status={editable && unitOf(row) === undefined ? "warning" : undefined}
          placeholder={t(`${U}.choose`)}
          loading={units.isLoading}
          value={unitOf(row)?.toString()}
          onChange={(value) => setChanged((before) => ({ ...before, [row.objectId]: Number(value) }))}
          options={options}
        />
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input.Search allowClear style={{ width: 288 }} placeholder={t(`${U}.search`)} value={search} onChange={(event) => setSearch(event.target.value)} />
        {editable && (
          <>
            <UnitSelect
              className="w-56"
              disabled={marked.length === 0}
              placeholder={t(`${U}.forMarked`)}
              value={forMarked?.toString()}
              onChange={(value) => setForMarked(Number(value))}
              options={options}
            />
            <Button disabled={marked.length === 0 || forMarked === undefined} onClick={applyToMarked}>
              {t(`${U}.applyMarked`, { count: marked.length })}
            </Button>
          </>
        )}
        <span className="ml-auto text-sm text-secondary-text">{t(`${U}.progress`, { chosen, total: all.length })}</span>
        {editable && (
          <Button
            type="primary"
            disabled={changes === 0}
            loading={save.isPending}
            onClick={() =>
              save.mutate(
                { runId, items: Object.entries(changed).map(([objectId, unitId]) => ({ objectId: Number(objectId), unitId })) },
                {
                  onSuccess: () => {
                    setChanged({});
                    toast.success(t(`${U}.saved`));
                  },
                  onError: (error) => toast.error(errorText(error, t(`${T}.error`))),
                },
              )
            }
          >
            {t(`${U}.save`, { count: changes })}
          </Button>
        )}
      </div>
      <Table
        size="small"
        rowKey="objectId"
        loading={goods.isLoading}
        columns={columns}
        dataSource={rows}
        scroll={{ x: 800 }}
        pagination={{ defaultPageSize: 50, hideOnSinglePage: true, pageSizeOptions: [50, 100, 200] }}
        rowSelection={
          editable
            ? {
                selectedRowKeys: marked,
                preserveSelectedRowKeys: true,
                onChange: (keys) => setMarked(keys.map(Number)),
                // the box in the header takes a page; all the rows found are one step more
                selections: [
                  { key: "all", text: t(`${U}.markAll`), onSelect: () => setMarked(rows.map((row) => row.objectId)) },
                  { key: "none", text: t(`${U}.markNone`), onSelect: () => setMarked([]) },
                ],
              }
            : undefined
        }
      />
    </div>
  );
}
