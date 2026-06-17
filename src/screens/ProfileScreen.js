import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from "react-native";
import { User, Home, Heart, Settings, LogOut, Briefcase, Bell } from "lucide-react-native";
import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { useAuth } from "../hooks/useAuth";

export default function ProfileScreen({ navigation }) {
  const auth = useAuth();
  const user = auth?.user;
  const roleLabel = user?.role === "owner" ? "Propietario" : "Inquilino";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <AppHeader navigation={navigation} />

      <Text style={styles.title}>Perfil</Text>

      <View style={styles.profileBox}>
        <View style={styles.avatar}>
          {user?.avatar_url ? (
            <Image source={{ uri: user.avatar_url }} style={styles.avatarImage} />
          ) : (
            <User color={colors.primary} size={42} />
          )}
        </View>

        <Text style={styles.name}>{user?.name || "Usuario"}</Text>
        <Text style={styles.email}>{user?.email || "usuario@inmogo.com"}</Text>
        <Text style={styles.role}>{roleLabel}</Text>
      </View>

      {user?.role === "owner" ? (
        <>
          <MenuItem
            icon={<Home />}
            label="Mis propiedades"
            onPress={() => navigation.getParent()?.navigate("MyProperties")}
          />
          <MenuItem
            icon={<Briefcase />}
            label="Publicar inmueble"
            onPress={() => navigation.getParent()?.navigate("PublishProperty")}
          />
        </>
      ) : (
        <>
          <MenuItem icon={<Heart />} label="Favoritos" onPress={() => navigation.navigate("Guardados")} />
          <MenuItem
            icon={<Bell />}
            label="Notificaciones"
            onPress={() => navigation.getParent()?.navigate("Notifications")}
          />
        </>
      )}

      <MenuItem
        icon={<Settings />}
        label="Configuración"
        onPress={() => navigation.getParent()?.navigate("Settings")}
      />
      <MenuItem icon={<LogOut />} label="Cerrar sesión" danger onPress={() => auth?.logout()} />
    </ScrollView>
  );
}

function MenuItem({ icon, label, danger, onPress }) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      {React.cloneElement(icon, {
        color: danger ? "#DC2626" : colors.primary,
        size: 22,
      })}
      <Text style={[styles.menuText, danger && styles.dangerText]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    padding: 22,
  },
  content: {
    paddingBottom: 40,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.dark,
    marginTop: 18,
    marginBottom: 24,
  },
  profileBox: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 22,
    padding: 24,
    marginBottom: 26,
  },
  avatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "#DDE8FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  name: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.dark,
  },
  email: {
    color: colors.muted,
    marginTop: 4,
  },
  role: {
    marginTop: 8,
    color: colors.primary,
    fontWeight: "700",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  menuText: {
    marginLeft: 14,
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  dangerText: {
    color: "#DC2626",
  },
});
