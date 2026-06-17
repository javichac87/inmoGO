import React, { createContext, useMemo, useState } from "react";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login: async (nextUser) => setUser(nextUser),
      register: async (nextUser) => setUser(nextUser),
      updateUser: async (nextUser) => setUser((current) => ({ ...current, ...nextUser })),
      logout: async () => setUser(null)
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
