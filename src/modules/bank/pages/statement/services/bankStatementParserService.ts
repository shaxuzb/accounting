import { $axiosPrivate } from "@/services/AxiosService";
import type { Paginated } from "@/shared/types";
import type { QueryParams } from "@/shared/types/api";
import { bankStatementEndpoints } from "../constants/endpoints";
import type { BankOperationData, BankSummary, BankSummaryParams } from "../types/type";
import type {
  BankCounterpartiesCreatePayload,
  BankOperationCreatePayload,
  BankOperationsCreatePayload,
} from "../types/form";

type UnknownRecord = Record<string, unknown>;

const toRecord = (value: unknown): UnknownRecord =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};

const toNumber = (value: unknown, fallback: number) => {
  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : fallback;
};

const normalizeBankOperationList = (
  value: unknown,
): Paginated<BankOperationData> => {
  const response = toRecord(value);
  const nested = toRecord(response.data ?? response.result);
  const root = Object.keys(nested).length > 0 ? nested : response;
  const rawItems = root.items ?? root.results ?? root.rows;
  const items = Array.isArray(rawItems)
    ? (rawItems as BankOperationData[])
    : [];

  return {
    items,
    total: toNumber(root.total ?? root.totalCount ?? root.count, items.length),
    page: toNumber(root.page ?? root.pageNumber, 1),
    pageSize: toNumber(root.pageSize, items.length),
  };
};

export interface BankStatementParsePayload {
  file: File;
  bankId: number;
}

export const bankStatementParserService = {
  parse: async ({ file, bankId }: BankStatementParsePayload) => {
    const formData = new FormData();
    formData.append("File", file);
    formData.append("BankId", String(bankId));

    const { data } = await $axiosPrivate.post<unknown>(
      bankStatementEndpoints.parser.parse,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return data;
  },
  listOperations: async (params?: QueryParams) => {
    const { data } = await $axiosPrivate.get<unknown>(
      bankStatementEndpoints.operations.list,
      { params },
    );
    return normalizeBankOperationList(data);
  },
  summary: async (params: BankSummaryParams) => {
    const { data } = await $axiosPrivate.get<BankSummary>(
      bankStatementEndpoints.operations.summary,
      { params },
    );
    return data;
  },
  detailOperation: async (id: string | number) => {
    const { data } = await $axiosPrivate.get<BankOperationData>(
      bankStatementEndpoints.operations.detail(id),
    );
    return data;
  },
  createManyOperations: async (payload: BankOperationsCreatePayload) => {
    const { data } = await $axiosPrivate.post<number[]>(
      bankStatementEndpoints.operations.createMany,
      payload,
    );
    return data;
  },
  createManyCounterparties: async (
    payload: BankCounterpartiesCreatePayload,
  ) => {
    const { data } = await $axiosPrivate.post<unknown>(
      bankStatementEndpoints.counterpartyCards.createMany,
      payload,
    );
    return data;
  },
  createOperation: async (
    payload: BankOperationCreatePayload,
  ) => {
    const { data } = await $axiosPrivate.post<BankOperationData>(
      bankStatementEndpoints.operations.create,
      payload,
    );
    return data;
  },
  updateOperation: async (
    id: string | number,
    payload: BankOperationCreatePayload,
  ) => {
    const { data } = await $axiosPrivate.put<BankOperationData>(
      bankStatementEndpoints.operations.update(id),
      payload,
    );
    return data;
  },
  confirmOperation: async (id: string | number) => {
    const { data } = await $axiosPrivate.post<BankOperationData>(
      bankStatementEndpoints.operations.confirm(id),
    );
    return data;
  },
  cancelOperation: async (id: string | number) => {
    const { data } = await $axiosPrivate.post<BankOperationData>(
      bankStatementEndpoints.operations.cancel(id),
    );
    return data;
  },
};

/**
 * 1C «Создать не найденные»: a counterparty made from the statement gets, like in 1C, its bank account
 * (the statement's account number and MFO) and a main contract of the payment's kind, so its rows import at once.
 * Each part is made only when it can be: an MFO not in the bank list leaves the account for the row's «+».
 */
export const createStatementCounterpartyDetails = async (input: {
  counterpartyId: number;
  accountNumber: string;
  mfo: string;
  currencyId: number | null;
  /** 1 — with a supplier (money paid out), 2 — with a buyer (money received). */
  contractTypeId: number;
  contractDate: string;
  contractNumber: string;
}): Promise<{ bankAccountId: number | null; contractId: number | null }> => {
  let bankAccountId: number | null = null;
  let contractId: number | null = null;
  const digits = input.accountNumber.replace(/\D/g, "");
  const mfo = input.mfo.replace(/\D/g, "");
  if (digits.length === 20 && mfo.length === 5 && input.currencyId) {
    try {
      const { data: branch } = await $axiosPrivate.get<{ id?: number; bankId?: number }>("banks/branches", { params: { mfo } });
      if (branch?.bankId) {
        const { data } = await $axiosPrivate.post<{ id?: number } | number>("counterparty-bank-accounts", {
          counterpartyId: input.counterpartyId,
          bankId: branch.bankId,
          bankBranchId: branch.id ?? null,
          accountNumber: digits,
          currencyId: input.currencyId,
          isMain: true,
        });
        bankAccountId = typeof data === "number" ? data : (data?.id ?? null);
      }
    } catch {
      bankAccountId = null;
    }
  }
  try {
    const { data } = await $axiosPrivate.post<{ id?: number } | number>("contracts", {
      counterpartyId: input.counterpartyId,
      contractTypeId: input.contractTypeId,
      contractNumber: input.contractNumber,
      currencyId: input.currencyId,
      contractDate: input.contractDate,
      startDate: input.contractDate,
      isDefault: true,
      priceIncludesVat: true,
      isTaxAgentVat: false,
    });
    contractId = typeof data === "number" ? data : (data?.id ?? null);
  } catch {
    contractId = null;
  }
  return { bankAccountId, contractId };
};
