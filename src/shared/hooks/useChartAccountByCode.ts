import { useQuery } from "@tanstack/react-query";
import { $axiosPrivate } from "@/services/AxiosService";
import { selectListEndpoints } from "@/shared/constants/selectLists";

export interface ChartAccountItem {
  id: number;
  number?: string | null;
  isGroup?: boolean;
}

/**
 * The account a 1C-style link names by number: the account itself — a group too, as 1C's
 * «ОСВ по счету 0100» shows the group with all its subaccounts — or, a chart without it,
 * an account under that number («0820» → «0820.2»), at last the first posting account of the
 * same two-digit group (1C's «5100» against a chart that keeps only «5110»).
 */
export const resolveAccountByCode = (chart: ChartAccountItem[] | undefined, code: string) => {
  const accounts = (chart ?? []).filter((x) => x.number);
  const posting = accounts.filter((x) => !x.isGroup);
  return (
    accounts.find((x) => x.number === code) ??
    posting.find((x) => x.number!.startsWith(code)) ??
    posting.find((x) => x.number!.startsWith(code.slice(0, 2)))
  );
};

/** The organization's chart of accounts (one shared cached copy). */
export const useChartAccounts = (enabled = true) =>
  useQuery({
    queryKey: ["chart-accounts", "by-code"],
    queryFn: () =>
      $axiosPrivate
        .get<ChartAccountItem[]>(selectListEndpoints.chartAccountsSelectList)
        .then((res) => res.data),
    enabled,
    staleTime: 5 * 60_000,
  });
