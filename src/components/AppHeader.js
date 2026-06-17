import React, { useEffect, useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { ArrowLeft, Bell, Menu } from "lucide-react-native";

import { useAuth } from "../hooks/useAuth";
import { propertyService } from "../services/propertyService";
import { colors } from "../theme/colors";

export default function AppHeader({
  navigation,
  leftIcon = "menu",
  showBell = true,
  showMenu = true,
  onMenuPress,
  onBellPress,
  style,
}) {
  const auth = useAuth();
  const [notificationCount, setNotificationCount] = useState(0);
  const { width } = useWindowDimensions();
  const logoWidth = Math.min(Math.max(width * 0.44, 150), 190);

  useEffect(() => {
    let mounted = true;

    const loadNotificationCount = async () => {
      if (!auth?.user?.id || showBell === false) {
        if (mounted) {
          setNotificationCount(0);
        }
        return;
      }

      try {
        const summary = await propertyService.userNotificationCount(auth.user.id);
        if (mounted) {
          setNotificationCount(Number(summary?.unread_count || 0));
        }
      } catch {
        if (mounted) {
          setNotificationCount(0);
        }
      }
    };

    loadNotificationCount();

    return () => {
      mounted = false;
    };
  }, [auth?.user?.id, showBell]);

  const goToProfile = () => {
    if (typeof onMenuPress === "function") {
      onMenuPress();
      return;
    }

    if (typeof navigation?.jumpTo === "function") {
      navigation.jumpTo("Perfil");
      return;
    }

    const parent = navigation?.getParent?.();
    if (parent?.navigate) {
      parent.navigate("MainTabs", { screen: "Perfil" });
      return;
    }

    navigation?.navigate?.("MainTabs", { screen: "Perfil" });
  };

  const openNotifications = () => {
    if (typeof onBellPress === "function") {
      onBellPress();
      return;
    }

    const routeNames = navigation?.getState?.()?.routeNames || [];
    if (routeNames.includes("Notifications")) {
      navigation?.navigate?.("Notifications");
      return;
    }

    const parent = navigation?.getParent?.();
    if (parent?.navigate) {
      parent.navigate("Notifications");
      return;
    }

    navigation?.navigate?.("Notifications");
  };

  const goBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
      return;
    }

    navigation?.navigate?.("MainTabs", { screen: "Inicio" });
  };

  return (
    <View style={[styles.container, style]}>
      {showMenu ? (
        <TouchableOpacity
          style={styles.iconButton}
          onPress={leftIcon === "back" ? goBack : goToProfile}
          activeOpacity={0.8}
        >
          {leftIcon === "back" ? (
            <ArrowLeft color={colors.dark} size={30} strokeWidth={2.5} />
          ) : (
            <Menu color={colors.dark} size={30} strokeWidth={2.5} />
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.iconButton} />
      )}

      <Image
        source={require("../../assets/logo-horizontal.png")}
        style={[styles.logo, { width: logoWidth }]}
      />

      {showBell ? (
        <TouchableOpacity
          style={styles.iconButton}
          onPress={openNotifications}
          activeOpacity={0.8}
        >
          <View style={styles.bellWrap}>
            <Bell color={colors.dark} size={26} strokeWidth={2.2} />
            {notificationCount > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>
                  {notificationCount > 99 ? "99+" : String(notificationCount)}
                </Text>
              </View>
            ) : (
              <View style={styles.bellDot} />
            )}
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.iconButton} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    height: 48,
    resizeMode: "contain",
  },
  bellWrap: {
    position: "relative",
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  bellDot: {
    position: "absolute",
    top: 1,
    right: 1,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.white,
  },
  bellBadge: {
    position: "absolute",
    top: -2,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.white,
  },
  bellBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "800",
  },
});
