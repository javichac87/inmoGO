import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors } from "../theme/colors";

export default function EmptyState({ title = "Sin resultados", subtitle = "Probá ajustando los filtros." }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24
  },
  title: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 16
  },
  subtitle: {
    color: colors.mutedText,
    marginTop: 8,
    textAlign: "center"
  }
});
