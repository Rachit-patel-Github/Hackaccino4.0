import React, { useEffect, useState } from "react";
import { ScrollView, View, Text, StyleSheet } from "react-native";
import BusMap from "../../components/BusMap";
import { useAuth } from "../../context/AuthContext";
import { getBus } from "../../services/busService";
import { isFirebaseConfigured, subscribeToBus } from "../../services/firebase";
import StatusBadge from "../../components/StatusBadge";

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function formatTimestamp(value) {
  if (!value) {
    return "Waiting for conductor live sharing";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }

  return parsed.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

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
  const lastLocationUpdatedAt = bus.lastLocationUpdatedAt || route.params.bus.lastLocationUpdatedAt;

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
      }, 5000);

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
          <Text style={styles.mapText}>Waiting for the conductor to turn on live location sharing.</Text>
        </View>
      )}
      <ScrollView style={styles.info} contentContainerStyle={styles.infoContent}>
        <View style={styles.heroCard}>
          <Text style={styles.eyebrow}>Live Trip View</Text>
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text style={styles.title}>Bus {bus.busNumber || bus.id}</Text>
              <Text style={styles.subtitle}>Route Number: {bus.routeNumber || bus.route || "Not available"}</Text>
            </View>
            <StatusBadge crowd={bus.crowd} />
          </View>
          <DetailRow label="Live Location" value={hasCoordinates ? "Active" : "Pending"} />
          <DetailRow label="Last GPS Update" value={formatTimestamp(lastLocationUpdatedAt)} />
          <DetailRow label="Passengers" value={`${bus.passengerCount ?? 0} / 38`} />
        </View>

        <View style={styles.detailCard}>
          {boardingStop ? <DetailRow label="Board At" value={boardingStop} /> : null}
          {boardingTime ? <DetailRow label="Boarding Time" value={boardingTime} /> : null}
          {destinationStop ? <DetailRow label="Get Off At" value={destinationStop} /> : null}
          {arrivalTime ? <DetailRow label="Arrival Time" value={arrivalTime} /> : null}
          {totalJourneyTime ? <DetailRow label="Journey Time" value={totalJourneyTime} /> : null}
          <DetailRow label="From" value={bus.from || "Not available"} />
          <DetailRow label="To" value={bus.to || "Not available"} />
        </View>

        <View style={styles.detailCard}>
          <Text style={styles.sectionTitle}>Stations In Between</Text>
          {intermediateStops.length ? (
            intermediateStops.map((stopName, index) => (
              <View key={`${stopName}-${index}`} style={styles.stopRow}>
                <View style={styles.stopDot} />
                <Text style={styles.stopItem}>{stopName}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.detailValue}>Direct route between the selected stops.</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617"
  },
  map: {
    flex: 2
  },
  mapPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F172A"
  },
  mapText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#CBD5E1",
    textAlign: "center",
    paddingHorizontal: 20
  },
  info: {
    flex: 1,
    backgroundColor: "#020617"
  },
  infoContent: {
    padding: 18,
    paddingBottom: 32
  },
  heroCard: {
    backgroundColor: "#0F172A",
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#1E293B"
  },
  eyebrow: {
    color: "#38BDF8",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8
  },
  titleCopy: {
    flex: 1,
    marginRight: 12
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 4
  },
  subtitle: {
    color: "#94A3B8",
    lineHeight: 20
  },
  detailCard: {
    backgroundColor: "#111827",
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  detailRow: {
    marginTop: 10
  },
  detailLabel: {
    color: "#64748B",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 2
  },
  detailValue: {
    color: "#E2E8F0",
    lineHeight: 20
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 10
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10
  },
  stopDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22C55E",
    marginRight: 10
  },
  stopItem: {
    color: "#E2E8F0",
    lineHeight: 20
  }
});
