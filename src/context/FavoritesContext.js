import React, { createContext, useMemo, useState } from "react";

export const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState([]);

  const value = useMemo(
    () => ({
      favorites,
      toggleFavorite: (property) => {
        setFavorites((current) => {
          const exists = current.some((item) => item.id === property.id);
          return exists
            ? current.filter((item) => item.id !== property.id)
            : [...current, property];
        });
      }
    }),
    [favorites]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
