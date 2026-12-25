import { filterByLabel } from "@/shared/utils/foldUz";
import { Button, Divider, Select, type SelectProps } from "antd";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import PermissionCard from "@/components/ui/card/PermissionCard";
import UnitFormModal, { unitEditPermission } from "@/modules/settings/pages/units/UnitFormModal";

interface UnitSelectProps extends Omit<SelectProps<string>, "onChange"> {
  onChange: (value: string) => void;
  /** 1C's name of the unit: a new one starts from it. */
  initial?: { code: string; name: string };
}

/** Our units, with «add a unit» under the list: one we do not keep yet is made here and chosen at once. */
export function UnitSelect({ initial, onChange, ...props }: UnitSelectProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  return (
    <>
      <Select<string>
        showSearch
        filterOption={filterByLabel}
        {...props}
        onChange={onChange}
        open={open}
        onOpenChange={setOpen}
        popupRender={(menu) => (
          <>
            {menu}
            <PermissionCard permission={unitEditPermission}>
              <Divider style={{ margin: "4px 0" }} />
              <Button
                type="text"
                block
                icon={<Plus className="size-4" />}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  setAdding(true);
                }}
              >
                {t("units.new")}
              </Button>
            </PermissionCard>
          </>
        )}
      />
      {adding && <UnitFormModal open initial={initial} onClose={() => setAdding(false)} onCreated={(id) => onChange(String(id))} />}
    </>
  );
}
