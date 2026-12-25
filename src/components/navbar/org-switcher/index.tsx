import React from "react";
import { useAppSelector } from "@/store/hooks";
import { organizationsQuery, useSwitchOrganization } from "@/shared/hooks/useSwitchOrganization";
import { useQuery } from "@tanstack/react-query";
import { Select } from "antd";
import type { SelectData } from "@/shared/types";
import { useTranslation } from "react-i18next";

const OrgSwitcher: React.FC = () => {
  const { t } = useTranslation();
  const switchOrganization = useSwitchOrganization();
  const currentOrg = useAppSelector((state) => state.organization);
  const { data: organizations = [], isLoading } = useQuery<SelectData[]>(organizationsQuery);

  if (currentOrg.selectListType === "hidden") return null;

  if (!organizations.length && !isLoading) return null;

  const handleChange = (value: number) => {
    if (value !== currentOrg.id) void switchOrganization(value);
  };

  return (
    <div className="flex items-center gap-1.5">
      <Select
        loading={isLoading}
        disabled={currentOrg.selectListType === "disabled"}
        value={currentOrg.id || undefined}
        onChange={handleChange}
        options={organizations.map((org) => ({
          value: org.id,
          label: org.name,
        }))}
        variant="outlined"
        className="min-w-32! border border-border rounded-lg shadow-sm "
        // className="min-w-32 max-w-48 [&_.ant-select-selector]:!px-0 [&_.ant-select-selection-item]:!text-sm [&_.ant-select-selection-item]:!font-medium [&_.ant-select-selection-item]:!text-text"
        popupMatchSelectWidth={false}
        placeholder={t("settings.fields.organization")}
        size="medium"
      />
    </div>
  );
};

export default OrgSwitcher;
