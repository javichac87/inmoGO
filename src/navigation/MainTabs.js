import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Text, View, StyleSheet } from "react-native";
import {
  Home,
  Search,
  Heart,
  MessageCircle,
  UserRound,
  PlusCircle,
  Building2,
} from "lucide-react-native";

import HomeScreen from "../screens/HomeScreen";
import SearchScreen from "../screens/SearchScreen";
import FavoritesScreen from "../screens/FavoritesScreen";
import MessagesScreen from "../screens/MessagesScreen";
import ProfileScreen from "../screens/ProfileScreen";
import OwnerHomeScreen from "../screens/OwnerHomeScreen";
import MyPropertiesScreen from "../screens/MyPropertiesScreen";
import PublishPropertyScreen from "../screens/PublishPropertyScreen";
import { colors } from "../theme/colors";

const Tab = createBottomTabNavigator();

export default function MainTabs({ role = "tenant" }) {
  const isOwner = role === "owner";

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          height: 78,
          paddingBottom: 8,
          paddingTop: 10,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          backgroundColor: colors.white,
        },
        tabBarItemStyle: {
          paddingTop: 4,
        },
      }}
    >
      {isOwner ? (
        <>
          <Tab.Screen
            name="Inicio"
            component={OwnerHomeScreen}
            options={{
              tabBarIcon: ({ color, focused }) => (
                <TabIcon icon={Home} label="Inicio" color={color} focused={focused} />
              ),
            }}
          />
          <Tab.Screen
            name="Publicar"
            component={PublishPropertyScreen}
            options={{
              tabBarIcon: ({ color, focused }) => (
                <TabIcon icon={PlusCircle} label="Publicar" color={color} focused={focused} />
              ),
            }}
          />
          <Tab.Screen
            name="Mis inmuebles"
            component={MyPropertiesScreen}
            options={{
              tabBarIcon: ({ color, focused }) => (
                <TabIcon icon={Building2} label="Mis inmuebles" color={color} focused={focused} />
              ),
            }}
          />
        </>
      ) : (
        <>
          <Tab.Screen
            name="Inicio"
            component={HomeScreen}
            options={{
              tabBarIcon: ({ color, focused }) => (
                <TabIcon icon={Home} label="Inicio" color={color} focused={focused} />
              ),
            }}
          />
          <Tab.Screen
            name="Buscar"
            component={SearchScreen}
            options={{
              tabBarIcon: ({ color, focused }) => (
                <TabIcon icon={Search} label="Buscar" color={color} focused={focused} />
              ),
            }}
          />
          <Tab.Screen
            name="Guardados"
            component={FavoritesScreen}
            options={{
              tabBarIcon: ({ color, focused }) => (
                <TabIcon icon={Heart} label="Guardados" color={color} focused={focused} />
              ),
            }}
          />
        </>
      )}

      <Tab.Screen
        name="Mensajes"
        component={MessagesScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon={MessageCircle} label="Mensajes" color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Perfil"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon={UserRound} label="Perfil" color={color} focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function TabIcon({ icon: Icon, label, color, focused }) {
  return (
    <View style={styles.tabIconWrap}>
      <Icon color={color} size={focused ? 26 : 24} strokeWidth={focused ? 2.7 : 2.3} />
      <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tabIconWrap: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 60,
  },
  tabLabel: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: "700",
  },
});
