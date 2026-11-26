import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface ScrollTabItem {
  key: string;
  label: ReactNode;
}

interface ScrollTabsProps {
  items: ScrollTabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

/**
 * A row of tabs that may be wider than the page: it scrolls sideways (the wheel, a touchpad, the
 * arrows at its ends), and the chosen tab is brought to the middle, so the tabs next to it show.
 */
export default function ScrollTabs({ items, activeKey, onChange, className }: ScrollTabsProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    setEdges({
      left: row.scrollLeft > 1,
      right: row.scrollLeft + row.clientWidth < row.scrollWidth - 1,
    });
  }, []);

  // the wheel turns the row (a vertical wheel too, while the row overflows)
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const onWheel = (event: WheelEvent) => {
      if (row.scrollWidth <= row.clientWidth) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (delta === 0) return;
      event.preventDefault();
      row.scrollLeft += delta;
    };
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    row.addEventListener("wheel", onWheel, { passive: false });
    row.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      row.removeEventListener("wheel", onWheel);
      row.removeEventListener("scroll", measure);
    };
  }, [measure]);

  // the chosen tab to the middle of the row
  useEffect(() => {
    const row = rowRef.current;
    const tab = row?.querySelector<HTMLElement>(`[data-tab-key="${CSS.escape(activeKey)}"]`);
    if (!row || !tab) return;
    const target = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }, [activeKey, items.length]);

  const page = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.6, behavior: "smooth" });
  };

  const arrow = "absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-secondary-text shadow-sm hover:text-heading";

  return (
    <div className={`relative rounded-xl border border-border bg-card ${className ?? ""}`}>
      {edges.left && (
        <button type="button" aria-label="‹" onClick={() => page(-1)} className={`${arrow} left-1`}>
          <ChevronLeft size={16} />
        </button>
      )}
      <div
        ref={rowRef}
        role="tablist"
        className={`flex gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${edges.left ? "pl-10" : "pl-2"} ${
          edges.right ? "pr-10" : "pr-2"
        }`}
      >
        {items.map((item) => {
          const active = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              data-tab-key={item.key}
              onClick={() => onChange(item.key)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${
                active ? "bg-brand text-on-brand" : "text-secondary-text hover:bg-surface-hover hover:text-heading"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {edges.right && (
        <button type="button" aria-label="›" onClick={() => page(1)} className={`${arrow} right-1`}>
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}
