import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

/**
 * A link that points at something on the page (a dashboard finding → «?highlight=5710,5010»): once
 * the page has its data, the element marked `data-flash="<key>"` is brought into view and flashed a
 * few times — as Telegram shows the message a link leads to — and the parameter is dropped, so a
 * reload does not flash again.
 *
 * `onFound` runs once, while rendering, with the keys: the page opens what hides them (a collapsed
 * group, another year) before they are looked for.
 */
export function useLinkHighlight(ready: boolean, onFound?: (keys: string[]) => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get("highlight");
  const [keys, setKeys] = useState<string[]>([]);
  const [handled, setHandled] = useState<string | null>(null);

  // state adjusted while rendering (not in an effect), once per link
  if (raw && ready && handled !== raw) {
    const found = raw.split(",").map((value) => value.trim()).filter(Boolean);
    setHandled(raw);
    setKeys(found);
    onFound?.(found);
  }

  useEffect(() => {
    if (!raw || handled !== raw) return;
    const next = new URLSearchParams(searchParams);
    next.delete("highlight");
    setSearchParams(next, { replace: true });
  }, [raw, handled, searchParams, setSearchParams]);

  useEffect(() => {
    if (keys.length === 0) return;
    // the element may come a moment later (another year loading, a group opening): looked for a while
    let tries = 0;
    const scroll = window.setInterval(() => {
      const target = keys
        .map((key) => document.querySelector(`[data-flash~="${CSS.escape(key)}"]`))
        .find((element) => element !== null);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
      if (target || ++tries > 20) window.clearInterval(scroll);
    }, 150);
    const clear = window.setTimeout(() => setKeys([]), 4000);
    return () => {
      window.clearInterval(scroll);
      window.clearTimeout(clear);
    };
  }, [keys]);

  /** Whether an element with one of these keys flashes now. */
  const flashing = (...candidates: (string | number | null | undefined)[]) =>
    candidates.some((key) => key !== null && key !== undefined && keys.includes(String(key)));

  return { flashing, keys };
}
