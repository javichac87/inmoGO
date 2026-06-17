import React from "react";
import { AuthProvider } from "./AuthContext";
import { FavoritesProvider } from "./FavoritesContext";
import { PropertiesProvider } from "./PropertiesContext";

export function AppProvider({ children }) {
  return (
    <AuthProvider>
      <PropertiesProvider>
        <FavoritesProvider>{children}</FavoritesProvider>
      </PropertiesProvider>
    </AuthProvider>
  );
}
