package com.transporttracker.service;

import com.google.api.core.ApiFuture;
import com.google.cloud.Timestamp;
import com.google.cloud.firestore.*;
import com.transporttracker.config.FirebaseConfig;
import org.springframework.stereotype.Service;

import java.time.LocalTime;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;

@Service
public class FirebaseService {
    private static final int SEATING_CAPACITY = 38;

    private final Firestore db;
    private final Map<String, Map<String, Object>> inMemory = new ConcurrentHashMap<>();
    private final boolean useFirestore;

    public FirebaseService(FirebaseConfig config) {
        Firestore f = null;
        try {
            f = config.getFirestore();
        } catch (Exception e) {
            // ignore
        }
        this.db = f;
        this.useFirestore = (this.db != null);
    }

    // list buses from 'buses' collection
    public List<Map<String, Object>> listBuses() throws ExecutionException, InterruptedException {
        if (useFirestore) {
            ApiFuture<QuerySnapshot> query = db.collection("buses").get();
            List<Map<String, Object>> out = new ArrayList<>();
            for (DocumentSnapshot doc : query.get().getDocuments()) {
                Map<String, Object> data = doc.getData();
                if (data == null) {
                    continue;
                }
                out.add(normalizeBusRecord(data, doc.getId()));
            }
            return out;
        } else {
            List<Map<String, Object>> out = new ArrayList<>();
            for (Map.Entry<String, Map<String, Object>> e : inMemory.entrySet()) {
                if ("__logs__".equals(e.getKey())) {
                    continue;
                }
                out.add(normalizeBusRecord(e.getValue(), e.getKey()));
            }
            return out;
        }
    }

    public Map<String, Object> getBus(String id) throws ExecutionException, InterruptedException {
        if (useFirestore) {
            DocumentSnapshot doc = db.collection("buses").document(id).get().get();
            if (!doc.exists()) return null;
            Map<String, Object> data = doc.getData();
            if (data == null) return null;
            return normalizeBusRecord(data, doc.getId());
        } else {
            Map<String, Object> data = inMemory.get(id);
            if (data == null) return null;
            return normalizeBusRecord(data, id);
        }
    }

    public String addBus(Map<String, Object> bus) throws ExecutionException, InterruptedException {
        Map<String, Object> normalizedBus = normalizeBusRecord(bus, null);
        normalizedBus.remove("id");
        if (useFirestore) {
            DocumentReference ref = db.collection("buses").document();
            ApiFuture<WriteResult> res = ref.set(normalizedBus);
            res.get();
            return ref.getId();
        } else {
            String id = UUID.randomUUID().toString();
            inMemory.put(id, new HashMap<>(normalizedBus));
            return id;
        }
    }

    public void updateCrowd(String busId, String crowdLevel, Integer passengerCount, String conductorId) throws ExecutionException, InterruptedException {
        Integer resolvedPassengerCount = resolvePassengerCount(passengerCount, crowdLevel);
        String resolvedCrowdLevel = deriveCrowdLevel(resolvedPassengerCount);

        if (useFirestore) {
            DocumentReference ref = db.collection("buses").document(busId);
            DocumentSnapshot snapshot = ref.get().get();
            if (!snapshot.exists()) {
                throw new NoSuchElementException("Bus not found");
            }
            Map<String, Object> bus = snapshot.getData();
            Map<String, Object> update = new HashMap<>();
            update.put("crowd", resolvedCrowdLevel);
            update.put("passengerCount", resolvedPassengerCount);
            update.put("lastUpdatedBy", conductorId);
            update.put("lastUpdatedAt", Timestamp.now());
            ref.update(update).get();

            // add log
            Map<String, Object> log = new HashMap<>();
            log.put("busId", busId);
            copyBusDetailsToLog(bus, log);
            log.put("crowdLevel", resolvedCrowdLevel);
            log.put("passengerCount", resolvedPassengerCount);
            log.put("timestamp", Timestamp.now());
            db.collection("crowdLogs").add(log).get();
        } else {
            Map<String, Object> bus = inMemory.get(busId);
            if (bus != null) {
                bus.put("crowd", resolvedCrowdLevel);
                bus.put("passengerCount", resolvedPassengerCount);
                bus.put("lastUpdatedBy", conductorId);
                bus.put("lastUpdatedAt", new Date().toString());
            } else {
                throw new NoSuchElementException("Bus not found");
            }
            Map<String, Object> log = new HashMap<>();
            log.put("busId", busId);
            copyBusDetailsToLog(bus, log);
            log.put("crowdLevel", resolvedCrowdLevel);
            log.put("passengerCount", resolvedPassengerCount);
            log.put("timestamp", new Date().toString());
            // store log in a special key
            inMemory.computeIfAbsent("__logs__", k -> new HashMap<>()).put(UUID.randomUUID().toString(), log);
        }
    }

