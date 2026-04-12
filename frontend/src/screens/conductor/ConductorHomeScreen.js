import * as Location from "expo-location";
import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import BusMap from "../../components/BusMap";
import PrimaryButton from "../../components/PrimaryButton";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { API_BASE_URL } from "../../services/api";
import { getAssignedBus, updateBusLocation, updateCrowd } from "../../services/busService";
import { showAlert } from "../../utils/showAlert";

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

function formatTimestamp(value) {
  if (!value) {
    return "Not shared yet";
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

function describeLocationError(error) {
  const backendMessage = error?.response?.data?.message;
  if (backendMessage) {
    return backendMessage;
  }

  if (error?.request && !error?.response) {
    return `Location was available, but this device could not reach the backend at ${API_BASE_URL}. Open Expo Go on the same Wi-Fi as your computer and keep the backend running there.`;
  }

  if (typeof error?.message === "string" && error.message.trim()) {
    return error.message.trim();
  }

  return "Could not start live location sharing on this device.";
}

function StatusBanner({ message, tone }) {
  if (!message) {
    return null;
  }

  return (
    <View
      style={[
        styles.statusBanner,
        tone === "success"
          ? styles.statusBannerSuccess
          : tone === "error"
            ? styles.statusBannerError
            : styles.statusBannerInfo
      ]}
    >
      <Text style={styles.statusBannerText}>{message}</Text>
    </View>
  );
}

export default function ConductorHomeScreen() {
  const { width } = useWindowDimensions();
  const { token, user, logout } = useAuth();
  const [bus, setBus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingDirection, setUpdatingDirection] = useState("");
  const [sharingLocation, setSharingLocation] = useState(false);
  const [startingLocation, setStartingLocation] = useState(false);
  const [locationPermissionStatus, setLocationPermissionStatus] = useState("Unknown");
  const [locationStatus, setLocationStatus] = useState("Turn on sharing to send your bus location to passengers.");
  const [locationStatusTone, setLocationStatusTone] = useState("info");
  const heroStatLayout = width >= 820 ? styles.heroStatThird : width >= 480 ? styles.heroStatHalf : styles.heroStatFull;
  const watchSubscriptionRef = useRef(null);
  const busIdRef = useRef("");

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
        showAlert("Info", "Could not load the assigned bus right now.");
      }
    } finally {
      setLoading(false);
    }
  };

  const stopLocationSharing = (message = "Location sharing paused.") => {
    const currentSubscription = watchSubscriptionRef.current;
    if (currentSubscription) {
      currentSubscription.remove();
      watchSubscriptionRef.current = null;
    }

    setSharingLocation(false);
    setLocationStatus(message);
    setLocationStatusTone("info");
  };

  const publishLocation = async (coords, successMessage) => {
    const activeBusId = busIdRef.current;
    if (!activeBusId) {
      return;
    }

    await updateBusLocation(token, activeBusId, coords.latitude, coords.longitude);
    const updatedAt = new Date().toISOString();

    setBus((currentBus) =>
      currentBus
        ? {
            ...currentBus,
            latitude: coords.latitude,
            longitude: coords.longitude,
            lastLocationUpdatedAt: updatedAt
          }
        : currentBus
    );

    if (successMessage) {
      setLocationStatus(successMessage);
      setLocationStatusTone("success");
    }
  };

  useEffect(() => {
    loadAssignedBus();
  }, [token]);

  useEffect(() => {
    busIdRef.current = bus?.id || "";
  }, [bus?.id]);

  useEffect(() => {
    return () => {
      const currentSubscription = watchSubscriptionRef.current;
      if (currentSubscription) {
        currentSubscription.remove();
        watchSubscriptionRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!bus && sharingLocation) {
      stopLocationSharing("Location sharing stopped because no bus is assigned right now.");
    }
  }, [bus, sharingLocation]);

  const onStartLocationSharing = async () => {
    if (!bus) {
      setLocationStatus("Assign this conductor to a bus before sharing live location.");
      setLocationStatusTone("error");
      return;
    }

    setStartingLocation(true);
    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setLocationStatus("Enable device location services to share your live position.");
        setLocationStatusTone("error");
        return;
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      const permissionLabel = permission.status === "granted" ? "Granted" : "Denied";
      setLocationPermissionStatus(permissionLabel);

      if (permission.status !== "granted") {
        setLocationStatus("Location permission is required to share the bus position with passengers.");
        setLocationStatusTone("error");
        return;
      }

      const currentPosition = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });
      await publishLocation(currentPosition.coords, "Sharing live location with passengers.");

      const currentSubscription = watchSubscriptionRef.current;
      if (currentSubscription) {
        currentSubscription.remove();
      }

      watchSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 15,
          timeInterval: 5000
        },
        async (position) => {
          try {
            await publishLocation(position.coords);
          } catch (error) {
            setLocationStatus(describeLocationError(error));
            setLocationStatusTone("error");
          }
        }
      );

      setSharingLocation(true);
    } catch (error) {
      setLocationStatus(describeLocationError(error));
      setLocationStatusTone("error");
    } finally {
      setStartingLocation(false);
    }
  };

  const onStopLocationSharing = () => {
    stopLocationSharing("Location sharing paused. Passengers will see your last shared point.");
  };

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
      showAlert("Update failed", "Could not update passenger count.");
    } finally {
      setUpdatingDirection("");
    }
  };

  const passengerCount = clampPassengerCount(Number(bus?.passengerCount) || 0);
  const hasCoordinates = Number.isFinite(Number(bus?.latitude)) && Number.isFinite(Number(bus?.longitude));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.heroShell}>
        <View style={styles.heroGlowPrimary} />
        <View style={styles.heroGlowSecondary} />

        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>Conductor Panel</Text>
            <Text style={styles.welcome}>Hello, {user?.name || "Conductor"}</Text>
            <Text style={styles.heroSubtitle}>
              Update crowd levels and share your live GPS position so passengers can track the exact bus location.
            </Text>
          </View>
          <Pressable style={styles.logoutButton} onPress={logout}>
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </View>

        <View style={styles.heroStats}>
          <View style={[styles.heroStatCard, heroStatLayout]}>
            <Text style={styles.heroStatValue} numberOfLines={1}>
              {bus?.busNumber || "--"}
            </Text>
            <Text style={styles.heroStatLabel}>Assigned Bus</Text>
          </View>
          <View style={[styles.heroStatCard, heroStatLayout]}>
            <Text style={styles.heroStatValue}>{loading ? "--" : passengerCount}</Text>
            <Text style={styles.heroStatLabel}>Passengers</Text>
          </View>
          <View style={[styles.heroStatCard, heroStatLayout]}>
            <Text style={styles.heroStatValue} numberOfLines={1}>
              {sharingLocation ? "LIVE" : "OFF"}
            </Text>
            <Text style={styles.heroStatLabel}>Location Share</Text>
          </View>
        </View>
      </View>

      <StatusBanner message={locationStatus} tone={locationStatusTone} />

      <Text style={styles.title}>Assigned Bus</Text>
      {loading ? (
        <View style={styles.stateCard}>
          <Text style={styles.meta}>Loading your bus...</Text>
        </View>
      ) : bus ? (
        <View style={styles.card}>
          {hasCoordinates ? (
            <BusMap bus={bus} style={styles.map} />
          ) : (
            <View style={[styles.map, styles.mapPlaceholder]}>
              <Text style={styles.mapPlaceholderText}>
                Start live location sharing to place this bus on the passenger map.
              </Text>
            </View>
          )}

          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderCopy}>
              <Text style={styles.route}>Bus {bus.busNumber || bus.id}</Text>
              <Text style={styles.routeMeta}>Route Number: {bus.routeNumber || bus.route || "Not available"}</Text>
            </View>
            <StatusBadge crowd={bus.crowd} />
          </View>

          <View style={styles.locationSummaryCard}>
            <Text style={styles.detailLabel}>Live Sharing</Text>
            <Text style={styles.detailValue}>{sharingLocation ? "Active" : "Stopped"}</Text>
            <Text style={styles.detailLabel}>Permission</Text>
            <Text style={styles.detailValue}>{locationPermissionStatus}</Text>
            <Text style={styles.detailLabel}>Last GPS Update</Text>
            <Text style={styles.detailValue}>{formatTimestamp(bus.lastLocationUpdatedAt)}</Text>
          </View>

          <PrimaryButton
            label={startingLocation ? "Starting GPS..." : sharingLocation ? "Restart Live Sharing" : "Start Live Sharing"}
            onPress={onStartLocationSharing}
            disabled={startingLocation}
          />
          <PrimaryButton
            label="Stop Sharing Location"
            type="secondary"
            onPress={onStopLocationSharing}
            disabled={!sharingLocation && !startingLocation}
          />

          <Text style={styles.capacityLabel}>Passengers On Board</Text>
          <Text style={styles.capacityCount}>{passengerCount} / {SEATING_CAPACITY}</Text>
          <Text style={styles.capacityHint}>Keep the location and passenger count updated throughout the trip.</Text>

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

          <View style={styles.detailCard}>
            <Text style={styles.detailLabel}>Route Number</Text>
            <Text style={styles.detailValue}>{bus.routeNumber || bus.route || "Not available"}</Text>
            <Text style={styles.detailLabel}>From</Text>
            <Text style={styles.detailValue}>{bus.from || "Not available"}</Text>
            <Text style={styles.detailLabel}>To</Text>
            <Text style={styles.detailValue}>{bus.to || "Not available"}</Text>
          </View>

          <PrimaryButton label="Refresh Bus" type="secondary" onPress={loadAssignedBus} disabled={!!updatingDirection || startingLocation} />
        </View>
      ) : (
        <View style={styles.stateCard}>
          <Text style={styles.meta}>No bus is assigned yet.</Text>
          <PrimaryButton label="Refresh Bus" type="secondary" onPress={loadAssignedBus} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617"
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 36
  },
  heroShell: {
    backgroundColor: "#0F172A",
    borderRadius: 28,
    padding: 22,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#1E293B",
    overflow: "hidden",
    shadowColor: "#020617",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 8
  },
  heroGlowPrimary: {
    position: "absolute",
    top: -72,
    right: -18,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#0EA5E9",
    opacity: 0.14
  },
  heroGlowSecondary: {
    position: "absolute",
    bottom: -86,
    left: -30,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: "#22C55E",
    opacity: 0.12
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18
  },
  headerCopy: {
    flex: 1,
    marginRight: 16
  },
  eyebrow: {
    color: "#38BDF8",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 8
  },
  welcome: {
    fontSize: 30,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 8
  },
  heroSubtitle: {
    color: "#CBD5E1",
    fontSize: 15,
    lineHeight: 22
  },
  logoutButton: {
    backgroundColor: "#B91C1C",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#F87171"
  },
  logoutText: {
    color: "#FFFFFF",
    fontWeight: "700"
  },
  heroStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  heroStatCard: {
    backgroundColor: "rgba(15, 23, 42, 0.86)",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1E293B"
  },
  heroStatThird: {
    width: "32%"
  },
  heroStatHalf: {
    width: "48.5%",
    marginBottom: 10
  },
  heroStatFull: {
    width: "100%",
    marginBottom: 10
  },
  heroStatValue: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 6
  },
  heroStatLabel: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "600"
  },
  statusBanner: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    borderWidth: 1
  },
  statusBannerInfo: {
    backgroundColor: "rgba(14, 165, 233, 0.12)",
    borderColor: "rgba(56, 189, 248, 0.3)"
  },
  statusBannerSuccess: {
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderColor: "rgba(74, 222, 128, 0.3)"
  },
  statusBannerError: {
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderColor: "rgba(248, 113, 113, 0.3)"
  },
  statusBannerText: {
    color: "#E2E8F0",
    fontWeight: "700",
    lineHeight: 20
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 12,
    color: "#F8FAFC"
  },
  card: {
    backgroundColor: "#111827",
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#1F2937",
    shadowColor: "#020617",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 20,
    elevation: 6
  },
  map: {
    height: 260,
    borderRadius: 22,
    marginBottom: 16
  },
  mapPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0B1120",
    borderWidth: 1,
    borderColor: "#1E293B"
  },
  mapPlaceholderText: {
    color: "#CBD5E1",
    textAlign: "center",
    fontWeight: "600",
    lineHeight: 21,
    paddingHorizontal: 20
  },
  stateCard: {
    backgroundColor: "#111827",
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10
  },
  cardHeaderCopy: {
    flex: 1,
    marginRight: 12
  },
  route: {
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 4,
    color: "#F8FAFC"
  },
  routeMeta: {
    color: "#94A3B8",
    lineHeight: 20
  },
  meta: {
    color: "#CBD5E1",
    marginBottom: 10
  },
  locationSummaryCard: {
    backgroundColor: "#0B1120",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1E293B",
    marginBottom: 4
  },
  capacityLabel: {
    color: "#64748B",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 4
  },
  capacityCount: {
    fontSize: 34,
    fontWeight: "800",
    color: "#F8FAFC",
    marginTop: 2,
    marginBottom: 8
  },
  capacityHint: {
    color: "#94A3B8",
    marginBottom: 14,
    lineHeight: 20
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
    alignItems: "center",
    borderWidth: 1
  },
  decreaseButton: {
    backgroundColor: "#1E293B",
    borderColor: "#334155"
  },
  increaseButton: {
    backgroundColor: "#14532D",
    borderColor: "#22C55E"
  },
  counterButtonDisabled: {
    opacity: 0.55
  },
  counterSymbol: {
    fontSize: 30,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 4
  },
  counterLabel: {
    fontWeight: "700",
    color: "#F8FAFC",
    textAlign: "center"
  },
  detailCard: {
    backgroundColor: "#0B1120",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1E293B",
    marginBottom: 4
  },
  detailLabel: {
    color: "#64748B",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 8,
    marginBottom: 2
  },
  detailValue: {
    color: "#E2E8F0",
    lineHeight: 20
  }
});
