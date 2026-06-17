import React from "react";
import { View, Text, StyleSheet } from "react-native";
import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";

export default function FilterScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <AppHeader navigation={navigation} leftIcon="back" showBell={false} />
      <Text style={styles.title}>Filtros</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 16
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700"
  }
});
