import { lazy } from "react";
import type { RouteObject } from "react-router";

const SubscriptionPage = lazy(() => import("./SubscriptionPage"));

/** The organization's subscription: every user may see until when it lasts. */
export const subscriptionRoutes: RouteObject = {
  path: "subscription",
  handle: { title: "subscription.title" },
  element: <SubscriptionPage />,
};
