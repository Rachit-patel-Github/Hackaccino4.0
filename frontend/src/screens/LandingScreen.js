import React from "react";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";
import PrimaryButton from "../components/PrimaryButton";

export default function LandingScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.backgroundOrbTop} />
      <View style={styles.backgroundOrbBottom} />
      <View style={styles.container}>
        <View style={styles.heroCard}>
          <Text style={styles.kicker}>Smart Public Transport</Text>
          <Text style={styles.title}>Bus Buddy</Text>
          <Text style={styles.subtitle}>
            Track buses, crowd updates, and route details from one place.
          </Text>
          <View style={styles.featureRow}>
            <View style={styles.featurePill}>
              <Text style={styles.featureText}>Live Updates</Text>
            </View>
            <View style={styles.featurePill}>
              <Text style={styles.featureText}>Admin Panel</Text>
            </View>
            <View style={styles.featurePill}>
              <Text style={styles.featureText}>Conductor Tools</Text>
            </View>
          </View>
        </View>

        <View style={styles.ctaCard}>
          <Text style={styles.ctaTitle}>Enter The Project</Text>
          <Text style={styles.ctaText}>
            Start with login, then register as a passenger if you are new.
          </Text>
          <PrimaryButton label="Login" onPress={() => navigation.navigate("Login")} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F3F7FB"
  },
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 24
  },
  heroCard: {
    backgroundColor: "#0F172A",
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 30,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8
  },
  kicker: {
    color: "#93C5FD",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 10
  },
  title: {
    color: "#FFFFFF",
    fontSize: 38,
    fontWeight: "800",
    marginBottom: 12
  },
  subtitle: {
    color: "#CBD5E1",
    fontSize: 16,
    lineHeight: 24
  },
  featureRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 22
  },
  featurePill: {
    backgroundColor: "rgba(147, 197, 253, 0.14)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: 10,
    marginBottom: 10
  },
  featureText: {
    color: "#E2E8F0",
    fontWeight: "600"
  },
  ctaCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 22,
    marginTop: 18,
    shadowColor: "#1E293B",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4
  },
  ctaTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8
  },
  ctaText: {
    color: "#475569",
    lineHeight: 22,
    marginBottom: 6
  },
  backgroundOrbTop: {
    position: "absolute",
    top: -60,
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#BFDBFE"
  },
  backgroundOrbBottom: {
    position: "absolute",
    bottom: -50,
    left: -30,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "#DBEAFE"
  }
});
