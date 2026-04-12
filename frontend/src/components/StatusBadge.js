import React from "react";
import { View, Text, StyleSheet } from "react-native";

const badgePalette = {
  EMPTY: { backgroundColor: "#DCFCE7", textColor: "#166534" },
  MEDIUM: { backgroundColor: "#FEF3C7", textColor: "#92400E" },
  FULL: { backgroundColor: "#FEE2E2", textColor: "#B91C1C" },
  UNKNOWN: { backgroundColor: "#E5E7EB", textColor: "#374151" }
};

export default function StatusBadge({ crowd }) {
  const label = crowd || "UNKNOWN";
  const colors = badgePalette[label] || badgePalette.UNKNOWN;

  return (
    <View style={[styles.badge, { backgroundColor: colors.backgroundColor }]}>
      <Text style={[styles.text, { color: colors.textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  text: {
    fontWeight: "700",
    fontSize: 12
  }
});
