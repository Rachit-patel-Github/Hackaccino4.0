import React, { useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import PrimaryButton from "../../components/PrimaryButton";
import StatusBadge from "../../components/StatusBadge";
import StopAutocompleteField from "../../components/StopAutocompleteField";
import { useAuth } from "../../context/AuthContext";
import { getStopSuggestions, searchBuses } from "../../services/busService";
import { showAlert } from "../../utils/showAlert";

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function PassengerHomeScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const { token, user, logout } = useAuth();
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [sourceSuggestions, setSourceSuggestions] = useState([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState([]);
  const [loadingSourceSuggestions, setLoadingSourceSuggestions] = useState(false);
  const [loadingDestinationSuggestions, setLoadingDestinationSuggestions] = useState(false);
  const [buses, setBuses] = useState([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const statCardLayout = width >= 820 ? styles.statCardThird : width >= 480 ? styles.statCardHalf : styles.statCardFull;

  useEffect(() => {
    let cancelled = false;
    const timeoutId = setTimeout(async () => {
      const query = source.trim();
      if (query.length < 2) {
        setSourceSuggestions([]);
        setLoadingSourceSuggestions(false);
        return;
      }

      setLoadingSourceSuggestions(true);
      try {
        const suggestions = await getStopSuggestions(token, query);
        if (!cancelled) {
          setSourceSuggestions(suggestions);
        }
      } catch (error) {
        if (!cancelled) {
          setSourceSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingSourceSuggestions(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [source, token]);

  useEffect(() => {
    let cancelled = false;
    const timeoutId = setTimeout(async () => {
      const query = destination.trim();
      if (query.length < 2) {
        setDestinationSuggestions([]);
        setLoadingDestinationSuggestions(false);
        return;
      }

      setLoadingDestinationSuggestions(true);
      try {
        const suggestions = await getStopSuggestions(token, query);
        if (!cancelled) {
          setDestinationSuggestions(suggestions);
        }
      } catch (error) {
        if (!cancelled) {
          setDestinationSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingDestinationSuggestions(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [destination, token]);

  const loadMatchingBuses = async (showRefreshing = false) => {
    const sourceValue = source.trim();
    const destinationValue = destination.trim();

    if (!sourceValue || !destinationValue) {
      showAlert("Validation", "Please enter both source and destination.");
      return;
    }

    if (sourceValue.toLowerCase() === destinationValue.toLowerCase()) {
      showAlert("Validation", "Source and destination should be different.");
      return;
    }

    setErrorMessage("");
    setSearched(true);

    if (showRefreshing) {
      setRefreshing(true);
    } else {
      setSearching(true);
    }

    try {
      const busList = await searchBuses(token, sourceValue, destinationValue);
      setBuses(busList);
    } catch (error) {
      setBuses([]);
      setErrorMessage("Could not search buses right now.");
    } finally {
      if (showRefreshing) {
        setRefreshing(false);
      } else {
        setSearching(false);
      }
    }
  };

  const updateSource = (value) => {
    setSource(value);
    setSearched(false);
    setBuses([]);
    setErrorMessage("");
  };

  const updateDestination = (value) => {
    setDestination(value);
    setSearched(false);
    setBuses([]);
    setErrorMessage("");
  };

  return (
    <View style={styles.container}>
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            <View style={styles.heroShell}>
              <View style={styles.heroGlowPrimary} />
              <View style={styles.heroGlowSecondary} />

              <View style={styles.headerRow}>
                <View style={styles.headerCopy}>
                  <Text style={styles.eyebrow}>Passenger Portal</Text>
                  <Text style={styles.welcome}>Welcome, {user?.name || "Passenger"}</Text>
                  <Text style={styles.heroSubtitle}>
                    Search routes, check live crowd levels, and open the full bus view from one familiar dashboard.
                  </Text>
                </View>

                <TouchableOpacity style={styles.logoutButton} onPress={logout} activeOpacity={0.9}>
                  <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.statsRow}>
                <View style={[styles.statCard, statCardLayout]}>
                  <Text style={styles.statValue} numberOfLines={1}>
                    {source.trim() || "--"}
                  </Text>
                  <Text style={styles.statLabel}>Source</Text>
                </View>
                <View style={[styles.statCard, statCardLayout]}>
                  <Text style={styles.statValue} numberOfLines={1}>
                    {destination.trim() || "--"}
                  </Text>
                  <Text style={styles.statLabel}>Destination</Text>
                </View>
                <View style={[styles.statCard, statCardLayout]}>
                  <Text style={styles.statValue}>{searched ? buses.length : "--"}</Text>
                  <Text style={styles.statLabel}>Matches</Text>
                </View>
              </View>
            </View>

            <View style={styles.searchCard}>
              <Text style={styles.title}>Find Your Bus</Text>
              <Text style={styles.subtitle}>
                Enter your source and destination, choose from the suggestions, and then pick a matching bus.
              </Text>
              <StopAutocompleteField
                label="Source"
                value={source}
                placeholder="Type your boarding stop"
                suggestions={sourceSuggestions}
                loading={loadingSourceSuggestions}
                onChangeText={updateSource}
                onSelectSuggestion={(suggestion) => {
                  setSource(suggestion);
                  setSourceSuggestions([]);
                  setSearched(false);
                  setBuses([]);
                  setErrorMessage("");
                }}
              />
              <StopAutocompleteField
                label="Destination"
                value={destination}
                placeholder="Type your destination stop"
                suggestions={destinationSuggestions}
                loading={loadingDestinationSuggestions}
                onChangeText={updateDestination}
                onSelectSuggestion={(suggestion) => {
                  setDestination(suggestion);
                  setDestinationSuggestions([]);
                  setSearched(false);
                  setBuses([]);
                  setErrorMessage("");
                }}
              />
              <PrimaryButton
                label={searching ? "Searching..." : "Search Buses"}
                onPress={() => loadMatchingBuses(false)}
                disabled={searching}
              />
              {errorMessage ? (
                <View style={[styles.noticeBanner, styles.noticeError]}>
                  <Text style={styles.noticeText}>{errorMessage}</Text>
                </View>
              ) : null}
            </View>
          </>
        }
        data={buses}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadMatchingBuses(true)}
            tintColor="#E2E8F0"
            colors={["#38BDF8"]}
            progressBackgroundColor="#0F172A"
          />
        }
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.empty}>
              {searched ? "No buses were found for this route." : "Search for a route to see matching buses."}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.92}
            onPress={() => navigation.navigate("BusDetails", { bus: item })}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderCopy}>
                <Text style={styles.route}>Bus {item.busNumber || item.id}</Text>
                <Text style={styles.routeMeta}>Route Number: {item.routeNumber || item.route || "Not available"}</Text>
              </View>
              <StatusBadge crowd={item.crowd} />
            </View>
            <DetailRow label="Board At" value={item.sourceStop || source || "Not available"} />
            <DetailRow label="Boarding Time" value={item.boardingTime || "Not available"} />
            <DetailRow label="Get Off At" value={item.destinationStop || destination || "Not available"} />
            <DetailRow label="Arrival Time" value={item.arrivalTime || "Not available"} />
            <DetailRow label="Journey Time" value={item.totalJourneyTime || "Not available"} />
            <DetailRow label="From" value={item.from || "Not available"} />
            <DetailRow label="To" value={item.to || "Not available"} />
            <DetailRow
              label="Stations In Between"
              value={item.intermediateStops?.length ? item.intermediateStops.join(", ") : "Direct route"}
            />
            <DetailRow label="Passengers" value={`${item.passengerCount ?? 0} / 38`} />
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617"
  },
  list: {
    flex: 1
  },
  listContent: {
    padding: 18,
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
    bottom: -90,
    left: -36,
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
    marginRight: 14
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
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  statCard: {
    backgroundColor: "rgba(15, 23, 42, 0.86)",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1E293B"
  },
  statCardThird: {
    width: "32%"
  },
  statCardHalf: {
    width: "48.5%",
    marginBottom: 10
  },
  statCardFull: {
    width: "100%",
    marginBottom: 10
  },
  statValue: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 6
  },
  statLabel: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "600"
  },
  searchCard: {
    backgroundColor: "#111827",
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#1F2937",
    shadowColor: "#020617",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 20,
    elevation: 6
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 6,
    color: "#F8FAFC"
  },
  subtitle: {
    color: "#94A3B8",
    marginBottom: 14,
    lineHeight: 20
  },
  noticeBanner: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
    borderWidth: 1
  },
  noticeError: {
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderColor: "rgba(248, 113, 113, 0.28)"
  },
  noticeText: {
    color: "#FECACA",
    fontWeight: "600",
    lineHeight: 20
  },
  emptyCard: {
    backgroundColor: "#111827",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  empty: {
    color: "#94A3B8",
    textAlign: "center",
    lineHeight: 22
  },
  card: {
    backgroundColor: "#111827",
    padding: 16,
    borderRadius: 22,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#1F2937",
    shadowColor: "#020617",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 5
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
    fontWeight: "800",
    marginBottom: 4,
    fontSize: 18,
    color: "#F8FAFC"
  },
  routeMeta: {
    color: "#94A3B8",
    lineHeight: 19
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
  }
});
