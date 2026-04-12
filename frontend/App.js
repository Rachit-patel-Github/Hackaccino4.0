import React from "react";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import LandingScreen from "./src/screens/LandingScreen";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import PassengerHomeScreen from "./src/screens/passenger/PassengerHomeScreen";
import BusDetailsScreen from "./src/screens/passenger/BusDetailsScreen";
import ConductorHomeScreen from "./src/screens/conductor/ConductorHomeScreen";
import AdminHomeScreen from "./src/screens/admin/AdminHomeScreen";

const Stack = createNativeStackNavigator();

function AppNavigator() {
  const { user, authReady } = useAuth();

  if (!authReady) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerBackTitleVisible: false,
          headerTintColor: "#0F172A",
          headerStyle: {
            backgroundColor: "#F8FAFC"
          },
          contentStyle: {
            backgroundColor: "#F9FAFB"
          }
        }}
      >
        {!user ? (
          <>
            <Stack.Screen
              name="Landing"
              component={LandingScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ title: "Bus Buddy Login" }}
            />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ title: "Passenger Registration" }}
            />
          </>
        ) : user.role === "PASSENGER" ? (
          <>
            <Stack.Screen name="PassengerHome" component={PassengerHomeScreen} options={{ title: "Buses" }} />
            <Stack.Screen name="BusDetails" component={BusDetailsScreen} options={{ title: "Bus Details" }} />
          </>
        ) : user.role === "CONDUCTOR" ? (
          <Stack.Screen name="ConductorHome" component={ConductorHomeScreen} options={{ title: "Conductor Panel" }} />
        ) : (
          <Stack.Screen name="AdminHome" component={AdminHomeScreen} options={{ title: "Admin Panel" }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F9FAFB"
  }
});
