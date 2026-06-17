import React, { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Bell, CheckCheck, CircleAlert, Home, RefreshCw } from "lucide-react-native";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { useAuth } from "../hooks/useAuth";
import { propertyService } from "../services/propertyService";

export default function NotificationsScreen({ navigation }) {
  const auth = useAuth();
  const userId = auth?.user?.id;
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const removeNotification = useCallback((notificationId) => {
    setNotifications((current) => current.filter((item) => item.id !== notificationId));
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      return;
    }

    setLoading(true);
    try {
      const items = await propertyService.userNotifications(userId);
      const unreadItems = Array.isArray(items) ? items.filter((item) => item.is_read === 0) : [];
      setNotifications(unreadItems);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const openProperty = async (notification) => {
    if (!notification?.property_id) {
      return;
    }

    try {
      const property = await propertyService.detail(notification.property_id);
      if (notification.is_read === 0) {
        await propertyService.markNotificationRead(notification.id);
      }
      removeNotification(notification.id);
      navigation.navigate("PropertyDetail", { property });
    } catch {
      Alert.alert("No pudimos abrir la propiedad", "Intentá nuevamente en unos segundos.");
    }
  };

  const markAsRead = async (notification) => {
    if (notification.is_read) {
      return;
    }

    try {
      await propertyService.markNotificationRead(notification.id);
      removeNotification(notification.id);
    } catch {
      Alert.alert("Error", "No se pudo marcar como leída.");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <AppHeader navigation={navigation} />

      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>Actividad</Text>
          <Text style={styles.title}>Notificaciones</Text>
          <Text style={styles.subtitle}>
            Acá vas a ver cuando alguien mire tu publicación, pida una visita o cambie el estado.
          </Text>
        </View>

        <TouchableOpacity style={styles.refreshButton} onPress={loadNotifications}>
          <RefreshCw color={colors.primary} size={18} />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <Bell color={colors.primary} size={22} />
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryTitle}>
            {notifications.length} sin leer
          </Text>
          <Text style={styles.summaryText}>
            {loading ? "Actualizando..." : `${notifications.length} notificaciones pendientes`}
          </Text>
        </View>
      </View>

      {notifications.length === 0 ? (
        <View style={styles.emptyState}>
          <CircleAlert color={colors.primary} size={22} />
          <Text style={styles.emptyTitle}>Todavía no tenés notificaciones</Text>
          <Text style={styles.emptyText}>
            Cuando un inquilino vea tu publicación o solicite una visita, te va a aparecer acá.
          </Text>
        </View>
      ) : (
        notifications.map((notification) => (
          <TouchableOpacity
            key={notification.id}
            style={[styles.card, styles.cardUnread]}
            onPress={async () => {
              await markAsRead(notification);
              await openProperty(notification);
            }}
          >
            <View style={styles.cardTopRow}>
              <View style={styles.iconWrap}>
                <Home color={colors.primary} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{notification.title}</Text>
                <Text style={styles.cardBody}>{notification.body}</Text>
              </View>
              <View style={styles.unreadDot} />
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.metaText}>{notification.type}</Text>
              {notification.property_id ? (
                <Text style={styles.metaText}>Propiedad #{notification.property_id}</Text>
              ) : null}
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.dark,
    marginTop: 4,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 8,
    lineHeight: 21,
    maxWidth: 520,
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  summaryTitle: {
    color: colors.dark,
    fontSize: 15,
    fontWeight: "800",
  },
  summaryText: {
    color: colors.muted,
    marginTop: 3,
  },
  emptyState: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: "flex-start",
    gap: 8,
  },
  emptyTitle: {
    color: colors.dark,
    fontSize: 16,
    fontWeight: "800",
  },
  emptyText: {
    color: colors.muted,
    lineHeight: 22,
  },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  cardUnread: {
    borderColor: "#93C5FD",
    shadowColor: colors.primary,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    color: colors.dark,
    fontSize: 15,
    fontWeight: "800",
  },
  cardBody: {
    color: colors.text,
    marginTop: 4,
    lineHeight: 20,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginTop: 5,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 14,
  },
  metaText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "capitalize",
  },
});
