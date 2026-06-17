import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import PropertyCard from "../components/PropertyCard";
import { useProperties } from "../hooks/useProperties";
import { useFavorites } from "../hooks/useFavorites";
import { matchesPropertyType, normalizePropertyType } from "../utils/propertyLocation";

const propertyTypes = ["Todos", "Departamento", "Casa", "Oficina", "Local"];

export default function SearchScreen({ navigation, route }) {
  const { properties } = useProperties();
  const { favorites, toggleFavorite } = useFavorites();
  const [query, setQuery] = useState("");
  const [zone, setZone] = useState("");
  const [selectedType, setSelectedType] = useState("Todos");
  const [minRooms, setMinRooms] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  useEffect(() => {
    const typeFromParams = route?.params?.selectedType;
    if (typeFromParams) {
      setSelectedType(normalizePropertyType(typeFromParams));
    } else if (typeFromParams === "Todos") {
      setSelectedType("Todos");
    }
  }, [route?.params?.selectedType]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const z = zone.trim().toLowerCase();
    const roomsValue = Number(minRooms);
    const minValue = Number(minPrice);
    const maxValue = Number(maxPrice);

    return properties.filter((item) => {
      const haystack = [item.title, item.location, item.type, item.description]
        .join(" ")
        .toLowerCase();

      if (q && !haystack.includes(q)) return false;
      if (z && !item.location.toLowerCase().includes(z)) return false;
      if (!matchesPropertyType(item.type, selectedType)) return false;
      if (minRooms && Number.isFinite(roomsValue) && item.rooms < roomsValue) return false;
      if (minPrice && Number.isFinite(minValue) && item.price < minValue) return false;
      if (maxPrice && Number.isFinite(maxValue) && item.price > maxValue) return false;

      return true;
    });
  }, [properties, query, zone, selectedType, minRooms, minPrice, maxPrice]);

  const clearFilters = () => {
    setQuery("");
    setZone("");
    setSelectedType("Todos");
    setMinRooms("");
    setMinPrice("");
    setMaxPrice("");
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <AppHeader navigation={navigation} />
      <Text style={styles.title}>Buscar</Text>
      <Text style={styles.subtitle}>Filtrá por zona, tipo, ambientes y precio</Text>

      <TextInput
        style={styles.input}
        placeholder="Buscar por título, zona o descripción"
        value={query}
        onChangeText={setQuery}
      />

      <TextInput
        style={styles.input}
        placeholder="Zona, barrio o ciudad"
        value={zone}
        onChangeText={setZone}
      />

      <Text style={styles.sectionTitle}>Tipo de inmueble</Text>
      <View style={styles.chipsRow}>
        {propertyTypes.map((type) => (
          <TouchableOpacity
            key={type}
            onPress={() => setSelectedType(type)}
            style={[styles.chip, selectedType === type && styles.chipActive]}
          >
            <Text
              style={[
                styles.chipText,
                normalizePropertyType(selectedType) === normalizePropertyType(type) && styles.chipTextActive,
              ]}
            >
              {type}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.fieldLabel}>Ambientes mínimos</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 2"
            value={minRooms}
            onChangeText={setMinRooms}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.half}>
          <Text style={styles.fieldLabel}>Precio desde</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 300000"
            value={minPrice}
            onChangeText={setMinPrice}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.fieldLabel}>Precio hasta</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 800000"
            value={maxPrice}
            onChangeText={setMaxPrice}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.half}>
          <Text style={styles.fieldLabel}>Resultados</Text>
          <View style={styles.resultBox}>
            <Text style={styles.resultCount}>{filtered.length}</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
        <Text style={styles.clearButtonText}>Limpiar filtros</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Coincidencias</Text>

      {filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No encontramos propiedades</Text>
          <Text style={styles.emptyText}>
            Probá cambiando la zona, bajando el precio o relajando los filtros.
          </Text>
        </View>
      ) : (
        filtered.map((item) => (
          <PropertyCard
            key={item.id}
            property={item}
            onPress={() => navigation.getParent()?.navigate("PropertyDetail", { property: item })}
            onToggleFavorite={() => toggleFavorite(item)}
            isFavorite={favorites.some((favorite) => favorite.id === item.id)}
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
    marginTop: 6,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 12,
    marginTop: 8,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 15,
    marginBottom: 14,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 10,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.white,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 13,
  },
  chipTextActive: {
    color: colors.white,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  half: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.muted,
    marginBottom: 8,
  },
  resultBox: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  resultCount: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.primary,
  },
  clearButton: {
    alignSelf: "flex-start",
    marginTop: 6,
    marginBottom: 18,
  },
  clearButtonText: {
    color: colors.primary,
    fontWeight: "700",
  },
  emptyState: {
    paddingVertical: 28,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.dark,
  },
  emptyText: {
    marginTop: 8,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 22,
  },
});
