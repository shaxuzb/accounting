import { filterByLabel } from "@/shared/utils/foldUz";
import { Alert, Button, Collapse, Empty, Popconfirm, Select, Space, Tag } from "antd";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/utils/utils";
import {
  errorText,
  useBankBranches,
  useCheckOneCPreflight,
  useOneCOurAccounts,
  useOneCPreflight,
  useReopenOneCPreflight,
  useResolveOneCPreflight,
  useTakeAllMarked,
  useUnits,
  type OneCPreflightAction,
  type OneCPreflightItem,
} from "./api";
import { EvidenceTable, verdictColor } from "./OneCComparePanel";
import { UnitlessGoods } from "./UnitlessGoods";
import { UnitSelect } from "./UnitSelect";

const T = "settings.integrations.onec";
const C = `${T}.compare`;
const F = `${T}.preflight`;

/** The dismissal grounds of the Labour Code (codes as the payroll keeps them). */
const GROUNDS = [
  "AGREEMENT",
  "CONTRACT_EXPIRY",
  "EMPLOYEE_INITIATIVE",
  "LIQUIDATION",
  "STAFF_REDUCTION",
  "INSUFFICIENT_QUALIFICATION",
  "SYSTEMATIC_BREACH",
  "GROSS_BREACH",
  "EMPLOYER_OTHER",
  "OWNER_CHANGE_REFUSAL",
  "NEW_CONDITIONS_REFUSAL",
  "RELOCATION_REFUSAL",
  "MEDICAL_TRANSFER_REFUSAL",
  "MILITARY_SERVICE",
  "PREDECESSOR_REINSTATED",
  "COURT_SENTENCE",
  "HIRING_RULES_BREACH",
  "LEGAL_IMPEDIMENT",
  "COURT_LIQUIDATION",
  "REINSTATEMENT_REVERSED",
];

const money = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : value.toLocaleString("ru-RU", { maximumFractionDigits: 2 });

/** The ways an issue may be settled, by its kind. */
const actionsOf = (category: string, subject?: string | null): OneCPreflightAction[] => {
  // a 1C sale of marked units 1C never took in: as 1C (below zero) or left out
  // (a transfer of them: as 1C's entries, moving no stock, or left out)
  if (category === "STOCK_BALANCE" && (subject?.endsWith(":MARKED") || subject?.endsWith(":MARKED_MOVE")))
    return ["TAKE_NEGATIVE", "EXCLUDE"];
  switch (category) {
    case "ANALYTICS":
      return ["MAP_ACCOUNT", "EXCLUDE"];
    case "MAPPING":
      // an opening balance on a 1C account with none here: the balances are one document, so only matched
      return subject?.startsWith("ACCOUNT:") ? ["MAP_ACCOUNT"] : ["EXCLUDE"];
    case "CLASSIFIER":
      // a bank gone from the register: a branch chosen here, or taken as 1C has it (added closed), or left out
      return ["PICK_BANK", "TAKE_AS_IS", "EXCLUDE"];
    case "ORGANIZATION":
      // the base has no organization of our STIR: confirmed to be ours, or the STIR put right
      return subject?.startsWith("ORG:") ? ["TAKE_AS_IS"] : [];
    case "SERVICE_ON_STOCK":
      return ["PICK_ACCOUNT", "EXCLUDE"];
    case "DISMISSAL_GROUND":
      return ["PICK_GROUND"];
    case "UNIT":
      return ["PICK_UNIT", "TAKE_AS_IS"];
    case "SYNC_CONFLICT":
      return ["TAKE_1C", "KEEP_OURS"];
    default:
      return ["EXCLUDE"];
  }
};

/**
 * Our account nearest to a 1C one by its number: its only subaccount here (1C 0820 — our 0820.2), or the
 * account itself where 1C has a subaccount (4520.1 — 4520). Offered in the picker, applied by the person.
 */
