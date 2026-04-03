import React, { useEffect, useState } from "react";
import {
  Alert,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import PrimaryButton from "../../components/PrimaryButton";
import StatusBadge from "../../components/StatusBadge";
import TextInputField from "../../components/TextInputField";
import { useAuth } from "../../context/AuthContext";
import {
  addBus,
  assignConductor,
  createConductor,
  deleteBus,
  deleteConductor,
  getBuses,
  getConductors,
  getCrowdLogs
} from "../../services/busService";

function normalizeLookup(value) {
  return value?.trim().toLowerCase() || "";
}

function CollapsibleSection({ title, expanded, onToggle, children }) {
  return (
    <View style={styles.sectionShell}>
      <Pressable style={styles.sectionHeader} onPress={onToggle}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionToggle}>
          <Text style={styles.sectionToggleText}>{expanded ? "-" : "+"}</Text>
        </View>
      </Pressable>
      {expanded ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

export default function AdminHomeScreen() {
  const { width } = useWindowDimensions();
  const { token, user, logout } = useAuth();
  const [buses, setBuses] = useState([]);
  const [conductors, setConductors] = useState([]);
  const [logs, setLogs] = useState([]);
  const [busNumber, setBusNumber] = useState("");
  const [routeNumber, setRouteNumber] = useState("");
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [conductorName, setConductorName] = useState("");
  const [conductorLoginId, setConductorLoginId] = useState("");
  const [conductorPassword, setConductorPassword] = useState("");
  const [lastCreatedConductor, setLastCreatedConductor] = useState(null);
  const [assignmentBusNumber, setAssignmentBusNumber] = useState("");
  const [conductorId, setConductorId] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [creatingConductor, setCreatingConductor] = useState(false);
  const [addingBus, setAddingBus] = useState(false);
  const [assigningConductor, setAssigningConductor] = useState(false);
  const [deletingConductorId, setDeletingConductorId] = useState("");
  const [deletingBusId, setDeletingBusId] = useState("");
  const [confirmingConductorDeleteId, setConfirmingConductorDeleteId] = useState("");
  const [confirmingBusDeleteId, setConfirmingBusDeleteId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [conductorStatus, setConductorStatus] = useState("");
  const [conductorStatusType, setConductorStatusType] = useState("info");
  const [adminStatus, setAdminStatus] = useState("");
  const [adminStatusType, setAdminStatusType] = useState("info");
  const [conductorsExpanded, setConductorsExpanded] = useState(false);
  const [busesExpanded, setBusesExpanded] = useState(false);
  const [logsExpanded, setLogsExpanded] = useState(false);

  const actionCardLayout =
    width >= 1100 ? styles.actionCardWide : width >= 720 ? styles.actionCardMedium : styles.actionCardFull;

  const loadData = async (showRefreshing = false) => {
    if (showRefreshing) {
      setRefreshing(true);
    }

    try {
      const [busData, conductorData, logData] = await Promise.all([
        getBuses(token),
        getConductors(token),
        getCrowdLogs(token)
      ]);
      setBuses(busData);
      setConductors(conductorData);
      setLogs(logData);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage("Could not load admin data right now.");
    } finally {
      if (showRefreshing) {
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    loadData();
    const intervalId = setInterval(() => {
      loadData();
    }, 10000);

    return () => clearInterval(intervalId);
  }, [token]);

  const onCreateConductor = async () => {
    Keyboard.dismiss();

    if (!conductorName || !conductorLoginId || conductorPassword.length < 6) {
      setConductorStatus("Enter conductor name, conductor ID, and a password with at least 6 characters.");
      setConductorStatusType("error");
      Alert.alert("Validation", "Enter conductor name, conductor ID, and a password with at least 6 characters.");
      return;
    }

    setCreatingConductor(true);
    setConductorStatus("Creating conductor login...");
    setConductorStatusType("info");
    try {
      const createdPassword = conductorPassword;
      const response = await createConductor(token, {
        name: conductorName,
        loginId: conductorLoginId,
        password: createdPassword
      });
      setLastCreatedConductor({
        name: conductorName,
        loginId: response.loginId,
        password: createdPassword
      });
      setConductorStatus(`Conductor created: ${response.loginId}`);
      setConductorStatusType("success");
      Alert.alert(
        "Conductor created",
        `Conductor ID: ${response.loginId}\nPassword: ${createdPassword}`
      );
      setConductorName("");
      setConductorLoginId("");
      setConductorPassword("");
      setConductorId(response.loginId);
      setConductorsExpanded(true);
      await loadData();
    } catch (error) {
      const backendMessage = error?.response?.data?.error;
      setConductorStatus(backendMessage || "Could not create conductor login.");
      setConductorStatusType("error");
      Alert.alert("Create conductor failed", backendMessage || "Could not create conductor login.");
    } finally {
      setCreatingConductor(false);
    }
  };

  const onAddBus = async () => {
    Keyboard.dismiss();

    if (!busNumber || !routeNumber || !fromLocation || !toLocation) {
      setAdminStatus("Enter bus number, route number, from, and to.");
      setAdminStatusType("error");
      return;
    }

    setAddingBus(true);
    setAdminStatus("Creating bus...");
    setAdminStatusType("info");
    try {
      await addBus(token, {
        busNumber: busNumber.trim(),
        routeNumber: routeNumber.trim(),
        from: fromLocation.trim(),
        to: toLocation.trim()
      });
      setAdminStatus(`Bus created: ${busNumber.trim()}`);
      setAdminStatusType("success");
      setBusNumber("");
      setRouteNumber("");
      setFromLocation("");
      setToLocation("");
      setBusesExpanded(true);
      await loadData();
    } catch (error) {
      const backendMessage = error?.response?.data?.error;
      setAdminStatus(backendMessage || "Could not add the bus.");
      setAdminStatusType("error");
    } finally {
      setAddingBus(false);
    }
  };

  const onAssignConductor = async () => {
    const matchedBus = buses.find(
      (bus) => normalizeLookup(bus.busNumber || bus.id) === normalizeLookup(assignmentBusNumber)
    );

    if (!assignmentBusNumber || !conductorId) {
      setAdminStatus("Enter both bus number and conductor ID.");
      setAdminStatusType("error");
      return;
    }

    if (!matchedBus) {
      setAdminStatus("No bus was found with that bus number.");
      setAdminStatusType("error");
      return;
    }

    setAssigningConductor(true);
    setAdminStatus(`Assigning conductor ${conductorId.trim()} to bus ${matchedBus.busNumber || matchedBus.id}...`);
    setAdminStatusType("info");
    try {
      await assignConductor(token, matchedBus.id, conductorId.trim());
      setAdminStatus(`Conductor ${conductorId.trim()} assigned to bus ${matchedBus.busNumber || matchedBus.id}.`);
      setAdminStatusType("success");
      setAssignmentBusNumber("");
      setConductorId("");
      setBusesExpanded(true);
      await loadData();
    } catch (error) {
      setAdminStatus("Could not assign conductor.");
      setAdminStatusType("error");
    } finally {
      setAssigningConductor(false);
    }
  };

  const runDeleteConductor = async (conductor) => {
    setDeletingConductorId(String(conductor.userId));
    setAdminStatus(`Deleting conductor ${conductor.loginId}...`);
    setAdminStatusType("info");
    try {
      await deleteConductor(token, conductor.userId);
      if (conductorId === conductor.loginId) {
        setConductorId("");
      }
      if (lastCreatedConductor?.loginId === conductor.loginId) {
        setLastCreatedConductor(null);
      }
      setConfirmingConductorDeleteId("");
      setAdminStatus(`Conductor deleted: ${conductor.loginId}`);
      setAdminStatusType("success");
      await loadData();
    } catch (error) {
      setAdminStatus("Could not delete this conductor.");
      setAdminStatusType("error");
    } finally {
      setDeletingConductorId("");
    }
  };

  const onDeleteConductor = (conductor) => {
    if (confirmingConductorDeleteId === String(conductor.userId)) {
      runDeleteConductor(conductor);
      return;
    }

    setConfirmingConductorDeleteId(String(conductor.userId));
    setConfirmingBusDeleteId("");
    setAdminStatus(`Tap confirm delete to remove conductor ${conductor.loginId}. This also clears bus assignments for that conductor.`);
    setAdminStatusType("error");
  };

  const runDeleteBus = async (bus) => {
    const visibleBusNumber = bus.busNumber || bus.id;
    setDeletingBusId(bus.id);
    setAdminStatus(`Deleting bus ${visibleBusNumber}...`);
    setAdminStatusType("info");
    try {
      await deleteBus(token, bus.id);
      if (normalizeLookup(assignmentBusNumber) === normalizeLookup(visibleBusNumber)) {
        setAssignmentBusNumber("");
      }
      setConfirmingBusDeleteId("");
      setAdminStatus(`Bus deleted: ${visibleBusNumber}`);
      setAdminStatusType("success");
      await loadData();
    } catch (error) {
      setAdminStatus("Could not delete this bus.");
      setAdminStatusType("error");
    } finally {
      setDeletingBusId("");
    }
  };

  const onDeleteBus = (bus) => {
    const visibleBusNumber = bus.busNumber || bus.id;
    if (confirmingBusDeleteId === bus.id) {
      runDeleteBus(bus);
      return;
    }

    setConfirmingBusDeleteId(bus.id);
    setConfirmingConductorDeleteId("");
    setAdminStatus(`Tap confirm delete to remove bus ${visibleBusNumber} from the tracker.`);
    setAdminStatusType("error");
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      keyboardShouldPersistTaps="always"
      keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />}
    >
      <View style={styles.headerRow}>
        <Text style={styles.welcome}>Hello, {user?.name || "Admin"}</Text>
        <Text style={styles.logout} onPress={logout}>Logout</Text>
      </View>

      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <View style={styles.actionsRow}>
        <View style={[styles.actionCard, actionCardLayout]}>
          <Text style={styles.actionTitle}>Create Conductor Login</Text>
          <TextInputField label="Conductor Name" value={conductorName} onChangeText={setConductorName} />
          <TextInputField label="Conductor ID" value={conductorLoginId} onChangeText={setConductorLoginId} />
          <TextInputField
            label="Conductor Password"
            value={conductorPassword}
            onChangeText={setConductorPassword}
            secureTextEntry
          />
          <PrimaryButton
            label={creatingConductor ? "Creating..." : "Create Conductor"}
            onPress={onCreateConductor}
            disabled={creatingConductor}
          />
          {conductorStatus ? (
            <Text
              style={[
                styles.status,
                conductorStatusType === "error" ? styles.statusError : styles.statusSuccess,
                conductorStatusType === "info" ? styles.statusInfo : null
              ]}
            >
              {conductorStatus}
            </Text>
          ) : null}
          {lastCreatedConductor ? (
            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>Latest Conductor Login</Text>
              <Text style={styles.meta}>Name: {lastCreatedConductor.name}</Text>
              <Text style={styles.meta}>Conductor ID: {lastCreatedConductor.loginId}</Text>
              <Text style={styles.meta}>Password: {lastCreatedConductor.password}</Text>
              <Text style={styles.meta}>This password is only visible here right after creation.</Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.actionCard, actionCardLayout]}>
          <Text style={styles.actionTitle}>Add New Bus</Text>
          <TextInputField label="Bus Number" value={busNumber} onChangeText={setBusNumber} />
          <TextInputField label="Route Number" value={routeNumber} onChangeText={setRouteNumber} />
          <TextInputField label="From" value={fromLocation} onChangeText={setFromLocation} />
          <TextInputField label="To" value={toLocation} onChangeText={setToLocation} />
          <PrimaryButton label={addingBus ? "Saving..." : "Add Bus"} onPress={onAddBus} disabled={addingBus} />
        </View>

        <View style={[styles.actionCard, actionCardLayout]}>
          <Text style={styles.actionTitle}>Assign Conductor</Text>
          <TextInputField label="Bus Number" value={assignmentBusNumber} onChangeText={setAssignmentBusNumber} />
          <TextInputField label="Conductor ID" value={conductorId} onChangeText={setConductorId} />
          <PrimaryButton
            label={assigningConductor ? "Saving..." : "Assign"}
            onPress={onAssignConductor}
            disabled={assigningConductor}
          />
          <PrimaryButton
            label="Refresh Dashboard"
            type="secondary"
            onPress={() => loadData(true)}
            disabled={creatingConductor || addingBus || assigningConductor || !!deletingConductorId || !!deletingBusId}
          />
        </View>
      </View>

      {adminStatus ? (
        <View style={styles.statusCard}>
          <Text
            style={[
              styles.status,
              adminStatusType === "error" ? styles.statusError : styles.statusSuccess,
              adminStatusType === "info" ? styles.statusInfo : null
            ]}
          >
            {adminStatus}
          </Text>
        </View>
      ) : null}

      <CollapsibleSection
        title={`Conductors (${conductors.length})`}
        expanded={conductorsExpanded}
        onToggle={() => setConductorsExpanded((current) => !current)}
      >
        {conductors.length === 0 ? <Text style={styles.meta}>No conductors created yet.</Text> : null}
        {conductors.map((conductor) => (
          <View key={conductor.userId} style={styles.card}>
            <Text style={styles.cardTitle}>{conductor.name}</Text>
            <Text style={styles.meta}>Conductor ID: {conductor.loginId}</Text>
            <Text style={styles.meta}>Password: set during creation</Text>
            <Text style={styles.meta}>Use this same ID for conductor sign-in and bus assignment.</Text>
            <PrimaryButton
              label={
                deletingConductorId === String(conductor.userId)
                  ? "Deleting..."
                  : confirmingConductorDeleteId === String(conductor.userId)
                    ? "Confirm Delete"
                    : "Delete Conductor"
              }
              type="danger"
              onPress={() => onDeleteConductor(conductor)}
              disabled={deletingConductorId === String(conductor.userId)}
            />
            {confirmingConductorDeleteId === String(conductor.userId) ? (
              <>
                <Text style={[styles.meta, styles.confirmText]}>
                  Tap confirm delete to remove this conductor and clear their bus assignments.
                </Text>
                <PrimaryButton
                  label="Cancel"
                  type="secondary"
                  onPress={() => {
                    setConfirmingConductorDeleteId("");
                    setAdminStatus("");
                  }}
                  disabled={deletingConductorId === String(conductor.userId)}
                />
              </>
            ) : null}
          </View>
        ))}
      </CollapsibleSection>

      <CollapsibleSection
        title={`All Buses (${buses.length})`}
        expanded={busesExpanded}
        onToggle={() => setBusesExpanded((current) => !current)}
      >
        {buses.length === 0 ? <Text style={styles.meta}>No buses added yet.</Text> : null}
        {buses.map((bus) => (
          <View key={bus.id} style={styles.card}>
            <Text style={styles.cardTitle}>Bus Number: {bus.busNumber || bus.id}</Text>
            <Text style={styles.meta}>Route Number: {bus.routeNumber || bus.route || "Not available"}</Text>
            <Text style={styles.meta}>From: {bus.from || "Not available"}</Text>
            <Text style={styles.meta}>To: {bus.to || "Not available"}</Text>
            <StatusBadge crowd={bus.crowd} />
            <Text style={styles.meta}>Passengers: {bus.passengerCount ?? 0} / 38</Text>
            <Text style={styles.meta}>Conductor: {bus.conductorId || "N/A"}</Text>
            <PrimaryButton
              label={
                deletingBusId === bus.id
                  ? "Deleting..."
                  : confirmingBusDeleteId === bus.id
                    ? "Confirm Delete"
                    : "Delete Bus"
              }
              type="danger"
              onPress={() => onDeleteBus(bus)}
              disabled={deletingBusId === bus.id}
            />
            {confirmingBusDeleteId === bus.id ? (
              <>
                <Text style={[styles.meta, styles.confirmText]}>
                  Tap confirm delete to remove this bus from the tracker.
                </Text>
                <PrimaryButton
                  label="Cancel"
                  type="secondary"
                  onPress={() => {
                    setConfirmingBusDeleteId("");
                    setAdminStatus("");
                  }}
                  disabled={deletingBusId === bus.id}
                />
              </>
            ) : null}
          </View>
        ))}
      </CollapsibleSection>

      <CollapsibleSection
        title={`Crowd Logs (${logs.length})`}
        expanded={logsExpanded}
        onToggle={() => setLogsExpanded((current) => !current)}
      >
        {logs.length === 0 ? <Text style={styles.meta}>No crowd logs yet.</Text> : null}
        {logs.map((item, index) => (
          <View key={item.id || `${item.busId || item.busNumber}-${item.timestamp}-${index}`} style={styles.logCard}>
            <Text style={styles.meta}>Bus Number: {item.busNumber || item.busId}</Text>
            <Text style={styles.meta}>Route Number: {item.routeNumber || "Not available"}</Text>
            <Text style={styles.meta}>From: {item.from || "Not available"}</Text>
            <Text style={styles.meta}>To: {item.to || "Not available"}</Text>
            <Text style={styles.meta}>Crowd: {item.crowdLevel}</Text>
            <Text style={styles.meta}>Passengers: {item.passengerCount ?? 0} / 38</Text>
            <Text style={styles.meta}>Time: {item.timestamp}</Text>
          </View>
        ))}
      </CollapsibleSection>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB"
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 28
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10
  },
  welcome: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0F172A",
    flex: 1,
    marginRight: 12
  },
  logout: {
    color: "#DC2626",
    fontWeight: "600"
  },
  error: {
    color: "#B91C1C",
    marginBottom: 6
  },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 6
  },
  actionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3
  },
  actionCardWide: {
    width: "32%"
  },
  actionCardMedium: {
    width: "48.5%"
  },
  actionCardFull: {
    width: "100%"
  },
  actionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 10
  },
  infoCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0"
  },
  infoCardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 4
  },
  statusCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12
  },
  status: {
    fontWeight: "600"
  },
  statusInfo: {
    color: "#1D4ED8"
  },
  statusSuccess: {
    color: "#15803D"
  },
  statusError: {
    color: "#B91C1C"
  },
  sectionShell: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    marginTop: 14,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A"
  },
  sectionToggle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DBEAFE"
  },
  sectionToggleText: {
    color: "#1D4ED8",
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 22
  },
  sectionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16
  },
  card: {
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0"
  },
  logCard: {
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0"
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 8,
    color: "#0F172A"
  },
  meta: {
    color: "#475569",
    marginTop: 4
  },
  confirmText: {
    color: "#B91C1C",
    fontWeight: "600"
  }
});
