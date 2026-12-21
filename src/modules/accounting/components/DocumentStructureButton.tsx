import { Button, Modal, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import { GitBranch } from "lucide-react";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { $axiosPrivate } from "@/services/AxiosService";
import { documentRoute } from "@/shared/constants/documentRoutes";
import { numberSpacing } from "@/utils/utils";

interface StructureNode {
  registryId: number;
  parentRegistryId: number | null;
  documentTypeId: number;
  documentTypeName: string;
  documentId: number;
  docNumber: string;
  docDate: string;
  amount: number;
  statusId: number | null;
  isCurrent: boolean;
}

type TreeRow = StructureNode & { key: number; children?: TreeRow[] };

const STATUS_COLOR: Record<number, string> = { 1: "default", 2: "green", 3: "red" };

/**
 * 1C «Структура подчиненности документа»: the document with what was made from it (a return, a
 * correction, a payment settling it) and what it was made from, as a tree; a row opens its document.
 */
export default function DocumentStructureButton({
  documentTypeId,
  documentId,
  block,
}: {
  documentTypeId: number;
  documentId: number;
  block?: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const { data, isFetching } = useQuery({
    queryKey: ["document-structure", documentTypeId, documentId],
    queryFn: async () =>
      (
        await $axiosPrivate.get<StructureNode[]>("register/document-structure", {
          params: { documentTypeId, documentId },
        })
      ).data,
    enabled: open && documentId > 0,
  });

  const tree = useMemo(() => {
    const rows = new Map<number, TreeRow>((data ?? []).map((n) => [n.registryId, { ...n, key: n.registryId }]));
    const roots: TreeRow[] = [];
    rows.forEach((row) => {
      const parent = row.parentRegistryId ? rows.get(row.parentRegistryId) : undefined;
      if (parent) (parent.children ??= []).push(row);
      else roots.push(row);
    });
    return roots;
  }, [data]);

  const columns: TableColumnsType<TreeRow> = [
    {
      title: t("documentStructure.document"),
      dataIndex: "documentTypeName",
      render: (_, row) => {
        const path = documentRoute(row.documentTypeId, row.documentId);
        const text = `${row.documentTypeName} №${row.docNumber}`;
        return row.isCurrent || !path ? (
          <span className={row.isCurrent ? "font-semibold" : undefined}>{text}</span>
        ) : (
          <a
            onClick={() => {
              setOpen(false);
              navigate(path);
            }}
          >
            {text}
          </a>
        );
      },
    },
    { title: t("documentStructure.date"), dataIndex: "docDate", width: 150, render: (v: string) => dayjs(v).format("DD.MM.YYYY HH:mm") },
    { title: t("documentStructure.amount"), dataIndex: "amount", width: 160, align: "right", render: (v: number) => numberSpacing(v, undefined, true) },
    {
      title: t("documentStructure.status"),
      dataIndex: "statusId",
      width: 130,
      render: (v: number | null) =>
        v ? <Tag color={STATUS_COLOR[v] ?? "default"}>{t(`documentStructure.statuses.${v}`, { defaultValue: String(v) })}</Tag> : null,
    },
  ];

  return (
    <>
      <Button block={block} icon={<GitBranch className="size-4" />} onClick={() => setOpen(true)}>
        {t("documentStructure.button")}
      </Button>
      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={860}
        title={t("documentStructure.title")}
        destroyOnHidden
      >
        <Table<TreeRow>
          // mounted again once the tree is in, so every branch opens (1C shows the whole structure)
          key={data ? "ready" : "loading"}
          size="small"
          rowKey="key"
          loading={isFetching}
          columns={columns}
          dataSource={tree}
          pagination={false}
          expandable={{ defaultExpandAllRows: true }}
          rowClassName={(row) => (row.isCurrent ? "bg-blue-50" : "")}
          locale={{ emptyText: t("documentStructure.empty") }}
        />
      </Modal>
    </>
  );
}
