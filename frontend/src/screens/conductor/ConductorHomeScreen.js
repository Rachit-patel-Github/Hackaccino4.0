import React, { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import PrimaryButton from "../../components/PrimaryButton";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { getAssignedBus, updateCrowd } from "../../services/busService";

const SEATING_CAPACITY = 38;

function clampPassengerCount(value) {
  return Math.max(0, Math.min(SEATING_CAPACITY, value));
}

function deriveCrowd(passengerCount) {
  if (passengerCount <= 0) {
    return "EMPTY";
  }
  if (passengerCount >= 26) {
    return "FULL";
  }
  return "MEDIUM";
}

export default function ConductorHomeScreen() {
  const { token, user, logout } = useAuth();
  const [bus, setBus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingDirection, setUpdatingDirection] = useState("");

  const loadAssignedBus = async () => {
    try {
      const data = await getAssignedBus(token);
      const passengerCount = clampPassengerCount(Number(data?.passengerCount) || 0);
      setBus({
        ...data,
        passengerCount,
        crowd: data?.crowd || deriveCrowd(passengerCount)
      });
    } catch (error) {
      setBus(null);
      if (error?.response?.status !== 404) {
        Alert.alert("Info", "Could not load the assigned bus right now.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignedBus();
  }, [token]);

  const onAdjustPassengers = async (delta) => {
    if (!bus) {
      return;
    }

    const currentPassengerCount = clampPassengerCount(Number(bus.passengerCount) || 0);
    const nextPassengerCount = clampPassengerCount(currentPassengerCount + delta);
    if (nextPassengerCount === currentPassengerCount) {
      return;
    }

    setUpdatingDirection(delta > 0 ? "increment" : "decrement");
    try {
      await updateCrowd(token, bus.id, nextPassengerCount, user?.userId);
      setBus((currentBus) => ({
        ...currentBus,
        passengerCount: nextPassengerCount,
        crowd: deriveCrowd(nextPassengerCount)
      }));
    } catch (error) {
      Alert.alert("Update failed", "Could not update passenger count.");
    } finally {
      setUpdatingDirection("");
    }
  };

  const passengerCount = clampPassengerCount(Number(bus?.passengerCount) || 0);

  return (
    <View style={styles.container}>
      <Text style={styles.welcome}>Hello, {user?.name || "Conductor"}</Text>
      <Text style={styles.logout} onPress={logout}>Logout</Text>
      <Text style={styles.title}>Assigned Bus</Text>
      {loading ? (
        <Text style={styles.meta}>Loading your bus...</Text>
      ) : bus ? (
        <View style={styles.card}>
          <Text style={styles.route}>Bus Number: {bus.busNumber || bus.id}</Text>
          <StatusBadge crowd={bus.crowd} />
          <Text style={styles.meta}>Passengers On Board</Text>
          <Text style={styles.capacityCount}>{passengerCount} / {SEATING_CAPACITY}</Text>
          <Text style={styles.capacityHint}>Keep adding or removing passengers until the trip ends.</Text>
          <View style={styles.counterRow}>
            <Pressable
              style={[
                styles.counterButton,
                styles.decreaseButton,
                (passengerCount === 0 || !!updatingDirection) && styles.counterButtonDisabled
              ]}
              onPress={() => onAdjustPassengers(-1)}
              disabled={passengerCount === 0 || !!updatingDirection}
            >
              <Text style={styles.counterSymbol}>-</Text>
              <Text style={styles.counterLabel}>
                {updatingDirection === "decrement" ? "Updating..." : "Remove Passenger"}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.counterButton,
                styles.increaseButton,
                (passengerCount === SEATING_CAPACITY || !!updatingDirection) && styles.counterButtonDisabled
              ]}
              onPress={() => onAdjustPassengers(1)}
              disabled={passengerCount === SEATING_CAPACITY || !!updatingDirection}
            >
              <Text style={styles.counterSymbol}>+</Text>
              <Text style={styles.counterLabel}>
                {updatingDirection === "increment" ? "Updating..." : "Add Passenger"}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.meta}>Route Number: {bus.routeNumber || bus.route || "Not available"}</Text>
          <Text style={styles.meta}>From: {bus.from || "Not available"}</Text>
          <Text style={styles.meta}>To: {bus.to || "Not available"}</Text>
          <PrimaryButton label="Refresh Bus" type="secondary" onPress={loadAssignedBus} disabled={!!updatingDirection} />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.meta}>No bus is assigned yet.</Text>
          <PrimaryButton label="Refresh Bus" type="secondary" onPress={loadAssignedBus} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    padding: 20
  },
  welcome: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0F172A"
  },
  logout: {
    color: "#DC2626",
    textAlign: "right"
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12
  },
  route: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10
  },
  meta: {
    color: "#475569",
    marginBottom: 10
  },
  capacityCount: {
    fontSize: 34,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 2,
    marginBottom: 8
  },
  capacityHint: {
    color: "#64748B",
    marginBottom: 14
  },
  counterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16
  },
  counterButton: {
    width: "48%",
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: "center"
  },
  decreaseButton: {
    backgroundColor: "#E2E8F0"
  },
  increaseButton: {
    backgroundColor: "#DBEAFE"
  },
  counterButtonDisabled: {
    opacity: 0.55
  },
  counterSymbol: {
    fontSize: 30,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4
  },
  counterLabel: {
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center"
  }
});
