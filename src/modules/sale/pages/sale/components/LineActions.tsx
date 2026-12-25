import { Button } from "antd";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  disabled?: boolean;
  /** Without it the line has no place to move to (an empty new row). */
  onMove?: (step: -1 | 1) => void;
  first?: boolean;
  last?: boolean;
  onRemove: () => void;
}

/** A document line's own buttons: up, down (the order it is printed in), remove. */
export default function LineActions({ disabled, onMove, first, last, onRemove }: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-end">
      {onMove && (
        <>
          <Button
            type="text"
            size="small"
            aria-label={t("sale.actions.moveUp")}
            title={t("sale.actions.moveUp")}
            icon={<ArrowUp className="size-3.5" />}
            disabled={disabled || first}
            onClick={() => onMove(-1)}
          />
          <Button
            type="text"
            size="small"
            aria-label={t("sale.actions.moveDown")}
            title={t("sale.actions.moveDown")}
            icon={<ArrowDown className="size-3.5" />}
            disabled={disabled || last}
            onClick={() => onMove(1)}
          />
        </>
      )}
      <Button
        danger
        type="text"
        size="small"
        aria-label={t("common.delete")}
        icon={<Trash2 className="size-4" />}
        disabled={disabled}
        onClick={onRemove}
      />
    </div>
  );
}
