import { Input, Modal } from "antd";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { $axiosPrivate } from "@/services/AxiosService";
import { errorHandlers } from "@/utils/helpers/errorHandlers";

export const unitEditPermission = "PRODUCT_UPDATE";

interface UnitFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (id: number) => void;
  /** The organization's unit to change; none — a new one. */
  unit?: { id: number; code: string; name: string } | null;
  /** What a new unit is first called (1C's own name of it). */
  initial?: { code: string; name: string };
}

/** A unit of measure: the form of the settings page, opened wherever a unit is chosen. Mount it when it opens. */
export default function UnitFormModal({ open, onClose, onCreated, unit, initial }: UnitFormModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [code, setCode] = useState((unit?.code ?? initial?.code ?? "").slice(0, 20));
  const [name, setName] = useState((unit?.name ?? initial?.name ?? "").slice(0, 100));

  const save = useMutation({
    mutationFn: async () => {
      const body = { code: code.trim(), name: name.trim() };
      if (unit) {
        await $axiosPrivate.put(`units/${unit.id}`, body);
        return null;
      }
      return Number((await $axiosPrivate.post<number>("units", body)).data);
    },
    onError: errorHandlers,
    onSuccess: async (id) => {
      // every list of units, so the one just made is there to be chosen
      await queryClient.invalidateQueries({
        predicate: ({ queryKey }) => queryKey[0] === "selectlist" || queryKey.includes("units"),
      });
      toast.success(t("units.saved"));
      if (id) onCreated?.(id);
      onClose();
    },
  });

  const submit = () => {
    if (save.isPending) return;
    if (!code.trim() || !name.trim()) {
      toast.error(t("units.required"));
      return;
    }
    save.mutate();
  };

  return (
    <Modal
      open={open}
      title={unit ? t("units.edit") : t("units.new")}
      okText={t("units.save")}
      confirmLoading={save.isPending}
      onOk={submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm">{t("units.code")} *</span>
          <Input
            autoFocus
            value={code}
            maxLength={20}
            placeholder={t("units.codePlaceholder")}
            onChange={(event) => setCode(event.target.value)}
            onPressEnter={(event) => {
              event.preventDefault();
              submit();
            }}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">{t("units.name")} *</span>
          <Input
            value={name}
            maxLength={100}
            placeholder={t("units.namePlaceholder")}
            onChange={(event) => setName(event.target.value)}
            onPressEnter={(event) => {
              event.preventDefault();
              submit();
            }}
          />
        </label>
      </div>
    </Modal>
  );
}
