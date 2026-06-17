import React from "react";
import { useAuth } from "../hooks/useAuth";
import AuthNavigator from "./AuthNavigator";
import AppNavigator from "./AppNavigator";

export default function RootNavigator() {
  const auth = useAuth();

  return auth?.isAuthenticated ? (
    <AppNavigator role={auth.user?.role || "tenant"} />
  ) : (
    <AuthNavigator />
  );
}
