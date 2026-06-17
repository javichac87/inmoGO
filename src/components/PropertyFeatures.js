import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors } from "../theme/colors";

export default function PropertyFeatures({ bedrooms, bathrooms, area }) {
  return (
    <View style={styles.container}>
      <Text style={styles.item}>{bedrooms} dorm</Text>
      <Text style={styles.item}>{bathrooms} baño</Text>
      <Text style={styles.item}>{area} m2</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8
  },
  item: {
    color: colors.mutedText
  }
});
