package com.transporttracker.controller;

import com.transporttracker.model.User;
import com.transporttracker.repository.UserRepository;
import com.transporttracker.service.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private static final String PASSENGER_ROLE = "PASSENGER";

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AuthController(UserRepository userRepository, JwtService jwtService) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String name = normalize(body.get("name"));
        String email = normalizeEmail(body.get("email"));
        String password = body.get("password");
        String requestedRole = normalizeRole(body.get("role"));

        if (name == null || email == null || password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "missing fields"));
        }

        if (password.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "password must be at least 6 characters"));
        }

        if (requestedRole != null && !PASSENGER_ROLE.equals(requestedRole)) {
            return ResponseEntity.badRequest().body(Map.of("error", "only passengers can register here"));
        }

        if (userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "email exists"));
        }

        User user = new User(name, email, passwordEncoder.encode(password), PASSENGER_ROLE);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("status", "registered", "role", PASSENGER_ROLE));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String identifier = normalizeLoginIdentifier(body);
        String password = body.get("password");
        if (identifier == null || password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "missing"));
        }

        var opt = findUserByLoginIdentifier(identifier);
        if (opt.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "invalid"));
        }

        User user = opt.get();
        if (!passwordMatches(password, user.getPassword())) {
            return ResponseEntity.status(401).body(Map.of("error", "invalid"));
        }

        String token = jwtService.generateToken(user.getId(), user.getRole());

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("role", user.getRole());
        response.put("userId", user.getId());
        response.put("name", user.getName());
        return ResponseEntity.ok(response);
    }

    private boolean passwordMatches(String rawPassword, String storedPassword) {
        if (storedPassword == null) {
            return false;
        }
        if (storedPassword.equals(rawPassword)) {
            return true;
        }
        return storedPassword.startsWith("$2") && passwordEncoder.matches(rawPassword, storedPassword);
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeEmail(String value) {
        String normalized = normalize(value);
        return normalized == null ? null : normalized.toLowerCase(Locale.ROOT);
    }

    private String normalizeRole(String value) {
        String normalized = normalize(value);
        return normalized == null ? null : normalized.toUpperCase(Locale.ROOT);
    }

    private String normalizeLoginIdentifier(Map<String, String> body) {
        String email = normalize(body.get("email"));
        if (email != null) {
            return email;
        }
        return normalize(body.get("identifier"));
    }

    private java.util.Optional<User> findUserByLoginIdentifier(String identifier) {
        String normalizedIdentifier = identifier.toLowerCase(Locale.ROOT);
        var byLoginId = userRepository.findByLoginId(normalizedIdentifier);
        if (byLoginId.isPresent()) {
            return byLoginId;
        }
        return userRepository.findByEmail(normalizedIdentifier);
    }
}
