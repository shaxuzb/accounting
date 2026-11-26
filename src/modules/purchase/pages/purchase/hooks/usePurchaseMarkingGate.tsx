import { useCallback, useState } from "react";
import PurchaseMarkingBlockModal from "../components/PurchaseMarkingBlockModal";
import { isMarkingBlocked, type MarkingCheckResponse } from "../markingCheck";

interface Blocked {
  load: () => Promise<MarkingCheckResponse>;
  submit: (reason: string) => Promise<void>;
}

/** A posting the ASL BELGISI check stopped: shows why, and lets a permitted user go on with a reason. */
export function usePurchaseMarkingGate() {
  const [blocked, setBlocked] = useState<Blocked | null>(null);

  /** True when the error was that stop (the dialog is open then); any other error stays the caller's. */
  const handleBlocked = useCallback(
    (error: unknown, load: Blocked["load"], submit: Blocked["submit"]) => {
      if (!isMarkingBlocked(error)) return false;
      setBlocked({ load, submit });
      return true;
    },
    [],
  );

  const markingGateModal = blocked ? (
    <PurchaseMarkingBlockModal load={blocked.load} submit={blocked.submit} onClose={() => setBlocked(null)} />
  ) : null;

  return { handleBlocked, markingGateModal };
}