    public void updateBusLocation(String busId, Double latitude, Double longitude, String conductorId) throws ExecutionException, InterruptedException {
        if (latitude == null || longitude == null) {
            throw new IllegalArgumentException("Location is required");
        }

        String updatedAt = Instant.now().toString();

        if (useFirestore) {
            DocumentReference ref = db.collection("buses").document(busId);
            DocumentSnapshot snapshot = ref.get().get();
            if (!snapshot.exists()) {
                throw new NoSuchElementException("Bus not found");
            }

            Map<String, Object> update = new HashMap<>();
            update.put("latitude", latitude);
            update.put("longitude", longitude);
            update.put("lastLocationUpdatedBy", conductorId);
            update.put("lastLocationUpdatedAt", updatedAt);
            ref.update(update).get();
            return;
        }

        Map<String, Object> bus = inMemory.get(busId);
        if (bus == null) {
            throw new NoSuchElementException("Bus not found");
        }

        bus.put("latitude", latitude);
        bus.put("longitude", longitude);
        bus.put("lastLocationUpdatedBy", conductorId);
        bus.put("lastLocationUpdatedAt", updatedAt);
    }

    public boolean assignConductor(String busId, String conductorId) throws ExecutionException, InterruptedException {
        if (useFirestore) {
            DocumentReference ref = db.collection("buses").document(busId);
            DocumentSnapshot snapshot = ref.get().get();
            if (!snapshot.exists()) {
                return false;
            }
            ref.update(Map.of("conductorId", conductorId)).get();
            return true;
        }

        Map<String, Object> bus = inMemory.get(busId);
        if (bus == null) {
            return false;
        }
        bus.put("conductorId", conductorId);
        return true;
    }

    public boolean deleteBus(String busId) throws ExecutionException, InterruptedException {
        if (useFirestore) {
            DocumentReference ref = db.collection("buses").document(busId);
            DocumentSnapshot snapshot = ref.get().get();
            if (!snapshot.exists()) {
                return false;
            }
            ref.delete().get();
            deleteCrowdLogsForBus(busId);
            return true;
        }

        Map<String, Object> removed = inMemory.remove(busId);
        if (removed == null) {
            return false;
        }
        deleteInMemoryCrowdLogsForBus(busId);
        return true;
    }

    public void clearConductorAssignments(String conductorId) throws ExecutionException, InterruptedException {
        if (useFirestore) {
            ApiFuture<QuerySnapshot> query = db.collection("buses")
                    .whereEqualTo("conductorId", conductorId)
                    .get();
            for (DocumentSnapshot doc : query.get().getDocuments()) {
                doc.getReference().update("conductorId", null).get();
            }
            return;
        }

        for (Map.Entry<String, Map<String, Object>> entry : inMemory.entrySet()) {
            if ("__logs__".equals(entry.getKey())) {
                continue;
            }
            Map<String, Object> bus = entry.getValue();
            if (bus == null) {
                continue;
            }
            Object assignedConductor = bus.get("conductorId");
            if (assignedConductor != null && conductorId.equals(String.valueOf(assignedConductor))) {
                bus.remove("conductorId");
            }
        }
    }

