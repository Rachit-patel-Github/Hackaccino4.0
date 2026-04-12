import React, { useEffect, useState } from "react";
import {
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions
} from "react-native";
import StatusBadge from "../../components/StatusBadge";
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
import { showAlert } from "../../utils/showAlert";

function normalizeLookup(value) {
  return value?.trim().toLowerCase() || "";
}

function DashboardButton({ label, onPress, variant = "primary", disabled = false }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.dashboardButton,
        variant === "secondary" ? styles.dashboardButtonSecondary : null,
        variant === "danger" ? styles.dashboardButtonDanger : null,
        pressed && !disabled ? styles.dashboardButtonPressed : null,
        disabled ? styles.dashboardButtonDisabled : null
      ]}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
    >
      <Text style={styles.dashboardButtonText}>{label}</Text>
    </Pressable>
  );
}

function DashboardField({ label, value, onChangeText, secureTextEntry = false }) {
  return (
    <View style={styles.fieldShell}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.fieldInput}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        placeholder={`Enter ${label}`}
        placeholderTextColor="#94A3B8"
      />
    </View>
  );
}

function StatCard({ label, value, accent, layoutStyle }) {
  return (
    <View style={[styles.statCard, layoutStyle]}>
      <View style={[styles.statAccent, { backgroundColor: accent }]} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function CollapsibleSection({ title, expanded, onToggle, children }) {
  return (
    <View style={styles.sectionShell}>
      <Pressable style={styles.sectionHeader} onPress={onToggle}>
        <View style={styles.sectionHeaderCopy}>
          <Text style={styles.sectionEyebrow}>Dashboard Section</Text>
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <View style={[styles.sectionToggle, expanded ? styles.sectionToggleOpen : null]}>
          <Text style={styles.sectionToggleText}>{expanded ? "Hide" : "Open"}</Text>
        </View>
      </Pressable>
      {expanded ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

function StatusMessage({ message, type }) {
  if (!message) {
    return null;
  }

  return (
    <View
      style={[
        styles.noticeBanner,
        type === "error" ? styles.noticeError : null,
        type === "success" ? styles.noticeSuccess : null,
        type === "info" ? styles.noticeInfo : null
      ]}
    >
      <Text style={styles.noticeText}>{message}</Text>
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
  const statCardLayout = width >= 900 ? styles.statCardThird : width >= 560 ? styles.statCardHalf : styles.statCardFull;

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
      showAlert("Validation", "Enter conductor name, conductor ID, and a password with at least 6 characters.");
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
      showAlert(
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
      showAlert("Create conductor failed", backendMessage || "Could not create conductor login.");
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
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          tintColor="#E2E8F0"
          colors={["#38BDF8"]}
          progressBackgroundColor="#0F172A"
        />
      }
    >
      <View style={styles.heroShell}>
        <View style={styles.heroGlowPrimary} />
        <View style={styles.heroGlowSecondary} />

        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>Smart Admin</Text>
            <Text style={styles.welcome}>Hello, {user?.name || "Admin"}</Text>
            <Text style={styles.heroSubtitle}>
              Manage buses, conductor accounts, and live crowd updates from one command center.
            </Text>
          </View>

          <Pressable style={({ pressed }) => [styles.logoutButton, pressed ? styles.dashboardButtonPressed : null]} onPress={logout}>
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </View>

        {errorMessage ? (
          <View style={[styles.noticeBanner, styles.noticeError, styles.heroNotice]}>
            <Text style={styles.noticeText}>{errorMessage}</Text>
          </View>
        ) : null}

        <View style={styles.statsRow}>
          <StatCard label="Buses" value={buses.length} accent="#22C55E" layoutStyle={statCardLayout} />
          <StatCard label="Conductors" value={conductors.length} accent="#38BDF8" layoutStyle={statCardLayout} />
          <StatCard label="Crowd Logs" value={logs.length} accent="#F97316" layoutStyle={statCardLayout} />
        </View>
      </View>

      <View style={styles.actionsRow}>
        <View style={[styles.actionCard, actionCardLayout]}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardAccent, { backgroundColor: "#38BDF8" }]} />
            <View style={styles.cardHeaderCopy}>
              <Text style={styles.actionTitle}>Create Conductor Login</Text>
              <Text style={styles.actionSubtitle}>Set up new access credentials for a conductor account.</Text>
            </View>
          </View>
          <DashboardField label="Conductor Name" value={conductorName} onChangeText={setConductorName} />
          <DashboardField label="Conductor ID" value={conductorLoginId} onChangeText={setConductorLoginId} />
          <DashboardField
            label="Conductor Password"
            value={conductorPassword}
            onChangeText={setConductorPassword}
            secureTextEntry
          />
          <DashboardButton
            label={creatingConductor ? "Creating..." : "Create Conductor"}
            onPress={onCreateConductor}
            disabled={creatingConductor}
          />
          <StatusMessage message={conductorStatus} type={conductorStatusType} />
          {lastCreatedConductor ? (
            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>Latest Conductor Login</Text>
              <DetailRow label="Name" value={lastCreatedConductor.name} />
              <DetailRow label="Conductor ID" value={lastCreatedConductor.loginId} />
              <DetailRow label="Password" value={lastCreatedConductor.password} />
              <Text style={styles.infoNote}>This password is only shown here immediately after creation.</Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.actionCard, actionCardLayout]}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardAccent, { backgroundColor: "#22C55E" }]} />
            <View style={styles.cardHeaderCopy}>
              <Text style={styles.actionTitle}>Add New Bus</Text>
              <Text style={styles.actionSubtitle}>Register a bus and route so it appears on the tracker.</Text>
            </View>
          </View>
          <DashboardField label="Bus Number" value={busNumber} onChangeText={setBusNumber} />
          <DashboardField label="Route Number" value={routeNumber} onChangeText={setRouteNumber} />
          <DashboardField label="From" value={fromLocation} onChangeText={setFromLocation} />
          <DashboardField label="To" value={toLocation} onChangeText={setToLocation} />
          <DashboardButton label={addingBus ? "Saving..." : "Add Bus"} onPress={onAddBus} disabled={addingBus} />
        </View>

        <View style={[styles.actionCard, actionCardLayout]}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardAccent, { backgroundColor: "#F97316" }]} />
            <View style={styles.cardHeaderCopy}>
              <Text style={styles.actionTitle}>Assign Conductor</Text>
              <Text style={styles.actionSubtitle}>Map a conductor ID to a bus already present in the system.</Text>
            </View>
          </View>
          <DashboardField label="Bus Number" value={assignmentBusNumber} onChangeText={setAssignmentBusNumber} />
          <DashboardField label="Conductor ID" value={conductorId} onChangeText={setConductorId} />
          <DashboardButton
            label={assigningConductor ? "Saving..." : "Assign"}
            onPress={onAssignConductor}
            disabled={assigningConductor}
          />
          <DashboardButton
            label="Refresh Dashboard"
            variant="secondary"
            onPress={() => loadData(true)}
            disabled={creatingConductor || addingBus || assigningConductor || !!deletingConductorId || !!deletingBusId}
          />
        </View>
      </View>

      <StatusMessage message={adminStatus} type={adminStatusType} />

      <CollapsibleSection
        title={`Conductors (${conductors.length})`}
        expanded={conductorsExpanded}
        onToggle={() => setConductorsExpanded((current) => !current)}
      >
        {conductors.length === 0 ? <Text style={styles.emptyState}>No conductors created yet.</Text> : null}
        {conductors.map((conductor) => (
          <View key={conductor.userId} style={styles.recordCard}>
            <View style={styles.recordHeader}>
              <View style={styles.recordHeaderCopy}>
                <Text style={styles.recordTitle}>{conductor.name}</Text>
                <Text style={styles.recordSubtitle}>Conductor ID: {conductor.loginId}</Text>
              </View>
              <View style={styles.recordChip}>
                <Text style={styles.recordChipText}>Crew</Text>
              </View>
            </View>
            <DetailRow label="Password" value="set during creation" />
            <DetailRow label="Usage" value="Use this ID for conductor sign-in and bus assignment." />
            <DashboardButton
              label={
                deletingConductorId === String(conductor.userId)
                  ? "Deleting..."
                  : confirmingConductorDeleteId === String(conductor.userId)
                    ? "Confirm Delete"
                    : "Delete Conductor"
              }
              variant="danger"
              onPress={() => onDeleteConductor(conductor)}
              disabled={deletingConductorId === String(conductor.userId)}
            />
            {confirmingConductorDeleteId === String(conductor.userId) ? (
              <>
                <Text style={styles.confirmText}>
                  Tap confirm delete to remove this conductor and clear their bus assignments.
                </Text>
                <DashboardButton
                  label="Cancel"
                  variant="secondary"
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
        {buses.length === 0 ? <Text style={styles.emptyState}>No buses added yet.</Text> : null}
        {buses.map((bus) => (
          <View key={bus.id} style={styles.recordCard}>
            <View style={styles.recordHeader}>
              <View style={styles.recordHeaderCopy}>
                <Text style={styles.recordTitle}>Bus {bus.busNumber || bus.id}</Text>
                <Text style={styles.recordSubtitle}>Route: {bus.routeNumber || bus.route || "Not available"}</Text>
              </View>
              <StatusBadge crowd={bus.crowd} />
            </View>
            <DetailRow label="From" value={bus.from || "Not available"} />
            <DetailRow label="To" value={bus.to || "Not available"} />
            <DetailRow label="Passengers" value={`${bus.passengerCount ?? 0} / 38`} />
            <DetailRow label="Conductor" value={bus.conductorId || "N/A"} />
            <DashboardButton
              label={
                deletingBusId === bus.id
                  ? "Deleting..."
                  : confirmingBusDeleteId === bus.id
                    ? "Confirm Delete"
                    : "Delete Bus"
              }
              variant="danger"
              onPress={() => onDeleteBus(bus)}
              disabled={deletingBusId === bus.id}
            />
            {confirmingBusDeleteId === bus.id ? (
              <>
                <Text style={styles.confirmText}>Tap confirm delete to remove this bus from the tracker.</Text>
                <DashboardButton
                  label="Cancel"
                  variant="secondary"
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
        {logs.length === 0 ? <Text style={styles.emptyState}>No crowd logs yet.</Text> : null}
        {logs.map((item, index) => (
          <View key={item.id || `${item.busId || item.busNumber}-${item.timestamp}-${index}`} style={styles.logCard}>
            <View style={styles.recordHeader}>
              <View style={styles.recordHeaderCopy}>
                <Text style={styles.recordTitle}>Bus {item.busNumber || item.busId}</Text>
                <Text style={styles.recordSubtitle}>Route: {item.routeNumber || "Not available"}</Text>
              </View>
              <View style={styles.recordChip}>
                <Text style={styles.recordChipText}>Log</Text>
              </View>
            </View>
            <DetailRow label="From" value={item.from || "Not available"} />
            <DetailRow label="To" value={item.to || "Not available"} />
            <DetailRow label="Crowd" value={item.crowdLevel || "UNKNOWN"} />
            <DetailRow label="Passengers" value={`${item.passengerCount ?? 0} / 38`} />
            <DetailRow label="Time" value={item.timestamp} />
          </View>
        ))}
      </CollapsibleSection>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617"
  },
  contentContainer: {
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
    lineHeight: 22,
    maxWidth: 560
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
  heroNotice: {
    marginBottom: 16
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  statCard: {
    backgroundColor: "rgba(15, 23, 42, 0.86)",
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#1E293B"
  },
  statCardThird: {
    width: "32%"
  },
  statCardHalf: {
    width: "48.5%"
  },
  statCardFull: {
    width: "100%"
  },
  statAccent: {
    width: 42,
    height: 6,
    borderRadius: 999,
    marginBottom: 16
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 4
  },
  statLabel: {
    color: "#94A3B8",
    fontSize: 14,
    fontWeight: "600"
  },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  actionCard: {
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
  actionCardWide: {
    width: "32%"
  },
  actionCardMedium: {
    width: "48.5%"
  },
  actionCardFull: {
    width: "100%"
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 14
  },
  cardAccent: {
    width: 10,
    height: 42,
    borderRadius: 999,
    marginRight: 12
  },
  cardHeaderCopy: {
    flex: 1
  },
  actionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 4
  },
  actionSubtitle: {
    color: "#94A3B8",
    lineHeight: 20
  },
  fieldShell: {
    marginBottom: 12
  },
  fieldLabel: {
    color: "#E2E8F0",
    marginBottom: 6,
    fontWeight: "700"
  },
  fieldInput: {
    backgroundColor: "#020617",
    color: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#334155"
  },
  dashboardButton: {
    backgroundColor: "#22C55E",
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10
  },
  dashboardButtonSecondary: {
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155"
  },
  dashboardButtonDanger: {
    backgroundColor: "#B91C1C"
  },
  dashboardButtonPressed: {
    opacity: 0.88
  },
  dashboardButtonDisabled: {
    opacity: 0.55
  },
  dashboardButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    letterSpacing: 0.2
  },
  infoCard: {
    backgroundColor: "#0B1120",
    borderRadius: 18,
    padding: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#1E293B"
  },
  infoCardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 8
  },
  infoNote: {
    color: "#94A3B8",
    marginTop: 10,
    lineHeight: 19
  },
  noticeBanner: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1
  },
  noticeInfo: {
    backgroundColor: "rgba(14, 165, 233, 0.12)",
    borderColor: "rgba(56, 189, 248, 0.28)"
  },
  noticeSuccess: {
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderColor: "rgba(74, 222, 128, 0.28)"
  },
  noticeError: {
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderColor: "rgba(248, 113, 113, 0.28)"
  },
  noticeText: {
    color: "#E2E8F0",
    fontWeight: "600",
    lineHeight: 20
  },
  sectionShell: {
    backgroundColor: "#111827",
    borderRadius: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#1F2937",
    overflow: "hidden",
    shadowColor: "#020617",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 6
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 18,
    backgroundColor: "#0F172A"
  },
  sectionHeaderCopy: {
    flex: 1,
    marginRight: 12
  },
  sectionEyebrow: {
    color: "#38BDF8",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#F8FAFC"
  },
  sectionToggle: {
    backgroundColor: "#1E293B",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#334155"
  },
  sectionToggleOpen: {
    backgroundColor: "#0F3A2D",
    borderColor: "#166534"
  },
  sectionToggleText: {
    color: "#E2E8F0",
    fontSize: 12,
    fontWeight: "700",
  },
  sectionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16
  },
  emptyState: {
    color: "#94A3B8",
    marginTop: 10
  },
  recordCard: {
    backgroundColor: "#0B1120",
    padding: 16,
    borderRadius: 18,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#1E293B"
  },
  logCard: {
    backgroundColor: "#0B1120",
    padding: 16,
    borderRadius: 18,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#1E293B"
  },
  recordHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8
  },
  recordHeaderCopy: {
    flex: 1,
    marginRight: 12
  },
  recordTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 4
  },
  recordSubtitle: {
    color: "#94A3B8",
    lineHeight: 19
  },
  recordChip: {
    backgroundColor: "#172554",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  recordChipText: {
    color: "#BFDBFE",
    fontSize: 12,
    fontWeight: "800"
  },
  detailRow: {
    marginTop: 8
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
  confirmText: {
    color: "#FCA5A5",
    fontWeight: "700",
    marginTop: 12,
    lineHeight: 20
  }
});
