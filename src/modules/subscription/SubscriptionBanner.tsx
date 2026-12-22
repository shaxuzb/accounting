import { Alert } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useSubscription } from "./api";

/** Days before the end when the reminder appears. */
const REMIND_DAYS = 5;

/** Above every page: the subscription ends soon, is late, or writing has closed. Nothing is shown otherwise. */
export default function SubscriptionBanner() {
  const { t } = useTranslation();
  const { data } = useSubscription();
  if (!data || data.isUnlimited) return null;

  const left = data.until ? dayjs(data.until).startOf("day").diff(dayjs().startOf("day"), "day") : null;
  const soon = (data.state === "TRIAL" || data.state === "ACTIVE") && left !== null && left <= REMIND_DAYS;
  if (!soon && data.canWrite && data.state !== "GRACE") return null;

  const key = soon ? (data.state === "TRIAL" ? "trialEnds" : "paidEnds") : data.state;
  return (
    <Alert
      banner
      type={data.canWrite ? "warning" : "error"}
      message={
        <span>
          {t(`subscription.banner.${key}`, {
            until: dayjs(data.until).format("DD.MM.YYYY"),
            closes: dayjs(data.readOnlyFrom).format("DD.MM.YYYY"),
          })}{" "}
          <Link to="/main/subscription" className="font-semibold underline">
            {t("subscription.open")}
          </Link>
        </span>
      }
    />
  );
}
