import React, { useState } from "react";
import { ScrollView, Text, StyleSheet, Alert } from "react-native";
import PrimaryButton from "../components/PrimaryButton";
import TextInputField from "../components/TextInputField";
import { useAuth } from "../context/AuthContext";

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onRegister = async () => {
    if (!name || !email || password.length < 6) {
      Alert.alert("Validation", "Enter valid name, email, and password (min 6 chars).");
      return;
    }

    setSubmitting(true);
    try {
      await register(name, email, password);
      Alert.alert("Success", "Passenger account created. Please login.");
      navigation.navigate("Login", {
        email: email.trim().toLowerCase(),
        password
      });
    } catch (error) {
      const backendMessage = error?.response?.data?.error;
      Alert.alert("Registration failed", backendMessage || "Could not create the account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Create Your Bus Buddy Account</Text>
      <Text style={styles.subtitle}>Create your account, then return to login and start tracking buses.</Text>
      <TextInputField label="Name" value={name} onChangeText={setName} />
      <TextInputField label="Email" value={email} onChangeText={setEmail} />
      <TextInputField label="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <PrimaryButton label={submitting ? "Creating Account..." : "Create Account"} onPress={onRegister} disabled={submitting} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingVertical: 24, backgroundColor: "#F9FAFB" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 8, textAlign: "center" },
  subtitle: {
    textAlign: "center",
    color: "#4B5563",
    marginBottom: 20
  }
});