const nearestAccount = (subject: string | null, ours: { id: number; number: string }[]) => {
  const code = subject?.startsWith("ACCOUNT:") ? subject.split(":")[1] : undefined;
  if (!code) return undefined;
  const below = ours.filter((account) => account.number.startsWith(`${code}.`));
  const match =
    ours.find((account) => account.number === code) ??
    (below.length === 1 ? below[0] : undefined) ??
    (code.includes(".") ? ours.find((account) => account.number === code.slice(0, code.lastIndexOf("."))) : undefined);
  return match ? String(match.id) : undefined;
};

/** The marked goods 1C never took in, settled the same way one by one: the kinds a whole list is taken at once by. */
const bulkKinds = [
  { suffix: ":MARKED_MOVE", take: "marked.takeEntries", confirm: "marked.takeEntriesConfirm" },
  { suffix: ":MARKED", take: "marked.take", confirm: "marked.takeConfirm" },
] as const;

function SettleAll({ runId, items }: { runId: number; items: OneCPreflightItem[] }) {
  const { t } = useTranslation();
  const takeAll = useTakeAllMarked();

  const groups = bulkKinds
    .map((kind) => ({ ...kind, list: items.filter((item) => item.subject?.endsWith(kind.suffix)) }))
    .filter((group) => group.list.length > 1);
  if (groups.length === 0) return null;
  return (
    <Space wrap>
      {groups.map((group) => (
        <Popconfirm
          key={group.suffix}
          title={<div className="max-w-96">{t(`${F}.${group.confirm}`)}</div>}
          onConfirm={() =>
            takeAll.mutate(
              { runId, moves: group.suffix === ":MARKED_MOVE" },
              {
                onSuccess: () => toast.success(t(`${F}.settled`)),
                onError: (error) => toast.error(errorText(error, t(`${T}.error`))),
              },
            )
          }
        >
          <Button loading={takeAll.isPending}>{t(`${F}.takeAll`, { what: t(`${F}.${group.take}`), count: group.list.length })}</Button>
        </Popconfirm>
      ))}
    </Space>
  );
}

