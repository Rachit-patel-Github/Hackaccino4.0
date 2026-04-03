import React, { useEffect, useState } from "react";
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import PrimaryButton from "../../components/PrimaryButton";
import StatusBadge from "../../components/StatusBadge";
import StopAutocompleteField from "../../components/StopAutocompleteField";
import { useAuth } from "../../context/AuthContext";
import { getStopSuggestions, searchBuses } from "../../services/busService";

export default function PassengerHomeScreen({ navigation }) {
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
      Alert.alert("Validation", "Please enter both source and destination.");
      return;
    }

    if (sourceValue.toLowerCase() === destinationValue.toLowerCase()) {
      Alert.alert("Validation", "Source and destination should be different.");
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
      <Text style={styles.welcome}>Welcome, {user?.name || "Passenger"}</Text>
      <TouchableOpacity onPress={logout}>
        <Text style={styles.logout}>Logout</Text>
      </TouchableOpacity>
      <FlatList
        ListHeaderComponent={
          <View style={styles.listHeader}>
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
            {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          </View>
        }
        data={buses}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadMatchingBuses(true)} />}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          searched ? (
            <Text style={styles.empty}>No buses were found for this route.</Text>
          ) : (
            <Text style={styles.empty}>Search for a route to see matching buses.</Text>
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate("BusDetails", { bus: item })}>
            <Text style={styles.route}>Bus Number: {item.busNumber || item.id}</Text>
            <Text style={styles.meta}>Route Number: {item.routeNumber || item.route || "Not available"}</Text>
            <Text style={styles.meta}>Board At: {item.sourceStop || source || "Not available"}</Text>
            <Text style={styles.meta}>Boarding Time: {item.boardingTime || "Not available"}</Text>
            <Text style={styles.meta}>Get Off At: {item.destinationStop || destination || "Not available"}</Text>
            <Text style={styles.meta}>Arrival Time: {item.arrivalTime || "Not available"}</Text>
            <Text style={styles.meta}>Journey Time: {item.totalJourneyTime || "Not available"}</Text>
            <Text style={styles.meta}>From: {item.from || "Not available"}</Text>
            <Text style={styles.meta}>To: {item.to || "Not available"}</Text>
            <Text style={styles.meta}>
              Stations In Between: {item.intermediateStops?.length ? item.intermediateStops.join(", ") : "Direct route"}
            </Text>
            <StatusBadge crowd={item.crowd} />
            <Text style={styles.meta}>Passengers: {item.passengerCount ?? 0} / 38</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB", padding: 16 },
  welcome: { fontSize: 24, fontWeight: "700", color: "#0F172A" },
  logout: { color: "#DC2626", textAlign: "right", marginBottom: 10 },
  listHeader: { marginBottom: 12 },
  title: { fontSize: 18, fontWeight: "700", marginBottom: 4, color: "#0F172A" },
  subtitle: { color: "#475569", marginBottom: 10 },
  error: { color: "#B91C1C", marginBottom: 8 },
  empty: { color: "#64748B", textAlign: "center", marginTop: 40 },
  card: { backgroundColor: "#FFFFFF", padding: 14, borderRadius: 12, marginBottom: 12 },
  route: { fontWeight: "700", marginBottom: 8, fontSize: 16 },
  meta: { marginTop: 8, color: "#334155" }
});
