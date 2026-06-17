import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Bell,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Lock,
  LogOut,
  MoonStar,
  Palette,
  ShieldCheck,
  UserRound,
} from "lucide-react-native";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { useAuth } from "../hooks/useAuth";

export default function SettingsScreen({ navigation }) {
  const auth = useAuth();
  const user = auth?.user;
  const roleLabel = user?.role === "owner" ? "Propietario" : "Inquilino";
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [mapPreviewsEnabled, setMapPreviewsEnabled] = useState(true);
  const [showPhoneEnabled, setShowPhoneEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.localStorage) return;

    try {
      const raw = window.localStorage.getItem("inmogo_settings");
      if (!raw) return;

      const saved = JSON.parse(raw);
      if (typeof saved.notificationsEnabled === "boolean") {
        setNotificationsEnabled(saved.notificationsEnabled);
      }
      if (typeof saved.darkModeEnabled === "boolean") {
        setDarkModeEnabled(saved.darkModeEnabled);
      }
      if (typeof saved.mapPreviewsEnabled === "boolean") {
        setMapPreviewsEnabled(saved.mapPreviewsEnabled);
      }
      if (typeof saved.showPhoneEnabled === "boolean") {
        setShowPhoneEnabled(saved.showPhoneEnabled);
      }
    } catch {
      // ignore invalid saved settings
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.localStorage) return;

    try {
      window.localStorage.setItem(
        "inmogo_settings",
        JSON.stringify({
          notificationsEnabled,
          darkModeEnabled,
          mapPreviewsEnabled,
          showPhoneEnabled,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [darkModeEnabled, mapPreviewsEnabled, notificationsEnabled, showPhoneEnabled]);

  const accountItems = useMemo(
    () => [
      {
        icon: UserRound,
        label: "Editar perfil",
        description: "Actualiza nombre, foto y datos de contacto.",
        onPress: () => navigation.getParent()?.navigate("EditProfile"),
      },
      {
        icon: ShieldCheck,
        label: "Seguridad y acceso",
        description: "Cambia contrasena y revisa tu acceso.",
        onPress: () => navigation.navigate("EditProfile"),
      },
    ],
    [navigation]
  );

  const preferenceItems = [
    {
      icon: Bell,
      label: "Notificaciones",
      description: "Recibi avisos de mensajes, vistas y solicitudes.",
      control: (
        <Switch
          value={notificationsEnabled}
          onValueChange={setNotificationsEnabled}
          trackColor={{ false: "#D1D5DB", true: "#9DBDFF" }}
          thumbColor={notificationsEnabled ? colors.primary : "#F3F4F6"}
        />
      ),
    },
    {
      icon: MoonStar,
      label: "Modo visual",
      description: "Tema claro por ahora, con base lista para futuro modo oscuro.",
      control: (
        <Switch
          value={darkModeEnabled}
          onValueChange={setDarkModeEnabled}
          trackColor={{ false: "#D1D5DB", true: "#9DBDFF" }}
          thumbColor={darkModeEnabled ? colors.primary : "#F3F4F6"}
        />
      ),
    },
    {
      icon: Palette,
      label: "Vista previa de mapas",
      description: "Mostra mini mapas y pins dentro de las publicaciones.",
      control: (
        <Switch
          value={mapPreviewsEnabled}
          onValueChange={setMapPreviewsEnabled}
          trackColor={{ false: "#D1D5DB", true: "#9DBDFF" }}
          thumbColor={mapPreviewsEnabled ? colors.primary : "#F3F4F6"}
        />
      ),
    },
    {
      icon: Lock,
      label: "Mostrar telefono",
      description: "Controla si tus datos de contacto quedan visibles.",
      control: (
        <Switch
          value={showPhoneEnabled}
          onValueChange={setShowPhoneEnabled}
          trackColor={{ false: "#D1D5DB", true: "#9DBDFF" }}
          thumbColor={showPhoneEnabled ? colors.primary : "#F3F4F6"}
        />
      ),
    },
  ];

  const ownerItems = [
    {
      icon: CreditCard,
      label: "Pagos y comisiones",
      description: "Revisa los cobros por publicacion e historial.",
      onPress: () => navigation.getParent()?.navigate("Payments"),
    },
    {
      icon: ShieldCheck,
      label: "Contrato y publicacion",
      description: "Accede al flujo de contratos y reglas de publicacion.",
      onPress: () => navigation.getParent()?.navigate("Contract"),
    },
  ];

  const supportItems = [
    {
      icon: CircleHelp,
      label: "Como publicar",
      description: "Crea tu publicacion, carga fotos y ubicacion.",
      onPress: () =>
        Alert.alert("Ayuda", "Publica desde Publicar, completa la ubicacion y guarda fotos."),
    },
    {
      icon: CircleHelp,
      label: "Mensajes y contactos",
      description: "Revisa consultas y responde desde la bandeja.",
      onPress: () => navigation.navigate("MainTabs", { screen: "Mensajes" }),
    },
    {
      icon: CircleHelp,
      label: "Contactar soporte",
      description: "Escribinos por mail para ayuda frecuente.",
      onPress: async () => {
        try {
          await Linking.openURL("mailto:soporte@inmogo.com");
        } catch {
          Alert.alert("Soporte", "Escribinos a soporte@inmogo.com");
        }
      },
    },
    {
      icon: CircleHelp,
      label: "Preguntas frecuentes",
      description: "Respuestas rapidas sobre cuentas, pagos y publicaciones.",
      onPress: () =>
        Alert.alert(
          "Preguntas frecuentes",
          "1. Como edito mi perfil? Desde Editar perfil.\n2. Como cambio la clave? Desde Seguridad y acceso.\n3. Como publico? Desde Publicar.\n4. Como veo favoritos? Desde Guardados."
        ),
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <AppHeader navigation={navigation} leftIcon="back" showBell={false} />

      <View style={styles.hero}>
        <Text style={styles.kicker}>Configuracion</Text>
        <Text style={styles.title}>Ajustes de la cuenta</Text>
        <Text style={styles.subtitle}>
          Personaliza como usas la app segun seas {roleLabel.toLowerCase()}.
        </Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          {user?.avatar_url ? (
            <Image source={{ uri: user.avatar_url }} style={styles.avatarImage} />
          ) : (
            <UserRound color={colors.primary} size={34} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>{user?.name || "Usuario"}</Text>
          <Text style={styles.profileEmail}>{user?.email || "usuario@inmogo.com"}</Text>
          <Text style={styles.profileRole}>{roleLabel}</Text>
        </View>
      </View>

      <Section title="Cuenta">
        {accountItems.map((item) => (
          <SettingRow key={item.label} {...item} />
        ))}
      </Section>

      <Section title="Preferencias">
        {preferenceItems.map((item) => (
          <SettingRow key={item.label} {...item} />
        ))}
      </Section>

      {user?.role === "owner" ? (
        <Section title="Propietario">
          {ownerItems.map((item) => (
            <SettingRow key={item.label} {...item} />
          ))}
        </Section>
      ) : null}

      <Section title="Soporte">
        {supportItems.map((item) => (
          <SettingRow key={item.label} {...item} />
        ))}
      </Section>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={() => {
          Alert.alert("Cerrar sesion", "Querés salir de tu cuenta?", [
            { text: "Cancelar", style: "cancel" },
            { text: "Cerrar sesion", style: "destructive", onPress: () => auth?.logout?.() },
          ]);
        }}
      >
        <LogOut color="#DC2626" size={20} />
        <Text style={styles.logoutText}>Cerrar sesion</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function SettingRow({ icon: Icon, label, description, onPress, control }) {
  const hasAction = Boolean(onPress);

  return (
    <TouchableOpacity
      activeOpacity={hasAction ? 0.85 : 1}
      style={styles.row}
      onPress={onPress}
    >
      <View style={styles.rowIcon}>
        <Icon color={colors.primary} size={20} />
      </View>

      <View style={styles.rowTextWrap}>
        <Text style={styles.rowTitle}>{label}</Text>
        <Text style={styles.rowDesc}>{description}</Text>
      </View>

      {control ? control : <ChevronRight color={colors.muted} size={18} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: 40,
    paddingHorizontal: 18,
  },
  hero: {
    paddingTop: 10,
    paddingBottom: 18,
  },
  kicker: {
    color: colors.primary,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  title: {
    color: colors.dark,
    fontSize: 30,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.muted,
    marginTop: 8,
    lineHeight: 22,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#DDE8FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  profileName: {
    color: colors.dark,
    fontSize: 18,
    fontWeight: "800",
  },
  profileEmail: {
    color: colors.muted,
    marginTop: 3,
  },
  profileRole: {
    color: colors.primary,
    fontWeight: "800",
    marginTop: 6,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    color: colors.dark,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 10,
  },
  sectionBody: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  rowTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  rowTitle: {
    color: colors.dark,
    fontSize: 15,
    fontWeight: "800",
  },
  rowDesc: {
    color: colors.muted,
    marginTop: 4,
    lineHeight: 20,
    fontSize: 13,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#FECACA",
    paddingVertical: 16,
    marginTop: 6,
  },
  logoutText: {
    color: "#DC2626",
    fontWeight: "800",
    marginLeft: 10,
    fontSize: 15,
  },
});
