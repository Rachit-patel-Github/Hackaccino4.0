package com.transporttracker.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.transporttracker.model.User;
import com.transporttracker.repository.UserRepository;
import com.transporttracker.service.FirebaseService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.io.InputStream;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Seeds the default admin account and imports the bundled bus dataset for local development.
 */
@Configuration
public class DataInitializer {
    private static final String ADMIN_EMAIL = "admin@admin";
    private static final String ADMIN_PASSWORD = "admin@123";
    private static final String BUS_DATASET_RESOURCE = "bus-dataset.json";

    @Bean
    CommandLineRunner init(
            UserRepository userRepository,
            FirebaseService firebaseService,
            ObjectMapper objectMapper
    ) {
        return args -> {
            BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
            User admin = userRepository.findByEmail(ADMIN_EMAIL).orElseGet(User::new);
            admin.setName("Admin");
            admin.setEmail(ADMIN_EMAIL);
            admin.setPassword(passwordEncoder.encode(ADMIN_PASSWORD));
            admin.setRole("ADMIN");
            userRepository.save(admin);

            List<Map<String, Object>> datasetBuses = loadDatasetBuses(objectMapper);
            Set<String> existingTripIds = new HashSet<>();
            for (Map<String, Object> existingBus : firebaseService.listBuses()) {
                String tripId = normalize(existingBus.get("tripId"));
                if (tripId != null) {
                    existingTripIds.add(tripId);
                }
            }

            for (Map<String, Object> bus : datasetBuses) {
                String tripId = normalize(bus.get("tripId"));
                if (tripId != null && existingTripIds.contains(tripId)) {
                    continue;
                }
                firebaseService.addBus(bus);
                if (tripId != null) {
                    existingTripIds.add(tripId);
                }
            }
        };
    }

    private List<Map<String, Object>> loadDatasetBuses(ObjectMapper objectMapper) throws Exception {
        ClassPathResource resource = new ClassPathResource(BUS_DATASET_RESOURCE);
        try (InputStream inputStream = resource.getInputStream()) {
            return objectMapper.readValue(inputStream, new TypeReference<>() {});
        }
    }

    private String normalize(Object value) {
        if (value == null) {
            return null;
        }
        String trimmed = String.valueOf(value).trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
