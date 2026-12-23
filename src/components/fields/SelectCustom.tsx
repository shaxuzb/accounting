import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";
import { getLocalizedLabel } from "@/shared/utils/localizedLabel";
import { normalizeDocumentAccountOptions } from "@/shared/documentAccounts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Form, type FormProps, Select, Tooltip } from "antd";
import { type FormikProps, getIn } from "formik";
import { Plus, Search } from "lucide-react";
import React, { Suspense, useEffect, useState } from "react";
import { inlineCreateForms, openFormsByPath, type InlineCreateKind } from "./inlineCreate";
import { useTranslation } from "react-i18next";

type FormValues = object;

type SelectValue =
  | string
  | number
  | null
  | undefined
  | (string | number)[];

export type SelectOptionItem = Record<string, unknown> & {
  id: number;
  name?: string;
  number?: string | number;
};

export interface SelectCustomDisplayConfig {
  optionLabel?: (item: SelectOptionItem) => React.ReactNode;
  selectedLabel?: (item: SelectOptionItem) => React.ReactNode;
  searchFields?: readonly string[];
}

interface SelectCustomProps {
  label?: string;
  formik?: FormikProps<FormValues>;
  fieldName?: string;
  value?: SelectValue;
  autoSelectValue?: string | number | null;
  autoSelectKeys?: string[];
  refetchSync?: string;
  queryParams?: Record<string, unknown>;
  getFieldName?: string | null;
  required?: boolean;
  optional?: boolean;
  placeholder?: string;
  readOnly?: boolean;
  path: string;
  enabled?: boolean;
  search?: boolean;
  disabled?: boolean;
  mode?: "multiple" | "tags";
  dinamicLabel?: string;
  displayConfig?: SelectCustomDisplayConfig;
  /** @deprecated Yangi kodda displayConfig.optionLabel ishlating. */
  optionLabel?: (item: SelectOptionItem) => React.ReactNode;
  /** @deprecated Yangi kodda displayConfig.selectedLabel ishlating. */
  selectedLabel?: (item: SelectOptionItem) => React.ReactNode;
  clearable?: boolean;
  disabledValue?: string | number | null;
  getFirst?: boolean;
  getFirstOnlyWhenSingle?: boolean;
  /**
   * When set, an empty field takes the first option only if this says so (e.g. 1C «основной
   * договор»: the list puts the main one first, taken when it is main or the only one).
   */
  getFirstWhen?: (first: SelectOptionItem, options: SelectOptionItem[]) => boolean;
  autoSelectSingle?: boolean;
  marginBottom?: string;
  addOption?: {
    bool: boolean;
    permissionCode: string;
    onClick: () => void;
  };
  /** Makes the record on the spot in its own modal form and picks it (see inlineCreate). */
  createWith?: InlineCreateKind;
  /**
   * Opens the chosen record's card in place, over the document (1C: «Открыть» — the magnifier
   * beside the field, or a double-click on it): view it, change it, close and carry on.
   */
  openOption?: {
    permissionCode: string;
    onOpen: (id: number) => void;
  };
  /** The catalog whose card opens, when the list is read from elsewhere (a document's own account list). */
  openWithPath?: string;
  getFieldNames?: string[] | null;
  getCustomValue?: number | string;
  isOrganizationId?: boolean;
  isPossibleBorrow?: boolean;
  allowedIds?: (number | string)[];
  /** Keeps only the options it accepts (e.g. accounts of a few classes). */
  filterOption?: (item: SelectOptionItem) => boolean;
  onChange?: (value: unknown) => void;
  height?: string;
  /** Width of the open list in px when its options are longer than the field. */
  popupWidth?: number;
}

const normalizeText = (text: unknown): string =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const toSearchText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (Array.isArray(value)) return value.map(toSearchText).join(" ");
  return "";
};

const defaultSearchFields = [
  "name",
  "fullName",
  "shortName",
  "inn",
  "number",
] as const;

