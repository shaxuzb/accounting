import type { HTMLAttributes, MouseEvent } from "react";

/** Opens a row by a click anywhere on it but its own buttons, links and checkboxes (and the pop-ups they open). */
export const openOnRowClick = (open: () => void): HTMLAttributes<HTMLElement> => ({
  className: "cursor-pointer",
  onClick: (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (!event.currentTarget.contains(target) || target.closest("button, a, input, label, .ant-table-selection-column")) return;
    open();
  },
});
