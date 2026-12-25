import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AutoComplete, Form, Input, Select, Spin } from "antd";
import { getIn, type FormikProps } from "formik";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { barcodeOf } from "./barcode";
import { getMxik, isFullMxik, searchMxik, type MxikItem, type MxikPackage } from "./mxik";

interface MxikFieldProps<T extends object> {
  label: string;
  formik: FormikProps<T>;
  fieldName?: string;
  required?: boolean;
  /** The classifier's card for the code that was picked or typed in full, and its barcode. */
  onResolved: (item: MxikItem, barcode: string | null) => void;
}

const SEARCH_DELAY_MS = 350;
const MIN_SEARCH_LENGTH = 3;

/** The MXIK code, looked up at tasnif.soliq.uz by its digits or by name. Typing it by hand always stays possible. */
export default function MxikField<T extends object>({
  label,
  formik,
  fieldName = "mxik",
  required = false,
  onResolved,
}: MxikFieldProps<T>) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const value = String(getIn(formik.values, fieldName) ?? "");
  const fieldError = getIn(formik.errors, fieldName) as string | undefined;
  const fieldTouched = Boolean(getIn(formik.touched, fieldName));
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [resolving, setResolving] = useState(false);
  const [notice, setNotice] = useState<"notFound" | "unavailable" | null>(null);
  const resolvedCode = useRef<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  // the form was cleared or reopened: the same code must be looked up again
  useEffect(() => {
    if (value !== resolvedCode.current) resolvedCode.current = null;
  }, [value]);

  const search = useQuery({
    queryKey: ["mxik-search", i18n.language, debounced],
    queryFn: () => searchMxik(debounced),
    enabled: debounced.length >= MIN_SEARCH_LENGTH && !isFullMxik(debounced),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const results = search.data ?? [];

  const resolve = async (code: string, searched: string) => {
    if (resolvedCode.current === code) return;
    resolvedCode.current = code;
    // the search already has the name, if the card itself cannot be read
    const found = results.find((item) => item.code === code);
    const answer = (item: MxikItem) => onResolved(item, barcodeOf(searched, item));
    setResolving(true);
    setNotice(null);
    try {
      const item = await queryClient.fetchQuery({
        queryKey: ["mxik-code", i18n.language, code],
        queryFn: () => getMxik(code),
        staleTime: 60 * 60 * 1000,
        retry: false,
      });
      if (resolvedCode.current !== code) return;
      if (item ?? found) answer((item ?? found)!);
      else setNotice("notFound");
    } catch {
      if (resolvedCode.current !== code) return;
      if (found) answer(found);
      setNotice("unavailable");
    } finally {
      if (resolvedCode.current === code) setResolving(false);
    }
  };

  const handleChange = (next: string) => {
    const text = next ?? "";
    void formik.setFieldValue(fieldName, text, true);
    setNotice(null);
    if (text !== resolvedCode.current) {
      resolvedCode.current = null;
      setResolving(false);
    }
    if (isFullMxik(text.trim())) {
      setQuery("");
      void resolve(text.trim(), query);
    } else {
      setQuery(text);
    }
  };

  const hint = !value
    ? undefined
    : resolving
    ? t("products.mxik.resolving")
    : notice
      ? t(`products.mxik.${notice}`)
      : search.isError
        ? t("products.mxik.unavailable")
        : undefined;

  return (
    <Form.Item
      className="flex flex-col"
      label={
        <span>
          {t(label)} {required && <span className="text-red-500">*</span>}
        </span>
      }
      validateStatus={fieldTouched && fieldError ? "error" : ""}
      help={fieldTouched && fieldError ? t(String(fieldError)) : undefined}
      extra={hint}
    >
      <AutoComplete
        value={value}
        onChange={handleChange}
        options={results.map((item) => ({
          value: item.code,
          label: (
            <div className="py-0.5 whitespace-normal">
              <div className="font-mono text-xs text-secondary-text">{item.code}</div>
              <div className="text-sm break-words">{item.name}</div>
            </div>
          ),
        }))}
        filterOption={false}
        popupMatchSelectWidth={460}
        notFoundContent={
          search.isFetching ? <Spin size="small" /> : debounced.length >= MIN_SEARCH_LENGTH && search.isSuccess ? t("products.mxik.noResults") : null
        }
      >
        <Input
          name={fieldName}
          placeholder={t("products.mxik.placeholder")}
          autoComplete="off"
          style={{ backgroundColor: "transparent", padding: "0px 10px", height: "30px" }}
        />
      </AutoComplete>
    </Form.Item>
  );
}

/** Shown when a code has several packages: the right one is the user's to say. */
export function MxikPackageSelect({
  packages,
  value,
  onChange,
}: {
  packages: MxikPackage[];
  value?: string | null;
  onChange: (pack: MxikPackage) => void;
}) {
  const { t } = useTranslation();
  return (
    <Form.Item label={t("products.mxik.package")}>
      <Select
        value={value || undefined}
        style={{ height: 30 }}
        options={packages.map((pack) => ({ value: pack.code, label: `${pack.name} — ${pack.code}` }))}
        onChange={(code: string) => {
          const pack = packages.find((item) => item.code === code);
          if (pack) onChange(pack);
        }}
      />
    </Form.Item>
  );
}
