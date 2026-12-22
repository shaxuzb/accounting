import { Suspense, useCallback, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { AnimatePresence, motion } from "motion/react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import LoadingScreen from "@/components/LoadingScreen";
import RouteFallback from "@/app/router/RouteFallback";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import {
  isLoading,
  logout,
  setPermissions,
  setSessionChecked,
} from "@/store/features/authSlice";
import { authService } from "@/services/authService";
import { startPresence } from "@/services/presence";
import {
  canSeeMenuItem, menuPermissions,
  settingsViewPermissions,
} from "../config/menuPermissions";

const ProtectAuthLayout = () => {
  const user = useAppSelector((state) => state.auth.user);
  const sessionChecked = useAppSelector((state) => state.auth.sessionChecked);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();

  const pathname = location.pathname;
  const isLoginPage = pathname === "/login";
  const isRootPage = pathname === "/";
  const isMainPage = pathname === "/main" || pathname.startsWith("/main/");
  const token = user?.token;
  const isCheckingSession = Boolean(token && !sessionChecked);

  const redirectToLogin = useCallback(() => {
    dispatch(logout());
    navigate("/login", { replace: true });
  }, [dispatch, navigate]);

  const getFirstAllowedPath = useCallback(() => {
    if (!user?.user?.permissions?.length) return null;

    const permissions = user.user.permissions;
    const hasAnySettingPermission = settingsViewPermissions.some((permission) =>
      permissions.includes(permission),
    );

    const allowedMenu = menuPermissions.TOP.find((item) => {
      if (item.linkData.path === "settings") {
        return hasAnySettingPermission;
      }

      if (item.dropdown && item.items?.length) {
        return item.items.some(
          (subItem) => canSeeMenuItem(subItem, permissions),
        );
      }

      return item.code && permissions.includes(item.code);
    });

    if (!allowedMenu?.linkData?.path) return null;

    if (allowedMenu.items?.length) {
      const allowedSubItem = allowedMenu.items.find(
        (subItem) => canSeeMenuItem(subItem, permissions),
      );

      if (!allowedSubItem?.linkData?.path) return null;

      return `/main/${allowedMenu.linkData.path}/${allowedSubItem.linkData.path}`;
    }

    return `/main/${allowedMenu.linkData.path}`;
  }, [user]);

  useEffect(() => {
    if (!token || sessionChecked) return;

    let active = true;

    const validateSession = async () => {
      try {
        dispatch(isLoading(true));
        const response = await authService.authCheck();

        if (active) {
          const permissions = response?.data?.permissions;
          if (Array.isArray(permissions)) dispatch(setPermissions(permissions));
          dispatch(setSessionChecked(true));
        }
      } catch (err: unknown) {
        if (!active) return;

        // Only the server saying the session is over ends it. A check that failed for
        // any other reason — the API restarting, the database unreachable (500), the
        // network dropping — says nothing about the token, and treating it as a
        // rejection threw the user out of a session that was still valid.
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403) {
          errorHandlers(err);
          redirectToLogin();
          return;
        }

        dispatch(setSessionChecked(true));
      } finally {
        if (active) {
          dispatch(isLoading(false));
        }
      }
    };

    validateSession();

    return () => {
      active = false;
    };
  }, [dispatch, redirectToLogin, sessionChecked, token]);

  // the presence socket: while a page of the signed-in app is open, the user is online
  useEffect(() => {
    if (!token || !sessionChecked) return;
    // the server asks to leave: the check answers 401 with the reason, and the 401 signs out
    startPresence(token, () => void authService.authCheck().catch(() => undefined));
  }, [sessionChecked, token]);

  useEffect(() => {
    if (isCheckingSession) return;

    if (!user) {
      if (!isLoginPage) {
        navigate("/login", { replace: true });
      }
      return;
    }

    if (isLoginPage || isRootPage || pathname === "/main") {
      const firstAllowedPath = getFirstAllowedPath();

      if (firstAllowedPath) {
        navigate(firstAllowedPath, { replace: true });
      } else {
        redirectToLogin();
      }
      return;
    }

    // a section of the menu opened by its own address (a back link, a typed URL) has no page
    // of its own: its first page the user may see opens
    const section = menuPermissions.TOP.find(
      (item) =>
        item.dropdown &&
        item.items?.length &&
        !item.items.some((subItem) => !subItem.linkData?.path) &&
        pathname.replace(/\/+$/, "") === `/main/${item.linkData.path}`,
    );
    if (section) {
      const permissions = user.user?.permissions ?? [];
      const first = section.items?.find((subItem) => canSeeMenuItem(subItem, permissions));
      if (first) {
        navigate(`/main/${section.linkData.path}/${first.linkData?.path}`, { replace: true });
        return;
      }
    }

    if (isMainPage) return;

    const firstAllowedPath = getFirstAllowedPath();

    if (firstAllowedPath) {
      navigate(firstAllowedPath, { replace: true });
    } else {
      redirectToLogin();
    }
  }, [
    getFirstAllowedPath,
    isCheckingSession,
    isLoginPage,
    isMainPage,
    isRootPage,
    navigate,
    pathname,
    redirectToLogin,
    user,
  ]);

  return (
    // Not mode="wait": that held the page back until the splash's exit animation ended,
    // and animations do not run in a background tab — a page opened there stayed on the
    // splash. The splash is an overlay instead, so the page mounts at once beneath it.
    <AnimatePresence>
      {isCheckingSession ? (
        <motion.div
          key="loading"
          className="fixed inset-0 z-[1000]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          // the splash lets clicks through as soon as it starts leaving: in a window the
          // browser does not paint the fade never ends, and it stayed over the page
          exit={{ opacity: 0, pointerEvents: "none", transition: { duration: 0.3 } }}
        >
          <LoadingScreen />
        </motion.div>
      ) : (
        <motion.div
          key="content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ProtectAuthLayout;
