import React, { useState } from "react";
import { View, Text, StyleSheet, Alert, Pressable, TextInput, ScrollView, Dimensions, Platform } from "react-native";
import { useAuth } from "../context/AuthContext";

const { width, height } = Dimensions.get("window");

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
    <View style={styles.root}>
      {/* Ambient Background Decorations */}
      <View style={styles.ambientContainer}>
        <View style={styles.blob1} />
        <View style={styles.blob2} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.brandTitle}>Bus Buddy</Text>
            <Text style={styles.brandSubtitle}>Smart transit for the modern traveler.</Text>
          </View>

          {/* Register Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Create Account</Text>
              <Text style={styles.cardDescription}>
                Join our community to start tracking buses and managing your commute with ease.
              </Text>
            </View>

            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>FULL NAME</Text>
                <TextInput
                  style={styles.input}
                  placeholder="John Doe"
                  placeholderTextColor="#9CA3AF"
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>EMAIL ADDRESS</Text>
                <TextInput
                  style={styles.input}
                  placeholder="john@example.com"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>PASSWORD</Text>
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.registerButton,
                  pressed && styles.buttonPressed,
                  submitting && styles.buttonDisabled
                ]}
                onPress={onRegister}
                disabled={submitting}
              >
                <Text style={styles.registerButtonText}>
                  {submitting ? "Creating Account..." : "Create Passenger Account"}
                </Text>
              </Pressable>
            </View>


            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Already have an account?{" "}
                <Text
                  style={styles.loginLink}
                  onPress={() => navigation.navigate("Login")}
                >
                  Sign in instead
                </Text>
              </Text>
            </View>
          </View>

          {/* Trust Badges */}
          <View style={styles.trustBadges}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>SECURE</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>VERIFIED</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F9F9FF"
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40
  },
  ambientContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
    zIndex: 0
  },
  blob1: {
    position: "absolute",
    top: "-10%",
    left: "-10%",
    width: "60%",
    height: "60%",
    borderRadius: 300,
    backgroundColor: "rgba(0, 90, 180, 0.05)",
    ...Platform.select({ web: { filter: "blur(80px)" } })
  },
  blob2: {
    position: "absolute",
    bottom: "-10%",
    right: "-10%",
    width: "60%",
    height: "60%",
    borderRadius: 300,
    backgroundColor: "rgba(16, 110, 0, 0.05)",
    ...Platform.select({ web: { filter: "blur(80px)" } })
  },
  container: {
    width: "100%",
    maxWidth: 480,
    paddingHorizontal: 24,
    zIndex: 1
  },
  header: {
    alignItems: "center",
    marginBottom: 40
  },
  brandTitle: {
    fontSize: 42,
    fontWeight: "800",
    color: "#005AB4",
    letterSpacing: -1,
    marginBottom: 8
  },
  brandSubtitle: {
    fontSize: 18,
    color: "#414753",
    fontWeight: "500"
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 32,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.03)",
    ...Platform.select({
      web: {
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.08)"
      },
      default: {
        elevation: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20
      }
    })
  },
  cardHeader: {
    marginBottom: 32
  },
  cardTitle: {
    fontSize: 26,
    fontWeight: "700",
    color: "#181C22",
    marginBottom: 8
  },
  cardDescription: {
    fontSize: 14,
    color: "#414753",
    lineHeight: 20
  },
  form: {
    gap: 24
  },
  inputGroup: {
    gap: 8
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(65, 71, 83, 0.8)",
    letterSpacing: 1.2
  },
  input: {
    width: "100%",
    height: 48,
    backgroundColor: "#F2F3FD",
    borderRadius: 10,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#181C22",
    borderWidth: 1,
    borderColor: "transparent",
    ...Platform.select({
      web: { outlineStyle: "none" }
    })
  },
  registerButton: {
    backgroundColor: "#005AB4",
    height: 52,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    ...Platform.select({
      web: {
        backgroundImage: "linear-gradient(135deg, #005ab4 0%, #00458d 100%)",
        boxShadow: "0 8px 16px rgba(0, 90, 180, 0.2)"
      }
    })
  },
  buttonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }]
  },
  buttonDisabled: {
    opacity: 0.6
  },
  registerButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700"
  },
  footer: {
    marginTop: 40,
    alignItems: "center"
  },
  footerText: {
    fontSize: 14,
    color: "#414753",
    fontWeight: "500"
  },
  loginLink: {
    color: "#106E00",
    fontWeight: "700"
  },
  trustBadges: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    marginTop: 40,
    opacity: 0.5
  },
  badge: {
    flexDirection: "row",
    alignItems: "center"
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#414753",
    letterSpacing: 1.5
  }
});
