import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";

export default function PrimaryButton({ label, onPress, type = "primary", disabled = false }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        type === "secondary" && styles.secondary,
        type === "danger" && styles.danger,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled
      ]}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      hitSlop={8}
      android_ripple={{ color: "rgba(255,255,255,0.2)" }}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: "#22C55E",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#4ADE80",
    paddingVertical: 13,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    shadowColor: "#020617",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4
  },
  secondary: {
    backgroundColor: "#1E293B",
    borderColor: "#334155"
  },
  danger: {
    backgroundColor: "#B91C1C",
    borderColor: "#F87171"
  },
  disabled: {
    opacity: 0.55
  },
  pressed: {
    opacity: 0.88
  },
  text: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: 0.2
  }
});
