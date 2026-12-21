import { useState } from "react";
import { Button, Tag } from "antd";
import { AlertTriangle, ArrowRight, CheckCircle2, CircleAlert, Copy, Info, MessageCircleQuestion, MessagesSquare } from "lucide-react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import type { Briefing, BriefingTone, BriefingVerdict } from "./briefing";

const B = "dashboard.ceo.briefing";

/** The sentences shown at once; the rest open on demand. */
const SHOWN = 9;

const verdictStyle: Record<BriefingVerdict, { box: string; tag: string }> = {
  good: { box: "border-emerald-200 dark:border-emerald-900", tag: "green" },
  attention: { box: "border-amber-200 dark:border-amber-900", tag: "orange" },
  serious: { box: "border-rose-200 dark:border-rose-900", tag: "red" },
};

const toneIcon: Record<BriefingTone, { icon: typeof Info; tone: string }> = {
  bad: { icon: CircleAlert, tone: "text-rose-600" },
  warn: { icon: AlertTriangle, tone: "text-amber-500" },
  good: { icon: CheckCircle2, tone: "text-emerald-600" },
  info: { icon: Info, tone: "text-blue-500" },
};

/** The dashboard in words: how the organization is, what each figure means, and what to ask the accountant. */
export default function BriefingCard({ briefing }: { briefing: Briefing }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [all, setAll] = useState(false);
  const points = all ? briefing.points : briefing.points.slice(0, SHOWN);
  const style = verdictStyle[briefing.verdict];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(briefing.questions.map((x, i) => `${i + 1}. ${x}`).join("\n"));
      toast.success(t(`${B}.copied`));
    } catch {
      toast.error(t(`${B}.copyFailed`));
    }
  };

  return (
    <section className={`rounded-2xl border-2 bg-(--theme-bg-card) p-4 shadow-(--theme-shadow) ${style.box}`}>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--theme-bg-secondary) text-(--theme-brand)">
          <MessagesSquare className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold text-heading">{t(`${B}.verdict.${briefing.verdict}`)}</h3>
          <p className="text-xs text-(--theme-text-secondary)">{t(`${B}.hint`)}</p>
        </div>
        <Tag color={style.tag} className="m-0 px-2 py-0.5">{t(`${B}.tag.${briefing.verdict}`)}</Tag>
      </div>

      <div className={`grid grid-cols-1 gap-4 ${briefing.questions.length > 0 ? "xl:grid-cols-[3fr_2fr]" : ""}`}>
        <ul className="space-y-0.5">
          {points.map((point) => {
            const { icon: Icon, tone } = toneIcon[point.tone];
            const body = (
              <>
                <Icon className={`mt-0.5 size-4 shrink-0 ${tone}`} />
                <span className="flex-1 text-sm text-heading">{point.text}</span>
                {point.link && <ArrowRight className="mt-0.5 size-4 shrink-0 text-(--theme-text-secondary)" />}
              </>
            );
            return (
              <li key={point.key}>
                {point.link ? (
                  <button type="button" onClick={() => navigate(point.link!)}
                    className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-(--theme-bg-secondary)">
                    {body}
                  </button>
                ) : (
                  <div className="flex items-start gap-2.5 px-2 py-1.5">{body}</div>
                )}
              </li>
            );
          })}
          {briefing.points.length > SHOWN && (
            <li>
              <Button type="link" size="small" onClick={() => setAll((value) => !value)}>
                {all ? t(`${B}.less`) : t(`${B}.more`, { count: briefing.points.length - SHOWN })}
              </Button>
            </li>
          )}
        </ul>

        {briefing.questions.length > 0 && (
          <div className="h-fit rounded-xl bg-(--theme-bg-secondary) p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-heading">
                <MessageCircleQuestion className="size-4 text-(--theme-brand)" />
                {t(`${B}.questions`)}
              </span>
              <Button size="small" icon={<Copy className="size-3.5" />} onClick={() => void copy()}>{t(`${B}.copy`)}</Button>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm">
              {briefing.questions.map((question) => <li key={question}>{question}</li>)}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
