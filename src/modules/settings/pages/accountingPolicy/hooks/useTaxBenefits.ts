import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";

export interface TaxBenefitEffect {
  taxKind: string;
  effectKind: string;
  rate: number | null;
  scopeKind: string;
  scopeValues: string[];
  note: string | null;
}

export interface TaxBenefitBrief {
  taxBenefitId: number;
  code: string | null;
  soliqCode: string | null;
  title: string;
  summary: string | null;
  legalBasis: string | null;
  sourceUrl: string | null;
  benefitValidFrom: string | null;
  benefitValidTo: string | null;
  effects: TaxBenefitEffect[];
  /** The organization's traits the conditions held on; null — they do not hold. */
  matchedOn: string[] | null;
}

export interface AppliedTaxBenefit extends TaxBenefitBrief {
  id: number;
  validFrom: string;
  validTo: string | null;
  certificateNumber: string | null;
  certificateDate: string | null;
  note: string | null;
  /** The employees an EMPLOYEE_GROUP effect reaches; none named — all employees. */
  departmentIds: number[];
  positionIds: number[];
  employeeIds: number[];
  status: "ACTIVE" | "NOT_STARTED" | "ENDED";
}

export interface OrganizationOked {
  code: string;
  name: string | null;
  /** The name is the code's own, not its group's. */
  exact: boolean;
}

export interface OrganizationTaxProfile {
  mainOked: OrganizationOked | null;
  otherOkeds: OrganizationOked[];
  specialStatusCodes: string[];
  applied: AppliedTaxBenefit[];
  suggested: TaxBenefitBrief[];
  vatExemptSales: boolean;
  inputVatSplit: "SEPARATE" | "PROPORTIONAL";
  /** Tax Code art. 268: all input VAT to cost while the taxable share is 5% or less (optional). */
  inputVatFullCostUnder5: boolean;
}

export interface AppliedTaxBenefitPayload {
  taxBenefitId: number;
  validFrom: string;
  validTo: string | null;
  certificateNumber: string | null;
  certificateDate: string | null;
  note: string | null;
  departmentIds: number[];
  positionIds: number[];
  employeeIds: number[];
}

export interface OkedOption {
  code: string;
  level: number;
  name: string;
}

export interface CodeName {
  code: string;
  name: string;
}

const base = "/tax-benefits/organization";
export const taxBenefitKeys = {
  profile: (orgId: number | null) => ["tax-benefits", "organization", orgId] as const,
  catalog: (orgId: number | null) => ["tax-benefits", "organization", "catalog", orgId] as const,
  statusOptions: ["tax-benefits", "status-options"] as const,
  okeds: (search: string) => ["okeds", search] as const,
};

const useOrgId = () => useAppSelector((state) => state.organization.id || null);

export const useOrganizationTaxProfile = () => {
  const orgId = useOrgId();
  return useQuery({
    queryKey: taxBenefitKeys.profile(orgId),
    queryFn: async () => (await $axiosPrivate.get<OrganizationTaxProfile>(base)).data,
    enabled: Boolean(orgId),
  });
};

export const useTaxBenefitCatalog = (enabled: boolean) => {
  const orgId = useOrgId();
  return useQuery({
    queryKey: taxBenefitKeys.catalog(orgId),
    queryFn: async () => (await $axiosPrivate.get<TaxBenefitBrief[]>(`${base}/catalog`)).data,
    enabled: Boolean(orgId) && enabled,
  });
};

export const useSpecialStatusOptions = () =>
  useQuery({
    queryKey: taxBenefitKeys.statusOptions,
    queryFn: async () =>
      (await $axiosPrivate.get<CodeName[]>("/tax-benefits/special-statuses/options")).data,
    staleTime: 10 * 60 * 1000,
  });

export const useOkedSearch = (search: string) =>
  useQuery({
    queryKey: taxBenefitKeys.okeds(search),
    queryFn: async () =>
      (await $axiosPrivate.get<OkedOption[]>("/okeds", { params: { search } })).data,
    staleTime: 10 * 60 * 1000,
  });

/** Every change here moves what is suggested and matched: the whole section reloads. */
const useTaxMutation = <T>(fn: (payload: T) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tax-benefits"] }),
  });
};

export const useApplyTaxBenefit = () =>
  useTaxMutation((payload: AppliedTaxBenefitPayload & { id?: number }) => {
    const { id, ...body } = payload;
    return id
      ? $axiosPrivate.put(`${base}/benefits/${id}`, body)
      : $axiosPrivate.post(`${base}/benefits`, body);
  });

export const useRemoveTaxBenefit = () =>
  useTaxMutation((id: number) => $axiosPrivate.delete(`${base}/benefits/${id}`));

export const useSetOrganizationOkeds = () =>
  useTaxMutation((codes: string[]) => $axiosPrivate.put(`${base}/okeds`, { codes }));

export const useSetSpecialStatuses = () =>
  useTaxMutation((codes: string[]) => $axiosPrivate.put("/tax-benefits/special-statuses", { codes }));

export const useSetVatPolicy = () =>
  useTaxMutation((payload: { vatExemptSales: boolean; inputVatSplit: string; inputVatFullCostUnder5: boolean }) =>
    $axiosPrivate.put(`${base}/vat`, payload),
  );

type NamedOption = { id: number; name?: string; nameUz?: string; nameRu?: string };

/** The organization's departments or positions for the benefit's employee group. */
export const useGroupOptions = (path: "manuals/departments" | "manuals/positions", enabled: boolean) => {
  const lang = useAppSelector((state) => state.lang.lang);
  return useQuery({
    queryKey: ["selectlist", lang, path, "tax-benefit-group"],
    queryFn: async () => {
      const { data } = await $axiosPrivate.get<NamedOption[] | { items?: NamedOption[] }>(path);
      const rows = Array.isArray(data) ? data : (data.items ?? []);
      return rows.map((x) => ({ value: x.id, label: x.name ?? x.nameUz ?? String(x.id) }));
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
};
