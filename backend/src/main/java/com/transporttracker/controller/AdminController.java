package com.transporttracker.controller;

import com.transporttracker.model.User;
import com.transporttracker.repository.UserRepository;
import com.transporttracker.service.FirebaseService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin")
public class AdminController {
    private static final String CONDUCTOR_ROLE = "CONDUCTOR";

    private final FirebaseService firebaseService;
    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AdminController(FirebaseService firebaseService, UserRepository userRepository) {
        this.firebaseService = firebaseService;
        this.userRepository = userRepository;
    }

    @PostMapping("/add-bus")
    public ResponseEntity<?> addBus(@RequestBody Map<String, Object> body) throws Exception {
        String busNumber = normalizeObject(body.get("busNumber"));
        String routeNumber = normalizeObject(body.get("routeNumber"));
        String from = normalizeObject(body.get("from"));
        String to = normalizeObject(body.get("to"));

        if (busNumber == null || routeNumber == null || from == null || to == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "missing fields"));
        }

        if (busNumberExists(busNumber)) {
            return ResponseEntity.badRequest().body(Map.of("error", "bus number already exists"));
        }

        Map<String, Object> bus = new HashMap<>();
        bus.put("busNumber", busNumber);
        bus.put("routeNumber", routeNumber);
        bus.put("route", routeNumber);
        bus.put("from", from);
        bus.put("to", to);
        bus.put("crowd", "EMPTY");
        bus.put("passengerCount", 0);

        String id = firebaseService.addBus(bus);
        return ResponseEntity.ok(Map.of("id", id, "busNumber", busNumber));
    }

    @PostMapping("/assign-conductor")
    public ResponseEntity<?> assignConductor(@RequestBody Map<String, String> body) throws Exception {
        String busId = body.get("busId");
        String conductorId = body.get("conductorId");
        if (busId == null || conductorId == null || busId.isBlank() || conductorId.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "missing fields"));
        }

        boolean assigned = firebaseService.assignConductor(busId, conductorId);
        if (!assigned) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(Map.of("status", "assigned"));
    }

    @PostMapping("/create-conductor")
    public ResponseEntity<?> createConductor(@RequestBody Map<String, String> body) {
        String name = normalize(body.get("name"));
        String loginId = normalizeLoginId(body.get("loginId"));
        String password = body.get("password");

        if (name == null || loginId == null || password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "missing fields"));
        }

        if (password.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "password must be at least 6 characters"));
        }

        if (!loginId.matches("[a-z0-9._-]{3,30}")) {
            return ResponseEntity.badRequest().body(Map.of("error", "conductor id must be 3-30 chars and use only letters, numbers, dot, dash, or underscore"));
        }

        if (userRepository.findByLoginId(loginId).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "conductor id already exists"));
        }

        User conductor = new User(
                name,
                "conductor+" + loginId + "@tracker.local",
                passwordEncoder.encode(password),
                CONDUCTOR_ROLE
        );
        conductor.setLoginId(loginId);
        userRepository.save(conductor);

        return ResponseEntity.ok(Map.of(
                "status", "created",
                "userId", conductor.getId(),
                "loginId", conductor.getLoginId(),
                "name", conductor.getName(),
                "role", conductor.getRole()
        ));
    }

    @GetMapping("/conductors")
    public ResponseEntity<?> getConductors() {
        List<Map<String, Object>> conductors = userRepository.findAllByRoleOrderByIdAsc(CONDUCTOR_ROLE)
                .stream()
                .map(user -> Map.<String, Object>of(
                        "userId", user.getId(),
                        "loginId", user.getLoginId(),
                        "name", user.getName(),
                        "role", user.getRole()
                ))
                .toList();
        return ResponseEntity.ok(Map.of("conductors", conductors));
    }

    @DeleteMapping("/conductors/{userId}")
    public ResponseEntity<?> deleteConductor(@PathVariable Long userId) throws Exception {
        User conductor = userRepository.findById(userId).orElse(null);
        if (conductor == null || !CONDUCTOR_ROLE.equals(conductor.getRole())) {
            return ResponseEntity.notFound().build();
        }

        if (conductor.getLoginId() != null && !conductor.getLoginId().isBlank()) {
            firebaseService.clearConductorAssignments(conductor.getLoginId());
        }
        userRepository.delete(conductor);

        return ResponseEntity.ok(Map.of(
                "status", "deleted",
                "userId", conductor.getId(),
                "loginId", conductor.getLoginId()
        ));
    }

    @DeleteMapping("/buses/{busId}")
    public ResponseEntity<?> deleteBus(@PathVariable String busId) throws Exception {
        boolean deleted = firebaseService.deleteBus(busId);
        if (!deleted) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(Map.of("status", "deleted", "busId", busId));
    }

    @GetMapping("/crowd-logs")
    public ResponseEntity<?> getCrowdLogs() throws Exception {
        List<Map<String, Object>> logs = firebaseService.getCrowdLogs();
        return ResponseEntity.ok(Map.of("logs", logs));
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeObject(Object value) {
        return value == null ? null : normalize(String.valueOf(value));
    }

    private String normalizeLoginId(String value) {
        String normalized = normalize(value);
        return normalized == null ? null : normalized.toLowerCase();
    }

    private boolean busNumberExists(String busNumber) throws Exception {
        return firebaseService.listBuses().stream()
                .map(bus -> bus.get("busNumber"))
                .filter(existingBusNumber -> existingBusNumber != null)
                .map(String::valueOf)
                .anyMatch(existingBusNumber -> existingBusNumber.equalsIgnoreCase(busNumber));
    }
}
