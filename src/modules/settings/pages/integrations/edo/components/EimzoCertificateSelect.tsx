import { filterByLabel } from "@/shared/utils/foldUz";
import { Select } from "antd";
import dayjs from "dayjs";
import { CheckCircle2 } from "lucide-react";
import { useMemo } from "react";
import type { ICertificate } from "@/features/eimzo";

interface Props {
  certificates: ICertificate[];
  value?: string;
  onChange: (serialNumber: string) => void;
  placeholder?: string;
  className?: string;
}

const joined = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" - ");
const person = (certificate: ICertificate) => certificate.ownerName || certificate.CN || certificate.name;
/** A personal key has no organization: its only line is the person. */
const organization = (certificate: ICertificate) =>
  certificate.O ? joined(certificate.O, certificate.TIN) : null;
const personLine = (certificate: ICertificate) =>
  joined(person(certificate), certificate.PINFL || (certificate.O ? null : certificate.TIN));
const period = (certificate: ICertificate) =>
  `${dayjs(certificate.validFrom).format("DD.MM.YYYY")} - ${dayjs(certificate.validTo).format("DD.MM.YYYY")}`;

/** The E-IMZO keys as the taxpayer knows them: period, organization and INN, person and PINFL, position. */
export default function EimzoCertificateSelect({ certificates, value, onChange, placeholder, className = "w-full" }: Props) {
  const bySerial = useMemo(
    () => new Map(certificates.map((certificate) => [certificate.serialNumber, certificate])),
    [certificates],
  );
  const options = useMemo(
    () =>
      certificates.map((certificate) => ({
        value: certificate.serialNumber,
        label: [organization(certificate), personLine(certificate), certificate.T, certificate.serialNumber]
          .filter(Boolean)
          .join(" "),
      })),
    [certificates],
  );

  return (
    <Select
      className={className}
      value={value}
      onChange={onChange}
      options={options}
      placeholder={placeholder}
      showSearch
      filterOption={filterByLabel}
      listHeight={420}
      labelRender={(selected) => {
        const certificate = bySerial.get(String(selected.value));
        return certificate ? (organization(certificate) ?? personLine(certificate)) : selected.label;
      }}
      optionRender={(option) => {
        const certificate = bySerial.get(String(option.value));
        if (!certificate) return option.label;
        const company = organization(certificate);
        return (
          <div className="flex items-start gap-2 py-1 whitespace-normal">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1 break-words">
              <div className="text-xs text-secondary-text">{period(certificate)}</div>
              {company && <div className="text-sm text-heading uppercase">{company}</div>}
              <div className="text-sm text-heading uppercase">{personLine(certificate)}</div>
              {certificate.T && <div className="mt-0.5 text-xs text-text uppercase">{certificate.T}</div>}
            </div>
          </div>
        );
      }}
    />
  );
}
