import { Suspense, useState, type ReactNode } from "react";
import { Button, Tooltip } from "antd";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@/store/hooks";
import { openFormsByPath } from "./inlineCreate";

interface OpenRecordLinkProps {
  /** The list the record belongs to (a `selectListEndpoints` path): it names the card that opens. */
  path: string;
  id: number | null | undefined;
  /** The text the record is shown by; left out, a magnifier button opens the card (beside a field). */
  children?: ReactNode;
}

/**
 * A record named in a document: a click opens its card in place, as 1C opens a field's value. With
 * text it is a link (a posted document's field or line), without it a magnifier button beside a
 * field the form edits by itself. Without the right to see the card, or with no card for the list,
 * the text stays plain and the button is not shown.
 */
export default function OpenRecordLink({ path, id, children }: OpenRecordLinkProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions ?? []);
  const card = openFormsByPath[path];
  if (!card || !id || id <= 0 || !permissions.includes(card.openPermission))
    return children === undefined ? null : <>{children}</>;
  const Form = card.Form;
  return (
    <>
      {children === undefined ? (
        <Tooltip title={t("common.openCard")}>
          <Button icon={<Search className="size-4" />} aria-label={t("common.openCard")} onClick={() => setOpen(true)} />
        </Tooltip>
      ) : (
        <button
          type="button"
          className="max-w-full cursor-pointer truncate text-left text-blue-600 hover:underline"
          onClick={() => setOpen(true)}
        >
          {children}
        </button>
      )}
      {open && (
        <Suspense fallback={null}>
          <Form open id={id} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
