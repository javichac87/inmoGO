import React from "react";
import { Image, View, Text, StyleSheet } from "react-native";
import { colors } from "../theme/colors";

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Image source={require("../../assets/logo.png")} style={styles.logo} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  logo: {
    width: 320,
    height: 320,
    resizeMode: "contain",
  }
});
