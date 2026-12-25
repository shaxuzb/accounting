import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { $axiosPrivate } from "@/services/AxiosService";
import { selectListEndpoints, selectListKeys } from "@/shared/constants/selectLists";
import type { SelectData } from "@/shared/types";
import { setOrganization } from "@/store/features/organizationSlice";
import { useAppDispatch } from "@/store/hooks";

export const organizationsQuery = {
  queryKey: [selectListKeys.organization],
  queryFn: async (): Promise<SelectData[]> =>
    (await $axiosPrivate.get(selectListEndpoints.organizationsSelectList)).data,
};

/** Makes another organization the current one. False when the user has no such organization. */
export const useSwitchOrganization = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useCallback(
    async (organizationId: number) => {
      const organizations = await queryClient.ensureQueryData(organizationsQuery);
      const selected = organizations.find((organization) => organization.id === organizationId);
      if (!selected) return false;

      // 1. localStorage ni sinxron yangilaymiz (axios interceptor shu yerdan o'qiydi)
      dispatch(
        setOrganization({
          organizationId: selected.id,
          organizationName: selected.name,
          code: selected.organizationTypeCode,
          useContractAccounting: selected.useContractAccounting,
        }),
      );

      // 2. Barcha query'larni stale qilib, active bo'lganlarini yangi x-org-id bilan qayta fetch qilamiz
      //    (organizations select list bundan mustasno — u org ga bog'liq emas)
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== selectListKeys.organization,
      });
      return true;
    },
    [dispatch, queryClient],
  );
};
