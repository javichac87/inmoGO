import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import PropertyCard from "../components/PropertyCard";
import { useFavorites } from "../hooks/useFavorites";

export default function FavoritesScreen({ navigation }) {
  const { favorites, toggleFavorite } = useFavorites();

  return (
    <ScrollView style={styles.container}>
      <AppHeader navigation={navigation} />
      <Text style={styles.title}>Guardados</Text>
      <Text style={styles.subtitle}>Tus propiedades favoritas</Text>

      {favorites.length === 0 ? (
        <Text style={styles.empty}>Todavía no guardaste propiedades.</Text>
      ) : (
        favorites.map((item) => (
          <PropertyCard
            key={item.id}
            property={item}
            isFavorite
            onToggleFavorite={() => toggleFavorite(item)}
            onPress={() => navigation.getParent()?.navigate("PropertyDetail", { property: item })}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    padding: 22,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.dark,
    marginTop: 18,
  },
  subtitle: {
    color: colors.muted,
    marginBottom: 24,
    marginTop: 6,
  },
  empty: {
    color: colors.muted,
    paddingVertical: 24,
  },
});
