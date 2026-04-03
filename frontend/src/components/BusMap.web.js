import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function BusMap({ bus, style }) {
  return (
    <View style={[styles.webMap, style]}>
      <Text style={styles.title}>Live map preview is available on Android/iOS.</Text>
      <Text style={styles.text}>Bus Number: {bus.busNumber || bus.id}</Text>
      <Text style={styles.text}>Route Number: {bus.routeNumber || bus.route || "Not available"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  webMap: {
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#DBEAFE"
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    textAlign: "center"
  },
  text: {
    fontSize: 16,
    color: "#1F2937"
  }
});
