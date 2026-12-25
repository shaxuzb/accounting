import { Suspense, useState, type ReactNode } from "react";
import { useAppSelector } from "@/store/hooks";
import { openFormsByPath } from "./inlineCreate";

interface OpenRecordAreaProps {
  /** The list the record belongs to (a `selectListEndpoints` path): it names the card that opens. */
  path: string;
  id: number | null | undefined;
  /** The field the record is chosen in. */
  children: ReactNode;
  className?: string;
}

/**
 * A plain select of a document's line whose chosen record opens by a double click, as SelectCustom's
 * fields do (1C: a double click on the cell's value). Without a value or the right it is only the field.
 */
export default function OpenRecordArea({ path, id, children, className = "min-w-0 flex-1" }: OpenRecordAreaProps) {
  const [openedId, setOpenedId] = useState<number | null>(null);
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions ?? []);
  const card = openFormsByPath[path];
  const canOpen = Boolean(card && id && id > 0 && permissions.includes(card.openPermission));
  const Form = card?.Form;
  return (
    <>
      <div
        className={className}
        onDoubleClick={
          canOpen
            ? () => {
                // the first click opened the list: leaving the field shuts it
                (document.activeElement as HTMLElement | null)?.blur();
                setOpenedId(id!);
              }
            : undefined
        }
      >
        {children}
      </div>
      {Form && openedId !== null && (
        <Suspense fallback={null}>
          <Form open id={openedId} onClose={() => setOpenedId(null)} />
        </Suspense>
      )}
    </>
  );
}
