import { useQuery } from "@tanstack/react-query";
import { bankQueryKeys } from "../constants/queryKeys";
import { bankStatementParserService } from "../services/bankStatementParserService";
import type { BankSummaryParams } from "../types/type";

export const useGetBankSummary = (params: BankSummaryParams) =>
  useQuery({
    queryKey: bankQueryKeys.operations.summary(params),
    queryFn: () => bankStatementParserService.summary(params),
  });
