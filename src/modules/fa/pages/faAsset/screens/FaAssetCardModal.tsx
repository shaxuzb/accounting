import { useMemo, useState } from "react";
import { Alert, Button, Form, Modal, Spin } from "antd";
import { useFormik } from "formik";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Pencil, Save, X } from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import FaAssetFormFields from "../components/FaAssetFormFields";
import FaAssetReadonlyView from "../components/FaAssetReadonlyView";
import { useGetDetailFaAsset, useUpdateFaAsset } from "../hooks";
import { faAssetPermissions } from "../constants/permissions";
import type { FaAssetFormValues, FaAssetUpdatePayload } from "../types/form";
import { faAssetSchema } from "../types/schema";
import { faAssetKinds } from "../../../shared/constants/assetKinds";

interface FaAssetCardModalProps {
  open: boolean;
  onClose: () => void;
  id?: number | null;
}

/**
 * The fixed asset's card, opened in place from a document's field (1C: the «Основные средства»
 * card over the document): read it, change its name, group and OKOF, close and carry on.
 */
export default function FaAssetCardModal({ open, onClose, id }: FaAssetCardModalProps) {
  const { t } = useTranslation();
  const permissions = useAppSelector((state) => state.auth?.user?.user?.permissions) ?? [];
  const [editing, setEditing] = useState(false);
  const detailQuery = useGetDetailFaAsset(id ?? "");
  const updateMutation = useUpdateFaAsset();
  const record = detailQuery.data;

  const initialValues = useMemo<FaAssetFormValues>(
    () => ({
      inventoryNumber: record?.inventoryNumber ?? "",
      name: record?.name ?? "",
      faGroupId: record?.faGroupId ?? null,
      okofId: record?.okofId ?? null,
    }),
    [record],
  );

  const formik = useFormik<FaAssetFormValues>({
    initialValues,
    enableReinitialize: true,
    validationSchema: faAssetSchema(t, record?.assetKindId === faAssetKinds.intangible),
    onSubmit: async (values) => {
      if (!id) return;
      const payload: FaAssetUpdatePayload = {
        inventoryNumber: values.inventoryNumber.trim(),
        name: values.name.trim(),
        faGroupId: Number(values.faGroupId),
        okofId: values.okofId == null ? null : Number(values.okofId),
      };
      try {
        await updateMutation.mutateAsync({ id, payload });
        toast.success(t("settings.messages.updated"));
        setEditing(false);
      } catch (error) {
        errorHandlers(error);
      }
    },
  });

  const close = () => {
    setEditing(false);
    formik.resetForm();
    onClose();
  };

  return (
    <Modal open={open} onCancel={close} footer={null} width={1100} destroyOnHidden title={record?.name ?? t("fa.form.detail")}>
      {detailQuery.isLoading ? (
        <div className="flex justify-center p-10"><Spin /></div>
      ) : detailQuery.isError || !record ? (
        <Alert type="error" showIcon message={t("error.title")} description={t("error.subtitle")} />
      ) : editing ? (
        <Form layout="vertical" onFinish={formik.handleSubmit}>
          <FaAssetFormFields formik={formik} assetKindId={record.assetKindId} />
          <div className="mt-4 flex justify-end gap-3">
            <Button icon={<X className="size-4" />} onClick={() => { formik.resetForm(); setEditing(false); }}>{t("common.cancel")}</Button>
            <Button type="primary" htmlType="submit" icon={<Save className="size-4" />} loading={updateMutation.isPending}>{t("common.save")}</Button>
          </div>
        </Form>
      ) : (
        <FaAssetReadonlyView
          record={record}
          action={
            permissions.includes(faAssetPermissions.update) ? (
              <Button icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>{t("common.edit")}</Button>
            ) : undefined
          }
        />
      )}
    </Modal>
  );
}
