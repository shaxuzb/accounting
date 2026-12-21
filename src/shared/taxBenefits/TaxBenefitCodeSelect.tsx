import { useQuery } from "@tanstack/react-query";
import { Select } from "antd";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { $axiosPrivate } from "@/services/AxiosService";

/** An entry of the soliq.uz benefits classifier (1C «Виды льгот по налогообложению»). */
export interface TaxBenefitCode {
  id: number;
  soliqCode: string;
  benefitCode: number | null;
  taxKind: string | null;
  groupPath: string | null;
  title: string;
  description: string | null;
  validFrom: string | null;
  validTo: string | null;
}

export const taxBenefitCodeLabel = (code: TaxBenefitCode) =>
  `${code.benefitCode ?? code.soliqCode} — ${code.title}`;

interface Props {
  value?: number | null;
  onChange: (value: number | null) => void;
  disabled?: boolean;
  placeholder?: string;
}

/**
 * Picks a benefit from the classifier, as 1C's «Льгота по НДС» and «Вид льготы при 0% НДС» do: searched by its
 * number, its code or a word of its title.
 */
export default function TaxBenefitCodeSelect({ value, onChange, disabled, placeholder }: Props) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const query = useQuery({
    queryKey: ["tax-benefit-codes", term, value ?? null],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (term) params.set("search", term);
      if (value) params.append("ids", String(value));
      return (await $axiosPrivate.get<TaxBenefitCode[]>(`/tax-benefit-codes?${params.toString()}`)).data;
    },
    staleTime: 60 * 1000,
  });
  return (
    <Select
      showSearch
      allowClear
      className="w-full"
      disabled={disabled}
      value={value ?? undefined}
      placeholder={placeholder ?? t("taxBenefitCodes.placeholder")}
      filterOption={false}
      onSearch={setSearch}
      loading={query.isFetching}
      notFoundContent={t("taxBenefitCodes.notFound")}
      // the legal basis is long: the list is wider than the field so it can be read
      popupMatchSelectWidth={560}
      onChange={(id?: number) => onChange(id ?? null)}
      options={(query.data ?? []).map((code) => ({
        value: code.id,
        label: taxBenefitCodeLabel(code),
        title: code.description ?? code.title,
      }))}
    />
  );
}
