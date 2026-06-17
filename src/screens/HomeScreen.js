import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from "react-native";
import {
  SlidersHorizontal,
  Building2,
  House,
  Briefcase,
  Store,
  Search,
} from "lucide-react-native";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import PropertyCard from "../components/PropertyCard";
import { useProperties } from "../hooks/useProperties";
import { useFavorites } from "../hooks/useFavorites";

export default function HomeScreen({ navigation }) {
  const { properties } = useProperties();
  const { favorites, toggleFavorite } = useFavorites();
  const featuredProperties = useMemo(() => properties.slice(0, 3), [properties]);
  const categoryFilters = [
    { label: "Deptos", type: "Departamento", icon: <Building2 /> },
    { label: "Casas", type: "Casa", icon: <House /> },
    { label: "Oficinas", type: "Oficina", icon: <Briefcase /> },
    { label: "Locales", type: "Local", icon: <Store /> },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <AppHeader navigation={navigation} />

      <Text style={styles.title}>
        Encontrá{"\n"}
        <Text style={styles.blue}>tu próximo</Text>{"\n"}
        lugar.
      </Text>

      <Text style={styles.subtitle}>Alquilá fácil, rápido y seguro.</Text>

      <View style={styles.searchRow}>
        <TouchableOpacity
          style={styles.searchBox}
          activeOpacity={0.9}
          onPress={() => navigation.navigate("Buscar", { selectedType: "Todos" })}
        >
          <Search color={colors.dark} size={22} />
          <Text style={styles.searchInput}>¿Dónde querés vivir?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => navigation.getParent()?.navigate("NearbyProperties")}
        >
          <SlidersHorizontal color={colors.white} size={22} />
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Explorá por categoría</Text>

      <View style={styles.categories}>
        {categoryFilters.map((item) => (
          <Category
            key={item.label}
            icon={item.icon}
            label={item.label}
            onPress={() => navigation.navigate("Buscar", { selectedType: item.type })}
          />
        ))}
      </View>

      <Text style={styles.sectionTitle}>Destacados</Text>

      <FlatList
        data={featuredProperties}
        scrollEnabled={false}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            onPress={() => navigation.getParent()?.navigate("PropertyDetail", { property: item })}
            onToggleFavorite={() => toggleFavorite(item)}
            isFavorite={favorites.some((favorite) => favorite.id === item.id)}
          />
        )}
      />
    </ScrollView>
  );
}

function Category({ icon, label, onPress }) {
  return (
    <TouchableOpacity style={styles.category} onPress={onPress} activeOpacity={0.85}>
      {React.cloneElement(icon, { color: colors.primary, size: 26 })}
      <Text style={styles.categoryText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    paddingHorizontal: 18,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.dark,
    marginTop: 18,
  },
  blue: {
    color: colors.primary,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 8,
    marginBottom: 26,
    fontSize: 15,
  },
  searchRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 28,
    alignItems: "center",
  },
  searchBox: {
    flex: 1,
    minHeight: 62,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    paddingVertical: 0,
  },
  filterButton: {
    backgroundColor: colors.primary,
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 14,
    marginTop: 4,
  },
  categories: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 28,
  },
  category: {
    width: "23%",
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryText: {
    fontSize: 11,
    marginTop: 8,
    color: colors.text,
    fontWeight: "600",
  },
});
