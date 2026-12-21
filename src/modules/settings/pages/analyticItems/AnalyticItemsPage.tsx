import { useState } from "react";
import { Button, Form, Input, Modal, Popconfirm, Table, Tabs } from "antd";
import { analyticItemTabs, useTabParam } from "@/app/navigation/pageTabs";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import { deleteJson, getJson, postJson, putJson } from "@/modules/accountings/services/request";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { chartAccountsPermissions } from "../chartAccounts/constants/permissions";

interface Item {
  id: number;
  name: string;
  code?: string | null;
}

/** the analytics kinds 1C keeps as catalogs under «Предприятие → Доходы и расходы» */
const KINDS = analyticItemTabs.map((tab) => ({ typeId: Number(tab.key), label: tab.labelKey }));

/** 1C «Статьи затрат» and «Прочие доходы и расходы»: the items the entries' analytics are chosen from. */
export default function AnalyticItemsPage() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [typeId, setTypeId] = useState<number>(KINDS[0].typeId);
  useTabParam(analyticItemTabs.map((x) => x.key), (key) => setTypeId(Number(key)));
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [form] = Form.useForm<{ name: string; code?: string }>();

  const url = `subkonto-values/${typeId}`;
  const items = useQuery({
    queryKey: ["analytic-items", typeId, search],
    queryFn: () => getJson<Item[]>(url, { search: search || undefined }),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ["analytic-items"] });
  const save = useMutation({
    mutationFn: (values: { name: string; code?: string }) =>
      editing === "new" ? postJson(url, values) : putJson(`${url}/${(editing as Item).id}`, values),
    onSuccess: () => {
      setEditing(null);
      void refresh();
    },
    onError: errorHandlers,
  });
  const remove = useMutation({ mutationFn: (id: number) => deleteJson(`${url}/${id}`), onSuccess: refresh, onError: errorHandlers });

  const open = (item: Item | "new") => {
    form.setFieldsValue(item === "new" ? { name: "", code: "" } : { name: item.name, code: item.code ?? "" });
    setEditing(item);
  };

  return (
    <div className="space-y-3">
      <Tabs activeKey={String(typeId)} onChange={(key) => setTypeId(Number(key))}
        items={KINDS.map((kind) => ({ key: String(kind.typeId), label: t(kind.label) }))} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input.Search key={typeId} allowClear className="w-72!" placeholder={t("analyticItems.search")} onSearch={setSearch} />
        <PermissionCard permission={chartAccountsPermissions.create}>
          <Button type="primary" icon={<Plus className="size-4" />} onClick={() => open("new")}>{t("common.add")}</Button>
        </PermissionCard>
      </div>
      <Card className="overflow-hidden border border-border">
        <Table<Item> rowKey="id" size="small" loading={items.isFetching} dataSource={items.data ?? []} pagination={false}
          scroll={{ y: "calc(100vh - 320px)" }} onRow={(item) => ({ onDoubleClick: (event) => { event.preventDefault(); open(item); } })}
          columns={[
            { title: "№", width: 60, align: "center", render: (_, __, index) => index + 1 },
            { title: t("analyticItems.code"), dataIndex: "code", width: 160 },
            { title: t("common.name"), dataIndex: "name" },
            {
              title: "", width: 100, align: "right",
              render: (_, item) => (
                <PermissionCard permission={chartAccountsPermissions.update}>
                  <div className="flex justify-end gap-1">
                    <Button type="text" size="small" aria-label={t("common.edit")} icon={<Pencil className="size-4" />} onClick={() => open(item)} />
                    <Popconfirm title={t("analyticItems.deleteConfirm")} okText={t("common.delete")} cancelText={t("common.cancel")}
                      onConfirm={() => remove.mutate(item.id)}>
                      <Button type="text" size="small" danger aria-label={t("common.delete")} icon={<Trash2 className="size-4" />} />
                    </Popconfirm>
                  </div>
                </PermissionCard>
              ),
            },
          ]} />
      </Card>
      <Modal open={editing !== null} title={editing === "new" ? t("analyticItems.new") : t("common.edit")} okText={t("common.save")}
        cancelText={t("common.cancel")} confirmLoading={save.isPending} onCancel={() => setEditing(null)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={(values) => save.mutate(values)}>
          <Form.Item name="name" label={t("common.name")} rules={[{ required: true, whitespace: true, max: 300 }]}><Input autoFocus onPressEnter={() => form.submit()} /></Form.Item>
          <Form.Item name="code" label={t("analyticItems.code")} rules={[{ max: 50 }]}><Input onPressEnter={() => form.submit()} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
