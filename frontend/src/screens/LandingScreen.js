import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width, height } = Dimensions.get("window");

const FEATURES = ["Live Tracking", "Crowd Updates", "Conductor Tools", "Admin Panel"];

export default function LandingScreen({ navigation }) {
  // Staggered fade-rise animations
  const fadeTop = useRef(new Animated.Value(0)).current;
  const translateTop = useRef(new Animated.Value(28)).current;

  const fadeSubtitle = useRef(new Animated.Value(0)).current;
  const translateSubtitle = useRef(new Animated.Value(28)).current;

  const fadePills = useRef(new Animated.Value(0)).current;
  const translatePills = useRef(new Animated.Value(24)).current;

  const fadeCta = useRef(new Animated.Value(0)).current;
  const translateCta = useRef(new Animated.Value(28)).current;

  useEffect(() => {
    const animate = (fade, trans, delay) =>
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 1,
          duration: 750,
          delay,
          useNativeDriver: true,
        }),
        Animated.timing(trans, {
          toValue: 0,
          duration: 750,
          delay,
          useNativeDriver: true,
        }),
      ]);

    Animated.stagger(160, [
      animate(fadeTop, translateTop, 0),
      animate(fadeSubtitle, translateSubtitle, 0),
      animate(fadePills, translatePills, 0),
      animate(fadeCta, translateCta, 0),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.screen}>
      {/* Ambient orbs */}
      <View style={[styles.orb, styles.orbTopRight]} />
      <View style={[styles.orb, styles.orbBottomLeft]} />
      <View style={[styles.orb, styles.orbCenter]} />

      <View style={styles.inner}>
        {/* ── Navbar ── */}
        <View style={styles.navbar}>
          <Text style={styles.brandName}>
            Bus Buddy<Text style={styles.brandSup}>®</Text>
          </Text>
          <View style={styles.glassChip}>
            <Text style={styles.glassChipText}>Smart Transit</Text>
          </View>
        </View>

        {/* ── Hero ── */}
        <View style={styles.hero}>
          <Animated.Text
            style={[
              styles.heroTitle,
              { opacity: fadeTop, transform: [{ translateY: translateTop }] },
            ]}
          >
            Where every{"\n"}
            <Text style={styles.heroMuted}>journey</Text> begins{"\n"}
            <Text style={styles.heroMuted}>with clarity.</Text>
          </Animated.Text>

          <Animated.Text
            style={[
              styles.heroSubtitle,
              {
                opacity: fadeSubtitle,
                transform: [{ translateY: translateSubtitle }],
              },
            ]}
          >
            Track buses in real-time, check crowd levels, and navigate city routes — all in one place.
          </Animated.Text>

          {/* Feature pills */}
          <Animated.View
            style={[
              styles.pillRow,
              { opacity: fadePills, transform: [{ translateY: translatePills }] },
            ]}
          >
            {FEATURES.map((f) => (
              <View key={f} style={styles.pill}>
                <Text style={styles.pillText}>{f}</Text>
              </View>
            ))}
          </Animated.View>
        </View>

        {/* ── CTA Card ── */}
        <Animated.View
          style={[
            styles.ctaCard,
            { opacity: fadeCta, transform: [{ translateY: translateCta }] },
          ]}
        >
          <Text style={styles.ctaHeading}>Begin your journey</Text>
          <Text style={styles.ctaBody}>
            Sign in with your credentials or create a new passenger account to get started.
          </Text>

          <Pressable
            style={({ pressed }) => [styles.btnPrimary, pressed && styles.btnPressed]}
            onPress={() => navigation.navigate("Login")}
          >
            <Text style={styles.btnPrimaryText}>Login →</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.btnSecondary, pressed && styles.btnSecondaryPressed]}
            onPress={() => navigation.navigate("Register")}
          >
            <Text style={styles.btnSecondaryText}>Create Passenger Account</Text>
          </Pressable>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#000000",
  },

  /* ── Ambient orbs ── */
  orb: {
    position: "absolute",
    borderRadius: 999,
  },
  orbTopRight: {
    top: -80,
    right: -60,
    width: 260,
    height: 260,
    backgroundColor: "rgba(99,102,241,0.18)",
    ...Platform.select({
      web: { filter: "blur(80px)" },
    }),
  },
  orbBottomLeft: {
    bottom: -80,
    left: -60,
    width: 240,
    height: 240,
    backgroundColor: "rgba(139,92,246,0.13)",
    ...Platform.select({
      web: { filter: "blur(80px)" },
    }),
  },
  orbCenter: {
    top: height * 0.32,
    left: -40,
    width: 200,
    height: 200,
    backgroundColor: "rgba(59,130,246,0.10)",
    ...Platform.select({
      web: { filter: "blur(70px)" },
    }),
  },

  /* ── Layout ── */
  inner: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 24,
  },

  /* ── Navbar ── */
  navbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingVertical: 8,
  },
  brandName: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.5,
    ...Platform.select({
      web: { fontFamily: "'Instrument Serif', Georgia, serif" },
    }),
  },
  brandSup: {
    fontSize: 12,
    color: "#9CA3AF",
    ...Platform.select({ web: { verticalAlign: "super" } }),
  },
  glassChip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  glassChipText: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.4,
  },

  /* ── Hero ── */
  hero: {
    flex: 1,
    justifyContent: "center",
    paddingBottom: 8,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 48,
    fontWeight: "700",
    lineHeight: 56,
    letterSpacing: -1.4,
    marginBottom: 18,
    ...Platform.select({
      web: { fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: "normal" },
    }),
  },
  heroMuted: {
    color: "rgba(255,255,255,0.38)",
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 16,
    lineHeight: 26,
    marginBottom: 28,
    maxWidth: 340,
  },

  /* ── Pills ── */
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    marginBottom: 4,
  },
  pillText: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 13,
    fontWeight: "500",
  },

  /* ── CTA Card ── */
  ctaCard: {
    borderRadius: 24,
    padding: 24,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    ...Platform.select({
      web: {
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        boxShadow: "inset 0 1px 1px rgba(255,255,255,0.08)",
      },
    }),
  },
  ctaHeading: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
    letterSpacing: -0.4,
    ...Platform.select({
      web: { fontFamily: "'Instrument Serif', Georgia, serif", fontSize: 26 },
    }),
  },
  ctaBody: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 20,
  },

  /* ── Buttons ── */
  btnPrimary: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginBottom: 10,
  },
  btnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  btnPrimaryText: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  btnSecondary: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  btnSecondaryPressed: {
    opacity: 0.82,
  },
  btnSecondaryText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 14,
    fontWeight: "500",
  },
});
