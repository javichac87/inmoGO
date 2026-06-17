import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Camera, Lock, Mail, UserRound } from "lucide-react-native";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { useAuth } from "../hooks/useAuth";
import { authService } from "../services/authService";

export default function EditProfileScreen({ navigation }) {
  const auth = useAuth();
  const user = auth?.user;
  const fileInputRef = useRef(null);
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    avatar_url: user?.avatar_url || "",
  });
  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const avatarSource = useMemo(() => {
    if (!form.avatar_url) return null;
    return { uri: form.avatar_url };
  }, [form.avatar_url]);

  const initials = useMemo(() => {
    const name = (form.name || user?.name || "U").trim();
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "U";
  }, [form.name, user?.name]);

  const handlePickFile = () => {
    if (Platform.OS !== "web") {
      Alert.alert(
        "Foto de perfil",
        "En esta version podes pegar una URL de imagen. Si queres, despues te agrego carga desde galeria."
      );
      return;
    }

    fileInputRef.current?.click?.();
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = () => {
        setForm((current) => ({ ...current, avatar_url: String(reader.result || "") }));
      };
      reader.readAsDataURL(file);
    } catch {
      Alert.alert("Error", "No pudimos cargar la imagen seleccionada.");
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.id) return;
    if (!form.name.trim() || !form.email.trim()) {
      Alert.alert("Faltan datos", "Completa nombre y email antes de guardar.");
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile(user.id, {
        name: form.name.trim(),
        email: form.email.trim(),
        avatar_url: form.avatar_url.trim() || null,
      });
      await auth?.updateUser?.(updated);
      Alert.alert("Listo", "Tu perfil se actualizo correctamente.");
    } catch (error) {
      Alert.alert("Error", error.message || "No pudimos guardar el perfil.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user?.id) return;

    if (
      !passwordForm.current_password.trim() ||
      !passwordForm.new_password.trim() ||
      !passwordForm.confirm_password.trim()
    ) {
      Alert.alert("Faltan datos", "Completá la contraseña actual y la nueva.");
      return;
    }

    if (passwordForm.new_password.trim().length < 6) {
      Alert.alert("Contraseña corta", "La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      Alert.alert("No coincide", "La nueva contraseña y su confirmación no coinciden.");
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword(user.id, {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      setPasswordForm({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
      Alert.alert("Listo", "Tu contraseña se actualizo correctamente.");
    } catch (error) {
      Alert.alert("Error", error.message || "No pudimos cambiar la contraseña.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <AppHeader navigation={navigation} leftIcon="back" showBell={false} />

      <Text style={styles.kicker}>Cuenta</Text>
      <Text style={styles.title}>Editar perfil</Text>
      <Text style={styles.subtitle}>Actualiza tu nombre, foto y seguridad desde aqui.</Text>

      <View style={styles.avatarCard}>
        <View style={styles.avatarWrap}>
          {avatarSource ? (
            <Image source={avatarSource} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarInitials}>{initials}</Text>
          )}
        </View>
        <View style={styles.avatarActions}>
          <TouchableOpacity style={styles.photoButton} onPress={handlePickFile}>
            <Camera color={colors.primary} size={18} />
            <Text style={styles.photoButtonText}>Cargar foto</Text>
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="URL de la foto de perfil"
            value={form.avatar_url}
            onChangeText={(value) => setForm((current) => ({ ...current, avatar_url: value }))}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {Platform.OS === "web" ? (
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelected}
              style={styles.hiddenInput}
            />
          ) : null}
        </View>
      </View>

      <Section title="Datos personales">
        <Field label="Nombre" icon={UserRound}>
          <TextInput
            style={styles.input}
            value={form.name}
            onChangeText={(value) => setForm((current) => ({ ...current, name: value }))}
            placeholder="Tu nombre"
          />
        </Field>

        <Field label="Email" icon={Mail}>
          <TextInput
            style={styles.input}
            value={form.email}
            onChangeText={(value) => setForm((current) => ({ ...current, email: value }))}
            placeholder="tu@email.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </Field>

        <TouchableOpacity
          style={[styles.saveButton, savingProfile && styles.disabledButton]}
          onPress={handleSaveProfile}
          disabled={savingProfile}
        >
          <Text style={styles.saveButtonText}>
            {savingProfile ? "Guardando..." : "Guardar perfil"}
          </Text>
        </TouchableOpacity>
      </Section>

      <Section title="Seguridad">
        <Field label="Contraseña actual" icon={Lock}>
          <TextInput
            style={styles.input}
            value={passwordForm.current_password}
            onChangeText={(value) =>
              setPasswordForm((current) => ({ ...current, current_password: value }))
            }
            placeholder="Contraseña actual"
            secureTextEntry
          />
        </Field>

        <Field label="Nueva contraseña" icon={Lock}>
          <TextInput
            style={styles.input}
            value={passwordForm.new_password}
            onChangeText={(value) =>
              setPasswordForm((current) => ({ ...current, new_password: value }))
            }
            placeholder="Nueva contraseña"
            secureTextEntry
          />
        </Field>

        <Field label="Confirmar contraseña" icon={Lock}>
          <TextInput
            style={styles.input}
            value={passwordForm.confirm_password}
            onChangeText={(value) =>
              setPasswordForm((current) => ({ ...current, confirm_password: value }))
            }
            placeholder="Repeti la nueva contraseña"
            secureTextEntry
          />
        </Field>

        <TouchableOpacity
          style={[styles.secondaryButton, savingPassword && styles.disabledButton]}
          onPress={handleChangePassword}
          disabled={savingPassword}
        >
          <Text style={styles.secondaryButtonText}>
            {savingPassword ? "Actualizando..." : "Cambiar contraseña"}
          </Text>
        </TouchableOpacity>
      </Section>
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

function Field({ label, icon: Icon, children }) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldLabelRow}>
        <Icon color={colors.primary} size={16} />
        <Text style={styles.fieldLabel}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 40,
  },
  kicker: {
    color: colors.primary,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 10,
    marginBottom: 6,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.dark,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 8,
    marginBottom: 18,
    lineHeight: 22,
  },
  avatarCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    marginBottom: 18,
  },
  avatarWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#DDE8FF",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    overflow: "hidden",
    marginBottom: 14,
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarInitials: {
    color: colors.primary,
    fontSize: 30,
    fontWeight: "900",
  },
  avatarActions: {
    gap: 10,
  },
  photoButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#EAF1FF",
    borderRadius: 14,
    paddingVertical: 12,
  },
  photoButtonText: {
    color: colors.primary,
    fontWeight: "800",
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
    padding: 16,
  },
  field: {
    marginBottom: 14,
  },
  fieldLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  fieldLabel: {
    color: colors.dark,
    fontWeight: "800",
  },
  input: {
    width: "100%",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  secondaryButton: {
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.primary,
  },
  saveButtonText: {
    color: colors.white,
    fontWeight: "800",
  },
  secondaryButtonText: {
    color: colors.primary,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.7,
  },
  hiddenInput: {
    display: "none",
  },
});
