import React from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { colors } from "../theme/colors";

export default function SearchBar(props) {
  return (
    <View style={styles.container}>
      <TextInput placeholder="Buscar propiedades" placeholderTextColor={colors.mutedText} style={styles.input} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12
  }
});