    public Map<String, Object> getAssignedBus(String conductorId) throws ExecutionException, InterruptedException {
        for (Map<String, Object> bus : listBuses()) {
            Object assignedConductor = bus.get("conductorId");
            if (assignedConductor != null && conductorId.equals(String.valueOf(assignedConductor))) {
                return bus;
            }
        }
        return null;
    }

    public List<Map<String, Object>> getCrowdLogs() throws ExecutionException, InterruptedException {
        if (useFirestore) {
            ApiFuture<QuerySnapshot> query = db.collection("crowdLogs").orderBy("timestamp", Query.Direction.DESCENDING).get();
            List<Map<String, Object>> out = new ArrayList<>();
            for (DocumentSnapshot doc : query.get().getDocuments()) {
                Map<String, Object> data = doc.getData();
                if (data == null) {
                    continue;
                }
                out.add(normalizeLogRecord(data, doc.getId()));
            }
            return out;
        }

        Map<String, Object> rawLogs = inMemory.getOrDefault("__logs__", Map.of());
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map.Entry<String, Object> entry : rawLogs.entrySet()) {
            if (!(entry.getValue() instanceof Map<?, ?> logValue)) {
                continue;
            }
            Map<String, Object> copy = new HashMap<>();
            for (Map.Entry<?, ?> logEntry : logValue.entrySet()) {
                if (logEntry.getKey() != null) {
                    copy.put(String.valueOf(logEntry.getKey()), logEntry.getValue());
                }
            }
            out.add(normalizeLogRecord(copy, entry.getKey()));
        }
        out.sort((left, right) -> String.valueOf(right.get("timestamp")).compareTo(String.valueOf(left.get("timestamp"))));
        return out;
    }

    public List<String> getStopSuggestions(String query) throws ExecutionException, InterruptedException {
        String normalizedQuery = normalizeSearchValue(query);
        if (normalizedQuery == null) {
            return List.of();
        }

        Map<String, String> uniqueStops = new HashMap<>();
        for (Map<String, Object> bus : listBuses()) {
            for (Map<String, Object> stop : extractStops(bus)) {
                String stopName = normalizeField(stop.get("name"));
                String normalizedStop = normalizeSearchValue(stopName);
                if (normalizedStop == null || !normalizedStop.contains(normalizedQuery)) {
                    continue;
                }
                uniqueStops.putIfAbsent(normalizedStop, stopName);
            }
        }

        return uniqueStops.values().stream()
                .sorted((left, right) -> compareSuggestions(left, right, normalizedQuery))
                .limit(8)
                .toList();
    }

    public List<Map<String, Object>> searchBuses(String source, String destination) throws ExecutionException, InterruptedException {
        String normalizedSource = normalizeSearchValue(source);
        String normalizedDestination = normalizeSearchValue(destination);
        if (normalizedSource == null || normalizedDestination == null) {
            return List.of();
        }

        List<Map<String, Object>> matches = new ArrayList<>();
        for (Map<String, Object> bus : listBuses()) {
            OrderedStopMatch match = findOrderedStopMatch(bus, normalizedSource, normalizedDestination);
            if (match == null) {
                continue;
            }

            Map<String, Object> copy = new HashMap<>(bus);
            copy.put("sourceStop", match.sourceStop());
            copy.put("destinationStop", match.destinationStop());
            copy.put("boardingTime", match.boardingTime());
            copy.put("arrivalTime", match.arrivalTime());
            copy.put("totalJourneyTime", formatJourneyDuration(match.journeyDurationMinutes()));
            copy.put("journeyDurationMinutes", match.journeyDurationMinutes());
            copy.put("intermediateStops", match.intermediateStops());
            copy.put("stopsBetweenCount", match.intermediateStops().size());
            matches.add(copy);
        }

        matches.sort(Comparator
                .comparing((Map<String, Object> bus) -> String.valueOf(bus.getOrDefault("routeNumber", "")))
                .thenComparing(bus -> String.valueOf(bus.getOrDefault("busNumber", ""))));
        return matches;
    }

    private void deleteCrowdLogsForBus(String busId) throws ExecutionException, InterruptedException {
        if (!useFirestore) {
            deleteInMemoryCrowdLogsForBus(busId);
            return;
        }

        ApiFuture<QuerySnapshot> query = db.collection("crowdLogs")
                .whereEqualTo("busId", busId)
                .get();
        for (DocumentSnapshot doc : query.get().getDocuments()) {
            doc.getReference().delete().get();
        }
    }

    private void deleteInMemoryCrowdLogsForBus(String busId) {
        Map<String, Object> rawLogs = inMemory.get("__logs__");
        if (rawLogs == null) {
            return;
        }

        List<String> logIdsToDelete = new ArrayList<>();
        for (Map.Entry<String, Object> entry : rawLogs.entrySet()) {
            if (!(entry.getValue() instanceof Map<?, ?> logValue)) {
                continue;
            }
            Object loggedBusId = logValue.get("busId");
            if (loggedBusId != null && busId.equals(String.valueOf(loggedBusId))) {
                logIdsToDelete.add(entry.getKey());
            }
        }

        for (String logId : logIdsToDelete) {
            rawLogs.remove(logId);
        }
    }

    private void copyBusDetailsToLog(Map<String, Object> bus, Map<String, Object> log) {
        if (bus == null) {
            return;
        }

        Map<String, Object> normalizedBus = normalizeBusRecord(bus, null);
        copyFieldIfPresent(bus, log, "busNumber");
        copyFieldIfPresent(bus, log, "routeNumber");
        copyFieldIfPresent(bus, log, "from");
        copyFieldIfPresent(bus, log, "to");
        copyFieldIfPresent(normalizedBus, log, "passengerCount");
    }

    private void copyFieldIfPresent(Map<String, Object> source, Map<String, Object> target, String field) {
        Object value = source.get(field);
        if (value != null) {
            target.put(field, value);
        }
    }

    private Map<String, Object> normalizeBusRecord(Map<String, Object> source, String id) {
        Map<String, Object> normalized = new HashMap<>();
        if (source != null) {
            normalized.putAll(source);
        }

        Integer passengerCount = parsePassengerCount(normalized.get("passengerCount"));
        String crowdLevel = normalizeCrowdLevel(normalized.get("crowd"));
        Double latitude = parseCoordinate(normalized.get("latitude"));
        Double longitude = parseCoordinate(normalized.get("longitude"));

        if (passengerCount == null) {
            passengerCount = derivePassengerCount(crowdLevel);
        }

        if (latitude == null || longitude == null) {
            double[] stopCoordinates = extractFirstStopCoordinates(normalized);
            if (latitude == null && !Double.isNaN(stopCoordinates[0])) {
                latitude = stopCoordinates[0];
            }
            if (longitude == null && !Double.isNaN(stopCoordinates[1])) {
                longitude = stopCoordinates[1];
            }
        }

        normalized.put("passengerCount", passengerCount);
        normalized.put("crowd", deriveCrowdLevel(passengerCount));
        if (latitude != null) {
            normalized.put("latitude", latitude);
        } else {
            normalized.remove("latitude");
        }
        if (longitude != null) {
            normalized.put("longitude", longitude);
        } else {
            normalized.remove("longitude");
        }

        if (id != null) {
            normalized.put("id", id);
        }
        return normalized;
    }

    private Map<String, Object> normalizeLogRecord(Map<String, Object> source, String id) {
        Map<String, Object> normalized = new HashMap<>();
        if (source != null) {
            normalized.putAll(source);
        }

        Integer passengerCount = parsePassengerCount(normalized.get("passengerCount"));
        String crowdLevel = normalizeCrowdLevel(normalized.get("crowdLevel"));

        if (passengerCount == null) {
            passengerCount = derivePassengerCount(crowdLevel);
        }

        normalized.put("passengerCount", passengerCount);
        normalized.put("crowdLevel", deriveCrowdLevel(passengerCount));

        if (id != null) {
            normalized.put("id", id);
        }
        return normalized;
    }

    private Integer resolvePassengerCount(Integer passengerCount, String crowdLevel) {
        if (passengerCount != null) {
            return clampPassengerCount(passengerCount);
        }
        return derivePassengerCount(crowdLevel);
    }

    private Integer parsePassengerCount(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number number) {
            return clampPassengerCount(number.intValue());
        }
        try {
            return clampPassengerCount(Integer.parseInt(String.valueOf(value).trim()));
        } catch (Exception ignored) {
            return null;
        }
    }

    private Double parseCoordinate(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number number) {
            return number.doubleValue();
        }
        try {
            return Double.parseDouble(String.valueOf(value).trim());
        } catch (Exception ignored) {
            return null;
        }
    }

    private double[] extractFirstStopCoordinates(Map<String, Object> bus) {
        List<Map<String, Object>> stops = extractStops(bus);
        for (Map<String, Object> stop : stops) {
            Double latitude = parseCoordinate(stop.get("latitude"));
            Double longitude = parseCoordinate(stop.get("longitude"));
            if (latitude != null && longitude != null) {
                return new double[]{latitude, longitude};
            }
        }
        return new double[]{Double.NaN, Double.NaN};
    }

    private int clampPassengerCount(int passengerCount) {
        return Math.max(0, Math.min(SEATING_CAPACITY, passengerCount));
    }

    private String normalizeCrowdLevel(Object value) {
        if (value == null) {
            return null;
        }
        String normalized = String.valueOf(value).trim().toUpperCase(Locale.ROOT);
        return normalized.isEmpty() ? null : normalized;
    }

    private int derivePassengerCount(String crowdLevel) {
        String normalizedCrowdLevel = normalizeCrowdLevel(crowdLevel);
        if (normalizedCrowdLevel == null) {
            return 0;
        }
        return switch (normalizedCrowdLevel) {
            case "FULL" -> SEATING_CAPACITY;
            case "MEDIUM" -> SEATING_CAPACITY / 2;
            default -> 0;
        };
    }

    private String deriveCrowdLevel(int passengerCount) {
        if (passengerCount <= 0) {
            return "EMPTY";
        }
        if (passengerCount >= 26) {
            return "FULL";
        }
        return "MEDIUM";
    }

    private OrderedStopMatch findOrderedStopMatch(Map<String, Object> bus, String normalizedSource, String normalizedDestination) {
        List<Map<String, Object>> stops = extractStops(bus);
        List<String> stopNames = stops.stream()
                .map(stop -> String.valueOf(stop.getOrDefault("name", "")).trim())
                .filter(name -> !name.isEmpty())
                .toList();
        int sourceIndex = findStopIndex(stopNames, normalizedSource, 0);
        if (sourceIndex < 0) {
            return null;
        }

        int destinationIndex = findStopIndex(stopNames, normalizedDestination, sourceIndex + 1);
        if (destinationIndex < 0) {
            return null;
        }

        List<String> intermediateStops = destinationIndex - sourceIndex <= 1
                ? List.of()
                : new ArrayList<>(stopNames.subList(sourceIndex + 1, destinationIndex));
        String boardingTime = extractStopTime(stops.get(sourceIndex), "departureTime", "arrivalTime");
        String arrivalTime = extractStopTime(stops.get(destinationIndex), "arrivalTime", "departureTime");

        return new OrderedStopMatch(
                sourceIndex,
                destinationIndex,
                stopNames.get(sourceIndex),
                stopNames.get(destinationIndex),
                boardingTime,
                arrivalTime,
                calculateJourneyDurationMinutes(boardingTime, arrivalTime),
                intermediateStops
        );
    }

    private int findStopIndex(List<String> stopNames, String normalizedQuery, int startIndex) {
        int partialMatchIndex = -1;
        for (int index = startIndex; index < stopNames.size(); index++) {
            String normalizedStop = normalizeSearchValue(stopNames.get(index));
            if (normalizedStop == null) {
                continue;
            }
            if (normalizedStop.equals(normalizedQuery)) {
                return index;
            }
            if (partialMatchIndex < 0 && normalizedStop.contains(normalizedQuery)) {
                partialMatchIndex = index;
            }
        }
        return partialMatchIndex;
    }

    private List<Map<String, Object>> extractStops(Map<String, Object> bus) {
        Object rawStops = bus.get("stops");
        if (!(rawStops instanceof List<?> stops) || stops.isEmpty()) {
            List<Map<String, Object>> fallbackStops = new ArrayList<>();
            addFallbackStop(fallbackStops, bus.get("from"));
            addFallbackStop(fallbackStops, bus.get("to"));
            return fallbackStops;
        }

        List<Map<String, Object>> stopMaps = new ArrayList<>();
        for (Object stop : stops) {
            if (!(stop instanceof Map<?, ?> stopMap)) {
                continue;
            }
            Map<String, Object> copy = new HashMap<>();
            for (Map.Entry<?, ?> entry : stopMap.entrySet()) {
                if (entry.getKey() != null) {
                    copy.put(String.valueOf(entry.getKey()), entry.getValue());
                }
            }
            String name = String.valueOf(copy.getOrDefault("name", "")).trim();
            if (!name.isEmpty()) {
                stopMaps.add(copy);
            }
        }
        return stopMaps;
    }

    private void addFallbackStop(List<Map<String, Object>> stopMaps, Object rawStop) {
        if (rawStop == null) {
            return;
        }
        String stopName = String.valueOf(rawStop).trim();
        if (!stopName.isEmpty()) {
            Map<String, Object> stop = new HashMap<>();
            stop.put("name", stopName);
            stopMaps.add(stop);
        }
    }

    private String extractStopTime(Map<String, Object> stop, String primaryField, String fallbackField) {
        String primaryValue = normalizeField(stop.get(primaryField));
        if (primaryValue != null) {
            return primaryValue;
        }
        return normalizeField(stop.get(fallbackField));
    }

    private String normalizeField(Object value) {
        if (value == null) {
            return null;
        }
        String trimmed = String.valueOf(value).trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Integer calculateJourneyDurationMinutes(String startTime, String endTime) {
        Integer startMinutes = parseMinutes(startTime);
        Integer endMinutes = parseMinutes(endTime);
        if (startMinutes == null || endMinutes == null) {
            return null;
        }
        if (endMinutes < startMinutes) {
            endMinutes += 24 * 60;
        }
        return endMinutes - startMinutes;
    }

    private Integer parseMinutes(String time) {
        if (time == null) {
            return null;
        }
        try {
            LocalTime parsed = LocalTime.parse(time);
            return parsed.getHour() * 60 + parsed.getMinute();
        } catch (Exception ignored) {
            return null;
        }
    }

    private String formatJourneyDuration(Integer durationMinutes) {
        if (durationMinutes == null) {
            return null;
        }
        int hours = durationMinutes / 60;
        int minutes = durationMinutes % 60;
        if (hours > 0) {
            return String.format(Locale.ROOT, "%d hr %02d min", hours, minutes);
        }
        return String.format(Locale.ROOT, "%d min", minutes);
    }

    private int compareSuggestions(String left, String right, String normalizedQuery) {
        boolean leftStartsWith = normalizeSearchValue(left).startsWith(normalizedQuery);
        boolean rightStartsWith = normalizeSearchValue(right).startsWith(normalizedQuery);
        if (leftStartsWith != rightStartsWith) {
            return leftStartsWith ? -1 : 1;
        }
        return String.CASE_INSENSITIVE_ORDER.compare(left, right);
    }

    private String normalizeSearchValue(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim().replaceAll("\\s+", " ");
        return trimmed.isEmpty() ? null : trimmed.toLowerCase(Locale.ROOT);
    }

    private record OrderedStopMatch(
            int sourceIndex,
            int destinationIndex,
            String sourceStop,
            String destinationStop,
            String boardingTime,
            String arrivalTime,
            Integer journeyDurationMinutes,
            List<String> intermediateStops
    ) {
    }
}
