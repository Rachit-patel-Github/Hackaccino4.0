import React, { useEffect, useState } from "react";
import { ScrollView, View, Text, StyleSheet } from "react-native";
import BusMap from "../../components/BusMap";
import { useAuth } from "../../context/AuthContext";
import { getBus } from "../../services/busService";
import { isFirebaseConfigured, subscribeToBus } from "../../services/firebase";
import StatusBadge from "../../components/StatusBadge";

export default function BusDetailsScreen({ route }) {
  const { token } = useAuth();
  const [bus, setBus] = useState(route.params.bus);
  const boardingStop = bus.sourceStop || route.params.bus.sourceStop;
  const destinationStop = bus.destinationStop || route.params.bus.destinationStop;
  const boardingTime = bus.boardingTime || route.params.bus.boardingTime;
  const arrivalTime = bus.arrivalTime || route.params.bus.arrivalTime;
  const totalJourneyTime = bus.totalJourneyTime || route.params.bus.totalJourneyTime;
  const intermediateStops = bus.intermediateStops || route.params.bus.intermediateStops || [];
  const hasCoordinates = Number.isFinite(Number(bus.latitude)) && Number.isFinite(Number(bus.longitude));

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const intervalId = setInterval(async () => {
        try {
          const latestBus = await getBus(token, route.params.bus.id);
          if (latestBus) {
            setBus((currentBus) => ({
              ...latestBus,
              sourceStop: currentBus.sourceStop || route.params.bus.sourceStop,
              destinationStop: currentBus.destinationStop || route.params.bus.destinationStop,
              boardingTime: currentBus.boardingTime || route.params.bus.boardingTime,
              arrivalTime: currentBus.arrivalTime || route.params.bus.arrivalTime,
              totalJourneyTime: currentBus.totalJourneyTime || route.params.bus.totalJourneyTime,
              intermediateStops: currentBus.intermediateStops || route.params.bus.intermediateStops
            }));
          }
        } catch (error) {
          // Keep showing the latest known data while polling continues.
        }
      }, 10000);

      return () => clearInterval(intervalId);
    }

    const unsubscribe = subscribeToBus(route.params.bus.id, (updatedBus) => {
      if (updatedBus) {
        setBus((currentBus) => ({
          ...updatedBus,
          sourceStop: currentBus.sourceStop || route.params.bus.sourceStop,
          destinationStop: currentBus.destinationStop || route.params.bus.destinationStop,
          boardingTime: currentBus.boardingTime || route.params.bus.boardingTime,
          arrivalTime: currentBus.arrivalTime || route.params.bus.arrivalTime,
          totalJourneyTime: currentBus.totalJourneyTime || route.params.bus.totalJourneyTime,
          intermediateStops: currentBus.intermediateStops || route.params.bus.intermediateStops
        }));
      }
    });
    return () => unsubscribe();
  }, [route.params.bus.id, token]);

  return (
    <View style={styles.container}>
      {hasCoordinates ? (
        <BusMap bus={bus} style={styles.map} />
      ) : (
        <View style={[styles.map, styles.mapPlaceholder]}>
          <Text style={styles.mapText}>Live map is not available for this bus yet.</Text>
        </View>
      )}
      <ScrollView style={styles.info} contentContainerStyle={styles.infoContent}>
        <Text style={styles.title}>Bus Number: {bus.busNumber || bus.id}</Text>
        <StatusBadge crowd={bus.crowd} />
        <Text style={styles.meta}>Passengers: {bus.passengerCount ?? 0} / 38</Text>
        <Text style={styles.meta}>Route Number: {bus.routeNumber || bus.route || "Not available"}</Text>
        {boardingStop ? <Text style={styles.meta}>Board At: {boardingStop}</Text> : null}
        {boardingTime ? <Text style={styles.meta}>Boarding Time: {boardingTime}</Text> : null}
        {destinationStop ? <Text style={styles.meta}>Get Off At: {destinationStop}</Text> : null}
        {arrivalTime ? <Text style={styles.meta}>Arrival Time: {arrivalTime}</Text> : null}
        {totalJourneyTime ? <Text style={styles.meta}>Journey Time: {totalJourneyTime}</Text> : null}
        <Text style={styles.meta}>From: {bus.from || "Not available"}</Text>
        <Text style={styles.meta}>To: {bus.to || "Not available"}</Text>
        <Text style={styles.sectionTitle}>Stations In Between</Text>
        {intermediateStops.length ? (
          intermediateStops.map((stopName, index) => (
            <Text key={`${stopName}-${index}`} style={styles.stopItem}>
              - {stopName}
            </Text>
          ))
        ) : (
          <Text style={styles.meta}>Direct route between the selected stops.</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 2 },
  mapPlaceholder: { alignItems: "center", justifyContent: "center", backgroundColor: "#DBEAFE" },
  mapText: { fontSize: 16, fontWeight: "600", color: "#1E3A8A", textAlign: "center", paddingHorizontal: 20 },
  info: { flex: 1, backgroundColor: "#FFFFFF" },
  infoContent: { padding: 16, paddingBottom: 28 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 10 },
  meta: { marginTop: 8, color: "#334155" },
  sectionTitle: { marginTop: 18, fontSize: 16, fontWeight: "700", color: "#0F172A" },
  stopItem: { marginTop: 8, color: "#334155" }
});
