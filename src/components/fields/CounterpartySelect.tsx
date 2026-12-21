import { lazy, Suspense, useState, type ComponentProps } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  counterpartySelectDisplayConfig,
  selectListEndpoints,
} from "@/shared/constants/selectLists";
import { invalidateSelectListQuery } from "@/shared/utils/invalidateSelectListQuery";
import { counterpartyPermissions } from "@/modules/settings/pages/counterparty/constants/permissions";

import SelectCustom from "./SelectCustom";

// the counterparty form is loaded only when it is opened from a field
const CounterpartyAddEditPage = lazy(
  () => import("@/modules/settings/pages/counterparty/screens/CounterpartyAddEditPage"),
);
// the chosen counterparty's whole card (1C «Открыть»): its tabs, accounts, contracts and debt
const CounterpartyCardModal = lazy(
  () => import("@/modules/settings/pages/counterparty/screens/CounterpartyCardModal"),
);

type SelectCustomProps = ComponentProps<typeof SelectCustom>;
type CounterpartyKind = "supplier" | "client";

type CounterpartySelectProps = Omit<
  SelectCustomProps,
  | "path"
  | "search"
  | "displayConfig"
  | "optionLabel"
  | "selectedLabel"
> & {
  kind: CounterpartyKind;
  /**
   * A «+» beside the field opens the counterparty form in a modal and picks the new one
   * (1C: «Создать» from the field). On by default; a caller's own `addOption` replaces it.
   */
  allowCreate?: boolean;
};

const endpointByKind: Record<CounterpartyKind, string> = {
  supplier: selectListEndpoints.counterpartiesSelectList,
  client: selectListEndpoints.counterpartiesSelectList,
};

export default function CounterpartySelect({
  kind,
  allowCreate = true,
  ...props
}: CounterpartySelectProps) {
  const [createOpen, setCreateOpen] = useState(false);
  // the chosen counterparty's card, opened over the document (1C «Открыть»)
  const [openedId, setOpenedId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { formik, fieldName, onChange } = props;
  const ownCreate = allowCreate && !props.addOption && Boolean((formik && fieldName) || onChange);

  return (
    <>
      <SelectCustom
        {...props}
        path={endpointByKind[kind]}
        search
        displayConfig={counterpartySelectDisplayConfig}
        openOption={
          props.openOption ?? {
            permissionCode: counterpartyPermissions.detail,
            onOpen: (id) => setOpenedId(id),
          }
        }
        addOption={
          props.addOption ??
          (ownCreate
            ? {
                bool: true,
                permissionCode: counterpartyPermissions.create,
                onClick: () => setCreateOpen(true),
              }
            : undefined)
        }
      />
      {ownCreate && createOpen && (
        <Suspense fallback={null}>
          <CounterpartyAddEditPage
            open={createOpen}
            onCreated={(counterparty) => {
              if (formik && fieldName) void formik.setFieldValue(fieldName, counterparty.id, true);
              onChange?.(counterparty.id);
              invalidateSelectListQuery(queryClient, fieldName as string, endpointByKind[kind]);
            }}
            onClose={() => setCreateOpen(false)}
          />
        </Suspense>
      )}
      {openedId !== null && (
        <Suspense fallback={null}>
          <CounterpartyCardModal
            open
            id={openedId}
            onClose={() => {
              setOpenedId(null);
              // a renamed counterparty shows anew in the field
              invalidateSelectListQuery(queryClient, fieldName as string, endpointByKind[kind]);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
