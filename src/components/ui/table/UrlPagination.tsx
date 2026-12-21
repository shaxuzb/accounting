import { useSearchParams } from "react-router";
import type { Paginated } from "@/shared/types";
import ListPagination from "./ListPagination";

const PAGE_SIZES = [20, 50, 100, 200];

/**
 * The pages of a list whose request is made of the address parameters: the page and its size are kept in the
 * address too. Shown only when there is more than one page, so that a short directory stays without a footer.
 */
export default function UrlPagination<T>({ data }: { data?: Partial<Paginated<T>> }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const total = data?.total ?? data?.totalCount ?? 0;
  const shown = data?.items?.length ?? 0;
  const current = data?.page || Number(searchParams.get("page")) || 1;
  if (!data || (current === 1 && total <= shown)) return null;
  const pageSize = data.pageSize || Number(searchParams.get("pageSize")) || shown;

  return (
    <ListPagination
      current={current}
      pageSize={pageSize}
      total={total}
      pageSizeOptions={PAGE_SIZES}
      onChange={(page, size) => {
        const next = new URLSearchParams(searchParams);
        next.set("page", String(size === pageSize ? page : 1));
        next.set("pageSize", String(size));
        setSearchParams(next, { replace: true });
      }}
    />
  );
}
