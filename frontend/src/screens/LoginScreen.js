import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Alert } from "react-native";
import TextInputField from "../components/TextInputField";
import PrimaryButton from "../components/PrimaryButton";
import { useAuth } from "../context/AuthContext";

export default function LoginScreen({ navigation, route }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (route.params?.email) {
      setEmail(route.params.email);
    }
    if (route.params?.password) {
      setPassword(route.params.password);
    }
  }, [route.params]);

  const onLogin = async () => {
    if (!email || !password) {
      Alert.alert("Validation", "Please enter email and password");
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
    } catch (error) {
      const status = error?.response?.status;
      const backendMessage = error?.response?.data?.error;

      if (status === 401) {
        Alert.alert(
          "Login failed",
          "Use passenger email, the default admin credentials, or a conductor ID created by the admin."
        );
        return;
      }

      Alert.alert("Login failed", backendMessage || "Could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bus Buddy</Text>
      <TextInputField label="Passenger Email or CID" value={email} onChangeText={setEmail} />
      <TextInputField label="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <PrimaryButton label={submitting ? "Signing In..." : "Login"} onPress={onLogin} disabled={submitting} />
      <PrimaryButton
        label="Create Passenger Account"
        type="secondary"
        onPress={() => navigation.navigate("Register")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#F9FAFB" },
  title: { fontSize: 24, fontWeight: "700", marginBottom: 20, textAlign: "center" }
});