function Settle({ runId, item, onDone }: { runId: number; item: OneCPreflightItem; onDone?: () => void }) {
  const { t } = useTranslation();
  const actions = actionsOf(item.category, item.subject);
  const needsAccount = actions.includes("MAP_ACCOUNT") || actions.includes("PICK_ACCOUNT");
  const ourAccounts = useOneCOurAccounts(needsAccount);
  const branches = useBankBranches(actions.includes("PICK_BANK"));
  const units = useUnits(actions.includes("PICK_UNIT"));
  const resolve = useResolveOneCPreflight();
  const [chosenValue, setValue] = useState<string | undefined>();
  const value = chosenValue ?? (actions.includes("MAP_ACCOUNT") ? nearestAccount(item.subject, ourAccounts.data ?? []) : undefined);

  const send = (action: OneCPreflightAction, chosen?: string) =>
    resolve.mutate(
      { runId, findingId: item.id, action, value: chosen },
      {
        onSuccess: () => {
          toast.success(t(`${F}.settled`));
          onDone?.();
        },
        onError: (error) => toast.error(errorText(error, t(`${T}.error`))),
      },
    );

  const picker = actions.find((action) => action !== "EXCLUDE" && action !== "TAKE_AS_IS");
  // what «as it is» takes: the base as this organization's, a unit or a bank under its 1C name
  const asIs = item.category === "ORGANIZATION" ? "orgAsIs" : item.category === "UNIT" ? "unitAsIs" : "bankAsIs";
  if (actions.includes("TAKE_1C"))
    return (
      <Space wrap>
        <Popconfirm title={t(`${F}.sync.takeConfirm`)} onConfirm={() => send("TAKE_1C")}>
          <Button type="primary" loading={resolve.isPending}>
            {t(`${F}.sync.take`)}
          </Button>
        </Popconfirm>
        <Button loading={resolve.isPending} onClick={() => send("KEEP_OURS")}>
          {t(`${F}.sync.keep`)}
        </Button>
      </Space>
    );
  const move = item.subject?.endsWith(":MARKED_MOVE") ?? false;
  if (actions.includes("TAKE_NEGATIVE"))
    return (
      <Space wrap>
        <Popconfirm title={t(move ? `${F}.marked.takeEntriesConfirm` : `${F}.marked.takeConfirm`)} onConfirm={() => send("TAKE_NEGATIVE")}>
          <Button type="primary" loading={resolve.isPending}>
            {t(move ? `${F}.marked.takeEntries` : `${F}.marked.take`)}
          </Button>
        </Popconfirm>
        <Popconfirm title={t(`${F}.excludeConfirm`, { count: item.related.length })} onConfirm={() => send("EXCLUDE")}>
          <Button danger loading={resolve.isPending}>
            {t(`${F}.exclude`, { count: item.related.length })}
          </Button>
        </Popconfirm>
      </Space>
    );
  return (
    <Space wrap>
      {picker === "MAP_ACCOUNT" || picker === "PICK_ACCOUNT" ? (
        <Select
          showSearch
          className="w-80"
          placeholder={t(`${F}.chooseAccount`)}
          loading={ourAccounts.isLoading}
          value={value}
          onChange={setValue}
          filterOption={filterByLabel}
          options={(ourAccounts.data ?? [])
            // a service never goes on a stock account: the import would refuse it
            .filter((account) => item.category !== "SERVICE_ON_STOCK" || !/^(10|28|29)/.test(account.number))
            .map((account) => ({ value: String(account.id), label: `${account.number} ${account.name}` }))}
        />
      ) : picker === "PICK_BANK" ? (
        <Select
          showSearch
          className="w-96"
          placeholder={t(`${F}.chooseBank`)}
          loading={branches.isLoading}
          value={value}
          onChange={setValue}
          filterOption={filterByLabel}
          options={(branches.data ?? []).map((branch) => ({ value: String(branch.id), label: `${branch.mfo} — ${branch.name}` }))}
        />
      ) : picker === "PICK_UNIT" ? (
        <UnitSelect
          className="w-80"
          placeholder={t(`${F}.chooseUnit`)}
          loading={units.isLoading}
          value={value}
          onChange={setValue}
          options={(units.data ?? []).map((unit) => ({ value: String(unit.id), label: unit.name }))}
        />
      ) : picker === "PICK_GROUND" ? (
        <Select
          showSearch
          className="w-96"
          placeholder={t(`${F}.chooseGround`)}
          value={value}
          onChange={setValue}
          filterOption={filterByLabel}
          options={GROUNDS.map((code) => ({ value: code, label: t(`${F}.grounds.${code}`) }))}
        />
      ) : null}
      {picker && (
        <Button type="primary" disabled={!value} loading={resolve.isPending} onClick={() => picker && send(picker, value)}>
          {t(`${F}.apply`)}
        </Button>
      )}
      {actions.includes("TAKE_AS_IS") && (
        <Popconfirm title={t(`${F}.${asIs}.takeConfirm`)} onConfirm={() => send("TAKE_AS_IS")}>
          <Button loading={resolve.isPending}>{t(`${F}.${asIs}.take`)}</Button>
        </Popconfirm>
      )}
      {actions.includes("EXCLUDE") && (
        <Popconfirm
          title={t(item.category === "BANK_BALANCE" ? `${F}.excludePaymentConfirm` : `${F}.excludeConfirm`, { count: item.related.length })}
          onConfirm={() => send("EXCLUDE")}
        >
          <Button danger loading={resolve.isPending}>
            {t(item.category === "BANK_BALANCE" ? `${F}.excludePayment` : `${F}.exclude`, { count: item.related.length })}
          </Button>
        </Popconfirm>
      )}
    </Space>
  );
}

/** The decision as it was stored ({ action, value, by }). */
const decisionOf = (item: OneCPreflightItem): { action?: OneCPreflightAction; value?: string | null } => {
  if (!item.resolution) return {};
  try {
    return JSON.parse(item.resolution) as { action?: OneCPreflightAction; value?: string | null };
  } catch {
    return {};
  }
};

