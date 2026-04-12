package com.transporttracker.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.cloud.firestore.Firestore;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.cloud.FirestoreClient;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.io.ByteArrayInputStream;
import java.io.FileInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

/**
 * Initialize Firebase Admin SDK using either a service account path or inline JSON.
 */
@Configuration
public class FirebaseConfig {

    @Value("${firebase.serviceAccountPath:}")
    private String serviceAccountPath;

    @Value("${firebase.serviceAccountJson:}")
    private String serviceAccountJson;

    @PostConstruct
    public void init() {
        String skip = System.getenv("LOCAL_SKIP_FIREBASE");
        if (skip != null && skip.equalsIgnoreCase("true")) {
            System.out.println("LOCAL_SKIP_FIREBASE=true - skipping Firebase initialization.");
            return;
        }

        try (InputStream serviceAccount = resolveServiceAccountStream()) {
            FirebaseOptions options;
            if (serviceAccount != null) {
                options = FirebaseOptions.builder()
                        .setCredentials(GoogleCredentials.fromStream(serviceAccount))
                        .build();
            } else {
                options = FirebaseOptions.builder()
                        .setCredentials(GoogleCredentials.getApplicationDefault())
                        .build();
            }

            if (FirebaseApp.getApps().isEmpty()) {
                FirebaseApp.initializeApp(options);
            }
        } catch (Exception e) {
            System.out.println("Warning: Firebase init failed: " + e.getMessage());
        }
    }

    private InputStream resolveServiceAccountStream() throws Exception {
        String inlineJson = normalizeServiceAccountJson(serviceAccountJson);
        if (inlineJson != null) {
            return new ByteArrayInputStream(inlineJson.getBytes(StandardCharsets.UTF_8));
        }

        if (serviceAccountPath == null || serviceAccountPath.isBlank()) {
            // Rely on GOOGLE_APPLICATION_CREDENTIALS when a file path or inline JSON is not provided.
            return null;
        }

        return new FileInputStream(serviceAccountPath);
    }

    private String normalizeServiceAccountJson(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            return null;
        }

        String trimmed = rawJson.trim();
        if (trimmed.startsWith("{")) {
            return trimmed;
        }

        try {
            return new String(Base64.getDecoder().decode(trimmed), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ignored) {
            return trimmed;
        }
    }

    public Firestore getFirestore() {
        if (FirebaseApp.getApps().isEmpty()) {
            return null;
        }
        return FirestoreClient.getFirestore();
    }
}
