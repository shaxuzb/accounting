import { $axiosPrivate } from "@/services/AxiosService";
import type { Paginated } from "@/shared/types";
import { productEndpoints } from "../constants/endpoints";

export interface GroupProduct {
  id: number;
  name: string;
  code?: string | null;
  barcode?: string | null;
  mxik?: string | null;
  unitName?: string;
  stateId: number;
  stateName?: string;
}

/** The row of the products put in no group. */
export const NO_GROUP_ID = 0;
export const GROUP_PAGE_SIZE = 100;

export const fetchGroupProducts = (groupId: number, isService: boolean, page: number, search?: string) =>
  $axiosPrivate
    .get<Paginated<GroupProduct>>(productEndpoints.products, {
      params: {
        ...(groupId === NO_GROUP_ID ? { withoutGroup: true } : { productGroupId: groupId }),
        isService,
        search: search || undefined,
        page,
        pageSize: GROUP_PAGE_SIZE,
      },
    })
    .then((res) => res.data);
