package com.transporttracker.controller;

import com.transporttracker.model.User;
import com.transporttracker.repository.UserRepository;
import com.transporttracker.service.FirebaseService;
import com.transporttracker.service.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class BusController {

    private final FirebaseService firebaseService;
    private final JwtService jwtService;
    private final UserRepository userRepository;

    public BusController(FirebaseService firebaseService, JwtService jwtService, UserRepository userRepository) {
        this.firebaseService = firebaseService;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @GetMapping("/buses")
    public ResponseEntity<?> listBuses() throws Exception {
        List<Map<String, Object>> buses = firebaseService.listBuses();
        return ResponseEntity.ok(Map.of("buses", buses));
    }

    @GetMapping("/buses/search")
    public ResponseEntity<?> searchBuses(
            @RequestParam(required = false) String source,
            @RequestParam(required = false) String destination
    ) throws Exception {
        if (source == null || source.isBlank() || destination == null || destination.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "source and destination are required"));
        }

        List<Map<String, Object>> buses = firebaseService.searchBuses(source, destination);
        return ResponseEntity.ok(Map.of("buses", buses));
    }

    @GetMapping("/buses/stops/suggestions")
    public ResponseEntity<?> getStopSuggestions(@RequestParam(required = false, name = "q") String query) throws Exception {
        if (query == null || query.isBlank()) {
            return ResponseEntity.ok(Map.of("suggestions", List.of()));
        }

        List<String> suggestions = firebaseService.getStopSuggestions(query);
        return ResponseEntity.ok(Map.of("suggestions", suggestions));
    }

    @GetMapping("/bus/{id}")
    public ResponseEntity<?> getBus(@PathVariable String id) throws Exception {
        var bus = firebaseService.getBus(id);
        if (bus == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(bus);
    }

    @PostMapping("/crowd/update")
    public ResponseEntity<?> updateCrowd(
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) throws Exception {
        String busId = normalizeObject(body.get("busId"));
        String crowd = normalizeObject(body.get("crowd"));
        Integer passengerCount = parsePassengerCount(body.get("passengerCount"));
        String conductorId = normalizeObject(body.get("conductorId"));
        if ((conductorId == null || conductorId.isBlank()) && authHeader != null) {
            try {
                conductorId = resolveConductorIdentifier(jwtService.extractUserId(authHeader));
            } catch (Exception ignored) {
                // fall back to request body validation below
            }
        }
        if (busId == null || (crowd == null && passengerCount == null) || conductorId == null || conductorId.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "missing"));
        }
        firebaseService.updateCrowd(busId, crowd, passengerCount, conductorId);
        return ResponseEntity.ok(Map.of("status", "updated"));
    }

    @GetMapping("/conductor/assigned-bus")
    public ResponseEntity<?> getAssignedBus(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) throws Exception {
        if (authHeader == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "missing authorization"));
        }

        Long userId = jwtService.extractUserId(authHeader);
        Map<String, Object> bus = firebaseService.getAssignedBus(resolveConductorIdentifier(userId));
        if (bus == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(bus);
    }

    private String resolveConductorIdentifier(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user != null && user.getLoginId() != null && !user.getLoginId().isBlank()) {
            return user.getLoginId();
        }
        return String.valueOf(userId);
    }

    private String normalizeObject(Object value) {
        if (value == null) {
            return null;
        }
        String trimmed = String.valueOf(value).trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Integer parsePassengerCount(Object value) {
        String normalized = normalizeObject(value);
        if (normalized == null) {
            return null;
        }
        try {
            return Integer.parseInt(normalized);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}
