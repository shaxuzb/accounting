import { Tag } from "antd";
import { useTranslation } from "react-i18next";

interface Props {
  posted: number;
  unposted: number;
  cancelled: number;
}

/** How many of the document's sales are posted, waiting and cancelled; one word when all are alike. */
export default function SaleServiceStateTags({ posted, unposted, cancelled }: Props) {
  const { t } = useTranslation();
  const states = [
    { key: "posted", count: posted, color: "green" },
    { key: "unposted", count: unposted, color: "gold" },
    { key: "cancelled", count: cancelled, color: "red" },
  ].filter((state) => state.count > 0);
  return (
    <>
      {states.map((state) => (
        <Tag key={state.key} color={state.color}>
          {t(`saleService.state.${state.key}`)}
          {states.length > 1 ? `: ${state.count}` : ""}
        </Tag>
      ))}
    </>
  );
}
