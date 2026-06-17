import "react-native-gesture-handler";
import React, { useEffect } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { NavigationContainer } from "@react-navigation/native";
import RootNavigator from "./src/navigation/RootNavigator";
import { AppProvider } from "./src/context/AppContext";

export default function App() {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return undefined;

    const { documentElement, body } = document;
    const previous = {
      htmlOverflowY: documentElement.style.overflowY,
      htmlHeight: documentElement.style.height,
      bodyMargin: body.style.margin,
      bodyOverflowY: body.style.overflowY,
      bodyHeight: body.style.height,
    };

    documentElement.style.height = "100%";
    documentElement.style.overflowY = "auto";
    body.style.height = "100%";
    body.style.margin = "0";
    body.style.overflowY = "auto";

    return () => {
      documentElement.style.overflowY = previous.htmlOverflowY;
      documentElement.style.height = previous.htmlHeight;
      body.style.margin = previous.bodyMargin;
      body.style.overflowY = previous.bodyOverflowY;
      body.style.height = previous.bodyHeight;
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </AppProvider>
    </GestureHandlerRootView>
  );
}
