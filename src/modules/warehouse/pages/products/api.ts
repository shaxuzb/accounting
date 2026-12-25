import { $axiosPrivate } from "@/services/AxiosService";
import { productEndpoints } from "./constants/endpoints";
import type {
  ProductListResponse,
} from "./types/type";

export const productService = {
  list: (params?: Record<string, unknown>) =>
    $axiosPrivate
      .get<ProductListResponse>(productEndpoints.list, { params })
      .then((res) => res.data),
};
