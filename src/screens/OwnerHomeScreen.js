import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { useProperties } from "../hooks/useProperties";

export default function OwnerHomeScreen({ navigation }) {
  const { properties } = useProperties();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <AppHeader navigation={navigation} />

      <View style={styles.hero}>
        <Text style={styles.kicker}>Panel del propietario</Text>
        <Text style={styles.title}>Gestioná tus inmuebles desde un solo lugar</Text>
        <Text style={styles.subtitle}>
          Publicá propiedades, revisá consultas y mantené actualizada tu cartera.
        </Text>
      </View>

      <View style={styles.statsRow}>
        <Stat value={properties.length} label="Propiedades" />
        <Stat value={0} label="Consultas nuevas" />
      </View>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => navigation.getParent()?.navigate("PublishProperty")}
      >
        <Text style={styles.primaryButtonText}>Publicar inmueble</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => navigation.getParent()?.navigate("MyProperties")}
      >
        <Text style={styles.secondaryButtonText}>Ver mis publicaciones</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function Stat({ value, label }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  content: {
    padding: 22,
    paddingBottom: 40,
  },
  hero: {
    marginTop: 4,
  },
  kicker: {
    color: colors.primary,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    color: colors.dark,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 12,
    marginBottom: 24,
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.dark,
  },
  statLabel: {
    color: colors.muted,
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 12,
  },
  primaryButtonText: {
    color: colors.white,
    fontWeight: "800",
  },
  secondaryButton: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    color: colors.text,
    fontWeight: "800",
  },
});
