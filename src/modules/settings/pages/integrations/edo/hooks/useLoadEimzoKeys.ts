import { useEffect } from "react";
import { useEimzo } from "@/features/eimzo";
import { errorHandlers } from "@/utils/helpers/errorHandlers";

/** The key list is not read by itself: a window that asks for a key has to load it. */
export const useLoadEimzoKeys = () => {
  const { isInstalled, reloadKeys } = useEimzo();
  useEffect(() => {
    if (isInstalled) void reloadKeys({ force: true }).catch(errorHandlers);
  }, [isInstalled, reloadKeys]);
};
