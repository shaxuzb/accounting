import type { User } from "@/shared/types";
import { $axiosPrivate, $axiosPublic } from "./AxiosService";

export interface LoginPayload {
  userName: string;
  password: string;
  /** The second step, once the server asked for it (Auth.TwoFactorRequired). */
  code?: string;
}

export interface LoginResponse {
  token: string;
  user: User | null;
  // ;organizationId?: string | number;
  // [key: string]: unknown
}

export const authService = {
  login: async (payload: LoginPayload) => {
    const data = await $axiosPublic.post<LoginResponse>("/auth/login", payload);
    return data;
  },

  authCheck: async () => await $axiosPrivate.get("/auth/check-token"),
};
