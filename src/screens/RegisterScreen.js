import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";

import { colors } from "../theme/colors";
import { authService } from "../services/authService";
import { useAuth } from "../hooks/useAuth";

export default function RegisterScreen({ navigation }) {
  const auth = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("tenant");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    try {
      setLoading(true);
      const response = await authService.register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      await auth.register(response);
    } catch (error) {
      Alert.alert("Error", error.message || "No se pudo registrar la cuenta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandWrap}>
          <Image source={require("../../assets/logo.png")} style={styles.logoImage} />
        </View>

        <View style={styles.formCard}>
          <Text style={styles.title}>Crear cuenta</Text>

          <View style={styles.segment}>
            <RoleButton
              label="Inquilino"
              active={role === "tenant"}
              onPress={() => setRole("tenant")}
            />
            <RoleButton
              label="Propietario"
              active={role === "owner"}
              onPress={() => setRole("owner")}
            />
          </View>

          <TextInput
            style={styles.input}
            placeholder="Nombre completo"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? "Registrando..." : "Registrarme"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate("Login")}>
            <Text style={styles.link}>Ya tengo cuenta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function RoleButton({ label, active, onPress }) {
  return (
    <TouchableOpacity style={[styles.roleButton, active && styles.roleButtonActive]} onPress={onPress}>
      <Text style={[styles.roleText, active && styles.roleTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  brandWrap: {
    width: "100%",
    alignItems: "center",
    marginBottom: 18,
  },
  logoImage: {
    width: 200,
    height: 200,
    resizeMode: "contain",
  },
  formCard: {
    width: "100%",
    maxWidth: 420,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 16,
    textAlign: "center",
  },
  segment: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  roleButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    backgroundColor: colors.background,
  },
  roleButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleText: {
    color: colors.text,
    fontWeight: "700",
  },
  roleTextActive: {
    color: colors.white,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 15,
    marginBottom: 14,
    width: "100%",
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "800",
  },
  link: {
    color: colors.primary,
    textAlign: "center",
    marginTop: 20,
    fontWeight: "700",
  },
});
