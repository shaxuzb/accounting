import { ChevronRight, Compass, ExternalLink, Lock } from "lucide-react";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { PageEntry } from "@/app/navigation/pageMap";

/** The ways to the pages an answer names: the menu's icons and today's names, a click opens the page. */
export default function PageLinks({ pages, onOpen }: { pages: PageEntry[]; onOpen: () => void }) {
  const { t } = useTranslation();
  if (pages.length === 0) return null;
  return (
    <div className="my-2 overflow-hidden rounded-xl border border-border bg-primary-bg">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm font-semibold">
        <Compass className="size-4 text-primary" />
        {t("aiChat.pagesTitle")}
      </div>
      {pages.map((page) => {
        const way = (
          <>
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
              {page.trail.map((step, index) => (
                <Fragment key={index}>
                  {index > 0 && <ChevronRight className="size-3.5 shrink-0 text-secondary-text" />}
                  <span className={`flex items-center gap-1.5 ${index === page.trail.length - 1 ? "font-semibold" : "text-secondary-text"}`}>
                    {step.icon && <span className="flex shrink-0 [&_svg]:size-4">{step.icon}</span>}
                    {t(step.titleKey)}
                  </span>
                </Fragment>
              ))}
            </span>
            {page.allowed ? (
              <ExternalLink className="size-4 shrink-0 text-blue-600" />
            ) : (
              <span className="flex shrink-0 items-center gap-1 text-xs text-secondary-text">
                <Lock className="size-3.5" /> {t("aiChat.pageLocked")}
              </span>
            )}
          </>
        );
        const className = "flex items-center gap-3 border-b border-border px-3 py-2 text-sm last:border-0";
        return page.allowed ? (
          <Link key={page.href} to={page.href} onClick={(event) => !event.ctrlKey && !event.metaKey && onOpen()} className={`${className} text-primary-text! hover:bg-surface-hover`}>
            {way}
          </Link>
        ) : (
          <div key={page.href} className={className}>{way}</div>
        );
      })}
    </div>
  );
}