const SelectCustom: React.FC<SelectCustomProps> = (props) => {
  const { t } = useTranslation();
  const lang = useAppSelector((state) => state.lang.lang);
  const user = useAppSelector((state) => state.auth?.user);
  const organizationId = useAppSelector(
    (state) => state.organization.id || null,
  );
  const {
    height = "38px",
    label = "",
    formik,
    fieldName = "",
    required = false,
    queryParams,
    search = false,
    optional = false,
    readOnly = false,
    clearable = false,
    dinamicLabel = "name",
    displayConfig,
    optionLabel: legacyOptionLabel,
    selectedLabel: legacySelectedLabel,
    getCustomValue,
    placeholder = "",
    disabledValue = null,
    isPossibleBorrow = false,
    getFieldName = null,
    getFieldNames = null,
    marginBottom = "mb-6",
    refetchSync,
    getFirst = false,
    getFirstOnlyWhenSingle = false,
    getFirstWhen,
    autoSelectSingle = true,
    path,
    enabled = true,
    isOrganizationId = false,
    addOption = {
      bool: false,
      permissionCode: "",
      onClick: () => {},
    },
    disabled = false,
    createWith,
    allowedIds,
    filterOption: keepOption,
    mode,
    onChange,
    value,
    autoSelectValue = null,
    autoSelectKeys = ["id"],
  } = props;

  const [createOpen, setCreateOpen] = useState(false);
  // the chosen record opened in its card (1C «Открыть»); null — the card is shut
  const [openedId, setOpenedId] = useState<number | null>(null);
  // the list's own open state, so a double-click that opens the card shuts it
  const [listOpen, setListOpen] = useState(false);
  const queryClient = useQueryClient();
  const optionLabel = legacyOptionLabel ?? displayConfig?.optionLabel;
  const selectedLabel = legacySelectedLabel ?? displayConfig?.selectedLabel;
  const searchFields = displayConfig?.searchFields ?? defaultSearchFields;

  const requestParams = React.useMemo(
    () =>
      Object.fromEntries(
        Object.entries({
          ...(isOrganizationId && {}),
          ...(isPossibleBorrow && { isPossibleBorrow: true }),
          ...(queryParams ?? {}),
        }).filter(
          ([, value]) =>
            value !== undefined &&
            value !== null &&
            !(typeof value === "string" && value === ""),
        ),
      ),
    [isOrganizationId, isPossibleBorrow, queryParams],
  );

  //   const [searchValue, setSearchValue] = useState<string>("");
  const { data, isFetching, isLoading, isSuccess } = useQuery<
    SelectOptionItem[]
  >({
    queryKey: [
      "selectlist",
      lang,
      organizationId,
      path,
      refetchSync,
      requestParams,
    ],
    queryFn: async () => {
      const response = await $axiosPrivate.get<unknown>(path, {
        params: requestParams,
      });
      const data = response.data;
      return normalizeDocumentAccountOptions<SelectOptionItem>(data);
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: path.startsWith("document-account-settings/")
      ? "always"
      : false,
  });
  const selectOptions = React.useMemo(() => {
    const options = keepOption ? (data ?? []).filter(keepOption) : (data ?? []);
    if (!allowedIds?.length) return options;
    const allowedSet = new Set(allowedIds.map(String));
    return options.filter((item) => allowedSet.has(String(item.id)));
  }, [allowedIds, data, keepOption]);

  const getOptionLabel = React.useCallback(
    (item: SelectOptionItem) =>
      optionLabel?.(item) ??
      (dinamicLabel === "name"
        ? getLocalizedLabel(item, lang)
        : (item[dinamicLabel] as React.ReactNode)),
    [dinamicLabel, lang, optionLabel],
  );

  const getSelectedLabel = React.useCallback(
    (item: SelectOptionItem) => selectedLabel?.(item) ?? getOptionLabel(item),
    [getOptionLabel, selectedLabel],
  );

  const searchConfig = React.useMemo(() => {
    if (!search) return undefined;

    return {
      optionFilterProp: "label",
      filterOption: (input: string, option?: SelectOptionItem) => {
        const searchableText = [
          option?.label,
          option?.id,
          option?.[dinamicLabel],
          ...searchFields.map((field) => option?.[field]),
        ]
          .map(toSearchText)
          .join(" ");

        return normalizeText(searchableText).includes(normalizeText(input));
      },
    };
  }, [dinamicLabel, search, searchFields]);

  const currentValue = formik ? getIn(formik.values, fieldName) : value;
  const hasError = Boolean(
    formik &&
      getIn(formik.touched, fieldName) &&
      getIn(formik.errors, fieldName),
  );
  useEffect(() => {
    const normalizedAutoSelectValue = String(autoSelectValue ?? "")
      .replace(/\s/g, "")
      .trim();
    const autoSelectedOption = normalizedAutoSelectValue
      ? selectOptions.find((option) =>
          autoSelectKeys.some(
            (key) =>
              String(option[key] ?? "")
                .replace(/\s/g, "")
                .trim() === normalizedAutoSelectValue,
          ),
        )
      : undefined;
    const firstOption = autoSelectedOption ?? selectOptions[0];
    const shouldAutoSelect = autoSelectedOption
        ? true
      : getFirstWhen
        ? Boolean(firstOption) && getFirstWhen(firstOption, selectOptions)
      : formik
        ? autoSelectSingle && (selectOptions.length < 2 || getFirst)
        : getFirstOnlyWhenSingle
          ? selectOptions.length === 1
          : getFirst;

    if (
      enabled &&
      isSuccess &&
      shouldAutoSelect &&
      firstOption &&
      mode !== "multiple" &&
      mode !== "tags" &&
      (currentValue === null || currentValue === undefined)
    ) {
      const firstValue = firstOption.id;
      formik?.setFieldValue(fieldName, firstValue, true);
      if (!formik) onChange?.(firstValue);
      if (
        formik &&
        getCustomValue &&
        !Array.isArray(firstOption) &&
        getCustomValue in firstOption
      ) {
        formik.setFieldValue(
          `${String(getCustomValue)}Static`,
          firstOption[getCustomValue],
          true,
        );
      }
      if (formik && getFieldName) {
        formik.setFieldValue(
          getFieldName,
          getOptionLabel(firstOption),
          true,
        );
      }
      if (formik && getFieldNames) {
        getFieldNames.forEach((item) => {
          formik.setFieldValue(item, firstOption[item], true);
        });
      }
    }
  }, [
    isSuccess,
    enabled,
    selectOptions,
    formik,
    fieldName,
    mode,
    getFieldName,
    getFieldNames,
    dinamicLabel,
    optionLabel,
    selectedLabel,
    getCustomValue,
    getOptionLabel,
    getFirst,
    getFirstOnlyWhenSingle,
    getFirstWhen,
    autoSelectSingle,
    currentValue,
    onChange,
    autoSelectValue,
    autoSelectKeys,
  ]);
  // a new record is made where it is chosen, in a modal (1C: «Создать» beside the field)
  const inlineForm = createWith && !addOption.bool ? inlineCreateForms[createWith] : undefined;
  const addAction = inlineForm
    ? { bool: true, permissionCode: inlineForm.permission, onClick: () => setCreateOpen(true) }
    : addOption;
  const canAdd =
    addAction.bool &&
    !readOnly &&
    Boolean(user?.user?.permissions?.includes(addAction.permissionCode));
  const InlineForm = inlineForm?.Form;
  // the chosen record's card in place: the field's own (see inlineCreate) or the caller's
  const openKind = createWith ? inlineCreateForms[createWith] : openFormsByPath[props.openWithPath ?? path];
  const openAction = props.openOption ?? (openKind?.openPermission
    ? { permissionCode: openKind.openPermission, onOpen: (id: number) => setOpenedId(id) }
    : undefined);
  const chosenId =
    mode === "multiple" || mode === "tags" || currentValue === null || currentValue === undefined || currentValue === ""
      ? null
      : Number(currentValue);
  const canOpen =
    Boolean(openAction) &&
    chosenId !== null &&
    Number.isFinite(chosenId) &&
    chosenId > 0 &&
    Boolean(user?.user?.permissions?.includes(openAction!.permissionCode));
  const OpenForm = openKind?.Form;

  return (
    <Form.Item<FormProps>
      className={`flex! flex-col! ${marginBottom}`}
      label={
        label === "" ? (
          false
        ) : (
          <span>
            {t(label)} {required && <span className="text-red-500">*</span>}{" "}
            {optional && <span>({t("common.optional")})</span>}
          </span>
        )
      }
      validateStatus={hasError ? "error" : ""}
      help={
        hasError && formik
          ? (getIn(formik.errors, fieldName) as React.ReactNode)
          : undefined
      }
      rules={[{ required, message: t("validation.required", { field: t(label) }) }]}
    >
      <div className="flex w-full items-stretch gap-1">
      {/* a disabled input swallows mouse events: let them through so a read-only document's
          field still opens its card on a double click, as in 1C */}
      <div
        className="min-w-0 flex-1 [&_.ant-select-disabled_input]:pointer-events-none"
        onDoubleClick={
          canOpen
            ? () => {
                // the first click opened the list: the card opens instead
                setListOpen(false);
                (document.activeElement as HTMLElement | null)?.blur();
                openAction!.onOpen(chosenId!);
              }
            : undefined
        }
      >
      <Select
        value={currentValue as SelectValue}
        mode={mode}
        open={readOnly ? false : listOpen}
        onOpenChange={setListOpen}
        loading={isFetching || isLoading}
        showSearch={searchConfig}
        popupMatchSelectWidth={props.popupWidth ?? true}
        allowClear={clearable}
        // searchValue={searchValue}
        // onSearch={(value) => {
        //   setSearchValue(value);
        // }}
        onClear={() => {
          const clearedValue = mode === "multiple" || mode === "tags" ? [] : null;
          formik?.setFieldValue(fieldName, clearedValue, true);
          onChange?.(clearedValue);
        }}
        // optionFilterProp="children"
        // filterOption={(input, option) => {
        //   const normalizedInput = normalizeText(input);
        //   const normalizedOption = normalizeText(option?.label);
        //   return normalizedOption.includes(normalizedInput);
        // }}
        onChange={(value, option) => {
          if (mode === "multiple" || mode === "tags") {
            formik?.setFieldValue(fieldName, value, true);
            onChange?.(value);
            return;
          }

          const nextValue = formik ? value : value ?? null;

          if (
            formik &&
            getFieldName &&
            option &&
            !Array.isArray(option) &&
            "label" in option
          ) {
            formik.setFieldValue(getFieldName, option.label, true);
          }
          if (formik && getFieldNames) {
            getFieldNames.forEach((item) => {
              if (option && !Array.isArray(option) && item in option) {
                formik.setFieldValue(item, option[item], true);
              }
            });
          }
          if (
            formik &&
            getCustomValue &&
            option &&
            !Array.isArray(option) &&
            getCustomValue in option
          ) {
            formik.setFieldValue(
              `${String(getCustomValue)}Static`,
              option[getCustomValue],
              true,
            );
          }
          if (
            formik &&
            getIn(formik.values, "regionId") &&
            fieldName === "regionId"
          ) {
            formik.setFieldValue("districtId", null, true);
          }
          formik?.setFieldValue(fieldName, nextValue, true);
          onChange?.(nextValue);
        }}
        placeholder={placeholder ? t(placeholder) : ""}
        options={selectOptions.map((item) => ({
          ...item,
          value: item.id,
          label: getOptionLabel(item),
          disabled: disabledValue !== null ? item.id === disabledValue : false,
        }))}
        disabled={disabled}
        style={{
          backgroundColor: "transparent",
          width: "100%",
          height: mode === "multiple" ? "" : height,
          marginBottom: "0px",
        }}
        labelRender={(option) => {
          const item = selectOptions.find(
            (candidate) => String(candidate.id) === String(option.value),
          );
          return item ? getSelectedLabel(item) : option.label;
        }}
        optionRender={
          optionLabel ? (option) => getOptionLabel(option.data) : undefined
        }
      />
      </div>
      {canOpen && (
        <Tooltip title={t("common.openCard")}>
          <Button
            icon={<Search className="size-4" />}
            onClick={() => openAction!.onOpen(chosenId!)}
            aria-label={t("common.openCard")}
            style={{ height: mode === "multiple" ? undefined : height, width: height }}
          />
        </Tooltip>
      )}
      {canAdd && (
        <Tooltip title={t("common.add")}>
          <Button
            icon={<Plus className="size-4" />}
            onClick={addAction.onClick}
            disabled={disabled}
            aria-label={t("common.add")}
            style={{ height: mode === "multiple" ? undefined : height, width: height }}
          />
        </Tooltip>
      )}
      </div>
      {InlineForm && createOpen && (
        <Suspense fallback={null}>
          <InlineForm
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            onCreated={(id) => {
              formik?.setFieldValue(fieldName, id, true);
              onChange?.(id);
              void queryClient.invalidateQueries({
                predicate: (query) =>
                  query.queryKey[0] === "selectlist" && query.queryKey.includes(path),
              });
            }}
          />
        </Suspense>
      )}
      {OpenForm && !props.openOption && openedId !== null && (
        <Suspense fallback={null}>
          <OpenForm
            open
            id={openedId}
            onClose={() => {
              setOpenedId(null);
              // the card may have renamed the record: the field shows it anew
              void queryClient.invalidateQueries({
                predicate: (query) =>
                  query.queryKey[0] === "selectlist" && query.queryKey.includes(path),
              });
            }}
          />
        </Suspense>
      )}
    </Form.Item>
  );
};

export default SelectCustom;
