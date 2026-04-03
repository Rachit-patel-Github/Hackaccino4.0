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
    backgroundColor: "#2563EB",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 10
  },
  secondary: {
    backgroundColor: "#4B5563"
  },
  danger: {
    backgroundColor: "#DC2626"
  },
  disabled: {
    opacity: 0.6
  },
  pressed: {
    opacity: 0.85
  },
  text: {
    color: "#FFFFFF",
    fontWeight: "600"
  }
});
