import { lazy } from "react";
import { Navigate, type RouteObject } from "react-router";
import PermissionCard from "@/components/ui/card/PermissionCard";
const ProductListPage = lazy(() => import("./screens/ProductListPage"));
import { productPermissions } from "./constants/permissions";


const withPermission = (element: React.ReactElement, permission: string) => (
  <PermissionCard permission={permission} mode="redirect">
    {element}
  </PermissionCard>
);

export const productsRoutes: RouteObject = {
  path: "warehouses/products",
  handle: { title: "products.title" },
  children: [
    {
      index: true,
      element: withPermission(<ProductListPage />, productPermissions.view),
    },
    // the group's own page is gone (groups are kept in the settings): a remembered tab lands on the list
    { path: "add", element: <Navigate to="/main/warehouses/products" replace /> },
    { path: "edit/:id", element: <Navigate to="/main/warehouses/products" replace /> },
  ],
};
