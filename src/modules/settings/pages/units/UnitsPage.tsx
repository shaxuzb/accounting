import { Alert, Button, Popconfirm, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import ListToolbar from "@/components/ui/filters/ListToolbar";
import { $axiosPrivate } from "@/services/AxiosService";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import UnitFormModal, { unitEditPermission } from "./UnitFormModal";

const endpoint = "units";
const queryKey = ["units"] as const;

interface UnitRow {
  id: number;
  code: string;
  name: string;
  isShared: boolean;
  productCount: number;
}

/**
 * Units of measure (1C «Классификатор единиц измерения»): the platform's shared units, which
 * no organization changes, and the organization's own — a bag, a block, a pallet. A unit
 * products are counted in is not removed.
 */
export default function UnitsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{ unit: UnitRow | null } | null>(null);

  const { data = [], isLoading, isFetching, refetch } = useQuery({
    queryKey,
    queryFn: () => $axiosPrivate.get<UnitRow[]>(endpoint).then((response) => response.data),
  });

  const onSaved = () => {
    void queryClient.invalidateQueries({ queryKey });
    // the unit pickers on products and documents
    void queryClient.invalidateQueries({ queryKey: ["selectlist"] });
  };

  const remove = useMutation({
    mutationFn: (id: number) => $axiosPrivate.delete(`${endpoint}/${id}`),
    onError: errorHandlers,
    onSuccess: () => {
      toast.success(t("units.deleted"));
      onSaved();
    },
  });

  const columns: TableColumnsType<UnitRow> = [
    { dataIndex: "code", title: t("units.code"), width: 160, render: (value: string) => <b>{value}</b> },
    { dataIndex: "name", title: t("units.name") },
    {
      dataIndex: "isShared",
      title: t("units.owner"),
      width: 180,
      render: (value: boolean) =>
        value ? <Tag>{t("units.shared")}</Tag> : <Tag color="blue">{t("units.own")}</Tag>,
    },
    { dataIndex: "productCount", title: t("units.products"), width: 140, align: "right" },
    {
      key: "actions",
      width: 60,
      align: "center",
      render: (_, row) =>
        !row.isShared && row.productCount === 0 ? (
          <PermissionCard permission={unitEditPermission}>
            <Popconfirm
              title={t("units.deleteConfirm")}
              onConfirm={(event) => {
                event?.stopPropagation();
                remove.mutate(row.id);
              }}
              onCancel={(event) => event?.stopPropagation()}
            >
              <Button type="text" danger icon={<Trash className="size-4" />} onClick={(event) => event.stopPropagation()} />
            </Popconfirm>
          </PermissionCard>
        ) : null,
    },
  ];

  return (
    <div className="w-full space-y-3">
      <ListToolbar
        actions={
          <PermissionCard permission={unitEditPermission}>
            <Button type="primary" icon={<Plus className="size-4" />} onClick={() => setForm({ unit: null })}>
              {t("units.new")}
            </Button>
          </PermissionCard>
        }
        refreshing={isFetching}
        onRefresh={() => void refetch()}
      />
      <Alert type="info" showIcon message={t("units.hint")} />
      <Card className="overflow-hidden border border-border">
        <Table<UnitRow>
          rowKey="id"
          size="middle"
          loading={isLoading}
          columns={columns}
          dataSource={data}
          pagination={false}
          onRow={(record) => ({
            className: record.isShared ? undefined : "cursor-pointer",
            onClick: () => {
              if (!record.isShared) setForm({ unit: record });
            },
          })}
        />
      </Card>

      {form && <UnitFormModal open unit={form.unit} onClose={() => setForm(null)} />}
    </div>
  );
}
