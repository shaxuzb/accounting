import { lazy, type ComponentType, type LazyExoticComponent } from "react";

import { faAssetPermissions } from "@/modules/fa/pages/faAsset/constants/permissions";
import { chartAccountsPermissions } from "@/modules/settings/pages/chartAccounts/constants/permissions";
import { warehousePermissions } from "@/modules/settings/pages/warehouse/constants/permissions";
import { productPermissions } from "@/modules/warehouse/pages/products/constants/permissions";
import { productGroupsPermissions } from "@/modules/settings/pages/productGroups/constants/permissions";
import { payrollEmployeePermissions } from "@/modules/settings/pages/payrollEmployees/constants/permissions";
import { departmentsPermissions } from "@/modules/settings/pages/departments/constants/permissions";
import { positionsPermissions } from "@/modules/settings/pages/positions/constants/permissions";
import { counterpartyPermissions } from "@/modules/settings/pages/counterparty/constants/permissions";
import { contractPermissions } from "@/modules/contract/constants/permissions";
import { cashBoxPermissions } from "@/modules/settings/pages/cashbox/constants/permissions";
import { orgBankAccountsPermissions } from "@/modules/settings/pages/orgBankAccounts/constants/permissions";
import { counterpartybankaccountPermissions } from "@/modules/settings/pages/counterpartybankaccount/constants/permissions";
import { selectListEndpoints } from "@/shared/constants/selectLists";

/**
 * The records a select field can make on the spot, in their own modal form (1C: «Создать»
 * beside the field), without leaving the document. Each form is loaded when first opened.
 */
export type InlineCreateKind = "warehouse" | "department" | "position" | "unit";

interface InlineCreateFormProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (id: number) => void;
  /** The record to open (1C: «Открыть» from the field); none — a new one. */
  id?: number | null;
}

export const inlineCreateForms: Record<
  InlineCreateKind,
  {
    permission: string;
    /** Who may open the chosen record's card from the field; none — it has no card. */
    openPermission?: string;
    Form: LazyExoticComponent<ComponentType<InlineCreateFormProps>>;
  }
> = {
  warehouse: {
    permission: warehousePermissions.create,
    openPermission: warehousePermissions.detail,
    Form: lazy(() => import("@/modules/settings/pages/warehouse/screens/WarehouseAddEditPage")),
  },
  department: {
    permission: departmentsPermissions.create,
    openPermission: departmentsPermissions.detail,
    Form: lazy(() => import("@/modules/settings/pages/departments/screens/DepartmentAddEditPage")),
  },
  position: {
    permission: positionsPermissions.create,
    openPermission: positionsPermissions.detail,
    Form: lazy(() => import("@/modules/settings/pages/positions/screens/PositionAddEditPage")),
  },
  // a shared unit is nobody's to change, so a field only adds one
  unit: {
    permission: productPermissions.update,
    Form: lazy(() => import("@/modules/settings/pages/units/UnitFormModal")),
  },
};

/**
 * The cards a field opens by what it lists (1C «Открыть»: the magnifier beside a chosen value, or
 * a double-click on it), so every field over these lists opens the chosen record in place, in
 * whatever document it stands.
 */
type OpenFormModule = { default: ComponentType<never> };
/** A card with the field's own props (open, onClose, id); its other props are optional. */
const openable = (load: () => Promise<OpenFormModule>) =>
  lazy(load as unknown as () => Promise<{ default: ComponentType<InlineCreateFormProps> }>);

export const openFormsByPath: Record<
  string,
  { openPermission: string; Form: LazyExoticComponent<ComponentType<InlineCreateFormProps>> }
> = {
  [selectListEndpoints.counterpartiesSelectList]: {
    openPermission: counterpartyPermissions.detail,
    Form: openable(() => import("@/modules/settings/pages/counterparty/screens/CounterpartyCardModal")),
  },
  [selectListEndpoints.productsSelectList]: {
    openPermission: productPermissions.detail,
    Form: openable(() => import("@/modules/warehouse/pages/products/components/ProductCardModal")),
  },
  // a group is made in the settings; a field opens the chosen one
  [selectListEndpoints.productGroupsSelectList]: {
    openPermission: productGroupsPermissions.update,
    Form: openable(() => import("@/modules/settings/pages/productGroups/screens/ProductGroupAddEditPage")),
  },
  // employees are chosen from the HR list, not a select-list endpoint
  "hr/employees": {
    openPermission: payrollEmployeePermissions.view,
    Form: openable(() => import("@/modules/settings/pages/payrollEmployees/screens/EmployeeCardModal")),
  },
  [selectListEndpoints.contractsSelectList]: {
    openPermission: contractPermissions.detail,
    Form: openable(() => import("@/modules/contract/screens/ContractAddEditPage")),
  },
  [selectListEndpoints.warehousesSelectList]: {
    openPermission: warehousePermissions.detail,
    Form: inlineCreateForms.warehouse.Form,
  },
  [selectListEndpoints.departmentsSelectList]: {
    openPermission: departmentsPermissions.detail,
    Form: inlineCreateForms.department.Form,
  },
  [selectListEndpoints.positionsSelectList]: {
    openPermission: positionsPermissions.detail,
    Form: inlineCreateForms.position.Form,
  },
  [selectListEndpoints.cashBoxesSelectList]: {
    openPermission: cashBoxPermissions.detail,
    Form: openable(() => import("@/modules/settings/pages/cashbox/screens/CashBoxAddEditPage")),
  },
  [selectListEndpoints.orgBankAccountsSelectList]: {
    openPermission: orgBankAccountsPermissions.detail,
    Form: openable(() => import("@/modules/settings/pages/orgBankAccounts/screens/OrgBankAccountAddEditPage")),
  },
  // 1C: the account field opens the chart-of-accounts card
  [selectListEndpoints.chartAccountsSelectList]: {
    openPermission: chartAccountsPermissions.detail,
    Form: openable(() => import("@/modules/settings/pages/chartAccounts/screens/ChartAccountAddEditPage")),
  },
  // 1C: a fixed asset field opens the asset's card
  [selectListEndpoints.faAssetsSelectList]: {
    openPermission: faAssetPermissions.detail,
    Form: openable(() => import("@/modules/fa/pages/faAsset/screens/FaAssetCardModal")),
  },
  [selectListEndpoints.counterPartyBankAccounts]: {
    openPermission: counterpartybankaccountPermissions.detail,
    Form: openable(() => import("@/modules/settings/pages/counterpartybankaccount/screens/CounterpartyBankAccountAddEditPage")),
  },
};
