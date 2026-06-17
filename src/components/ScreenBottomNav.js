import React from "react";
import { Text, TouchableOpacity, View, StyleSheet } from "react-native";
import {
  Home,
  Search,
  Heart,
  MessageCircle,
  UserRound,
  PlusCircle,
  Building2,
} from "lucide-react-native";
import { colors } from "../theme/colors";

export default function ScreenBottomNav({ navigation, role = "tenant" }) {
  const isOwner = role === "owner";

  const tabs = isOwner
    ? [
        { label: "Inicio", icon: Home, route: "Inicio" },
        { label: "Publicar", icon: PlusCircle, route: "Publicar" },
        { label: "Mis inmuebles", icon: Building2, route: "Mis inmuebles" },
        { label: "Mensajes", icon: MessageCircle, route: "Mensajes" },
        { label: "Perfil", icon: UserRound, route: "Perfil" },
      ]
    : [
        { label: "Inicio", icon: Home, route: "Inicio" },
        { label: "Buscar", icon: Search, route: "Buscar" },
        { label: "Guardados", icon: Heart, route: "Guardados" },
        { label: "Mensajes", icon: MessageCircle, route: "Mensajes" },
        { label: "Perfil", icon: UserRound, route: "Perfil" },
      ];

  const goToTab = (route) => {
    navigation.navigate("MainTabs", { screen: route });
  };

  return (
    <View style={styles.bottomNav}>
      {tabs.map(({ label, icon: Icon, route }) => (
        <TouchableOpacity key={label} style={styles.bottomNavItem} onPress={() => goToTab(route)}>
          <Icon color={colors.primary} size={24} strokeWidth={2.3} />
          <Text style={styles.bottomNavLabel}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 10,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    minHeight: 54,
  },
  bottomNavLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
});
