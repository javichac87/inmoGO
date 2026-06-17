import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import MainTabs from "./MainTabs";
import PropertyDetailScreen from "../screens/PropertyDetailScreen";
import FilterScreen from "../screens/FilterScreen";
import ChatScreen from "../screens/ChatScreen";
import NearbyPropertiesScreen from "../screens/NearbyPropertiesScreen";
import EditProfileScreen from "../screens/EditProfileScreen";
import PublishPropertyScreen from "../screens/PublishPropertyScreen";
import MyPropertiesScreen from "../screens/MyPropertiesScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import ContractScreen from "../screens/ContractScreen";
import PaymentsScreen from "../screens/PaymentsScreen";
import SettingsScreen from "../screens/SettingsScreen";

const Stack = createStackNavigator();

export default function AppNavigator({ role }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs">
        {() => <MainTabs role={role} />}
      </Stack.Screen>
      <Stack.Screen name="PropertyDetail" component={PropertyDetailScreen} />
      <Stack.Screen name="NearbyProperties" component={NearbyPropertiesScreen} />
      <Stack.Screen name="Filter" component={FilterScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="PublishProperty" component={PublishPropertyScreen} />
      <Stack.Screen name="MyProperties" component={MyPropertiesScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Contract" component={ContractScreen} />
      <Stack.Screen name="Payments" component={PaymentsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}