/** A settled issue: what was decided, in words, and — before the import — the way to change or take it back. */
function Decision({ runId, item, editable }: { runId: number; item: OneCPreflightItem; editable: boolean }) {
  const { t } = useTranslation();
  const { action, value } = decisionOf(item);
  const needsAccount = action === "MAP_ACCOUNT" || action === "PICK_ACCOUNT";
  const ourAccounts = useOneCOurAccounts(needsAccount);
  const branches = useBankBranches(action === "PICK_BANK");
  const units = useUnits(action === "PICK_UNIT");
  const reopen = useReopenOneCPreflight();
  const [changing, setChanging] = useState(false);

  const excluded = item.evidence.filter((row) => row.objectId !== null && item.related.includes(row.objectId));
  const account = needsAccount ? ourAccounts.data?.find((row) => String(row.id) === value) : undefined;
  const branch = action === "PICK_BANK" ? branches.data?.find((row) => String(row.id) === value) : undefined;

  const what = (() => {
    switch (action) {
      case "EXCLUDE":
        return (
          <div>
            <div>{t(`${F}.decision.excluded`, { count: item.related.length })}</div>
            {excluded.length > 0 && (
              <ul className="m-0 mt-1 pl-5">
                {excluded.map((row, index) => (
                  <li key={`${row.objectId}-${index}`}>
                    {row.document}
                    {row.date ? ` — ${formatDate(row.date, "DD.MM.YYYY")}` : ""}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-1 text-secondary-text">{t(`${F}.decision.excludedHint`)}</div>
          </div>
        );
      case "MAP_ACCOUNT":
        return t(`${F}.decision.mapAccount`, { account: account ? `${account.number} ${account.name}` : `#${value}` });
      case "PICK_ACCOUNT":
        return t(`${F}.decision.pickAccount`, { account: account ? `${account.number} ${account.name}` : `#${value}` });
      case "PICK_BANK":
        return t(`${F}.decision.pickBank`, { bank: branch ? `${branch.mfo} — ${branch.name}` : `#${value}` });
      case "PICK_UNIT":
        return t(`${F}.decision.pickUnit`, { unit: units.data?.find((row) => String(row.id) === value)?.name ?? `#${value}` });
      case "PICK_GROUND":
        return t(`${F}.decision.pickGround`, { ground: value ? t(`${F}.grounds.${value}`) : "" });
      case "TAKE_1C":
        return t(`${F}.decision.take1c`);
      case "KEEP_OURS":
        return t(`${F}.decision.keepOurs`);
      case "TAKE_NEGATIVE":
        return t(`${F}.decision.takeNegative`);
      case "TAKE_AS_IS":
        return t(`${F}.decision.${item.category === "ORGANIZATION" ? "takeOrganization" : item.category === "UNIT" ? "takeUnit" : "takeAsIs"}`);
      default:
        return null;
    }
  })();

  // an account or a bank chosen is changed by choosing another; the rest may also be taken back
  const canUndo = action === "EXCLUDE" || action === "PICK_ACCOUNT" || action === "PICK_GROUND" || action === "PICK_UNIT" || action === "TAKE_1C" || action === "KEEP_OURS" || action === "TAKE_NEGATIVE" || action === "TAKE_AS_IS";
  return (
    <div className="space-y-2">
      <Alert
        type="success"
        showIcon
        message={t(`${F}.settledAt`, { date: formatDate(item.resolvedAt, "DD.MM.YYYY HH:mm") })}
        description={what}
      />
      {editable && (
        <Space wrap>
          <Button onClick={() => setChanging((open) => !open)}>{t(changing ? `${F}.decision.keep` : `${F}.decision.change`)}</Button>
          {canUndo && (
            <Popconfirm
              title={t(`${F}.decision.undoConfirm`)}
              onConfirm={() =>
                reopen.mutate(
                  { runId, findingId: item.id },
                  {
                    onSuccess: () => toast.success(t(`${F}.decision.undone`)),
                    onError: (error) => toast.error(errorText(error, t(`${T}.error`))),
                  },
                )
              }
            >
              <Button danger loading={reopen.isPending}>
                {t(`${F}.decision.undo`)}
              </Button>
            </Popconfirm>
          )}
        </Space>
      )}
      {editable && changing && <Settle runId={runId} item={item} onDone={() => setChanging(false)} />}
    </div>
  );
}

/** «Hal qilish kerak»: what the import waits for, each with its proof and the way to settle it. */
export function PreflightTab({ runId, version, editable, onOpen }: { runId: number; version: string; editable: boolean; onOpen: (id: number) => void }) {
  const { t } = useTranslation();
  const preflight = useOneCPreflight(runId, version, true);
  const check = useCheckOneCPreflight();
  const items = preflight.data?.items ?? [];
  const open = items.filter((item) => !item.resolvedAt && item.blocking);
  // what 1C itself did and comes over as it is: told, nothing to decide
  const notes = items.filter((item) => !item.resolvedAt && !item.blocking);
  const settled = items.filter((item) => item.resolvedAt);

  const card = (item: OneCPreflightItem) => {
    // the document's own row among the proof (the rows before it are what led to it)
    const own = item.evidence.find((row) => row.objectId !== null && row.objectId === item.objectId);
    return {
    key: String(item.id),
    label: (
      <div className="flex flex-wrap items-center gap-2">
        {item.resolvedAt ? (
          <CheckCircle2 className="size-4 text-green-600" />
        ) : (
          <Tag color={verdictColor[item.verdict]}>{t(`${C}.verdicts.${item.verdict}`)}</Tag>
        )}
        <Tag>{t(`${C}.categories.${item.category}`)}</Tag>
        <span className={item.resolvedAt ? "text-secondary-text line-through" : "font-medium"}>{item.title}</span>
        {/* a list of one and the same title: which document each is about */}
        {bulkKinds.some((kind) => item.subject?.endsWith(kind.suffix)) && own?.document ? (
          <span className="text-secondary-text">
            {own.document}
            {own.item ? ` — ${own.item}` : ""}
          </span>
        ) : null}
        {item.amount ? <span className="text-secondary-text">{money(item.amount)}</span> : null}
      </div>
    ),
    children: (
      <div className="space-y-3">
        {item.explanation && <p className="m-0 whitespace-pre-line text-sm">{item.explanation}</p>}
        {item.subject === "UNIT:NONE" ? (
          <UnitlessGoods runId={runId} version={version} editable={editable} />
        ) : (
          <>
            {item.resolvedAt ? (
              <Decision runId={runId} item={item} editable={editable} />
            ) : (
              editable && item.blocking && <Settle runId={runId} item={item} />
            )}
            <EvidenceTable rows={item.evidence} onOpen={onOpen} excluded={item.related} />
          </>
        )}
      </div>
    ),
  };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {open.length > 0 ? (
          <Alert showIcon type="warning" className="flex-1" message={t(`${F}.blocking`, { count: preflight.data?.unresolved ?? open.length })} />
        ) : (
          <Alert showIcon type="success" className="flex-1" message={t(`${F}.allSettled`)} />
        )}
        <Button
          icon={<RefreshCw className="size-4" />}
          loading={check.isPending}
          disabled={!editable}
          onClick={() =>
            check.mutate(runId, { onError: (error) => toast.error(errorText(error, t(`${T}.error`))) })
          }
        >
          {t(`${F}.recheck`)}
        </Button>
      </div>
      {items.length === 0 ? (
        <Empty description={t(`${F}.empty`)} />
      ) : (
        <>
          {editable && <SettleAll runId={runId} items={open} />}
          {open.length > 0 && <Collapse items={open.map(card)} />}
          {notes.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm text-secondary-text">{t(`${F}.notesList`, { count: notes.length })}</div>
              <Collapse items={notes.map(card)} />
            </div>
          )}
          {settled.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm text-secondary-text">{t(`${F}.settledList`, { count: settled.length })}</div>
              <Collapse items={settled.map(card)} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
