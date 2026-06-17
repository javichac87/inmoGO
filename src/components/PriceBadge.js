import React from "react";
import { Text, StyleSheet } from "react-native";
import { colors } from "../theme/colors";
import { formatCurrency } from "../utils/formatCurrency";

export default function PriceBadge({ price }) {
  return <Text style={styles.badge}>{formatCurrency(price)}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    color: colors.primary,
    fontWeight: "700"
  }
});
