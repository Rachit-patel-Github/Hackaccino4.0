package com.transporttracker.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.cloud.FirestoreClient;
import com.google.cloud.firestore.Firestore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;
import java.io.FileInputStream;
import java.io.InputStream;

/**
 * Initialize Firebase Admin SDK using a service account JSON.
 * Set the property `firebase.serviceAccountPath` in application.properties
 */
@Configuration
public class FirebaseConfig {

    @Value("${firebase.serviceAccountPath:}")
    private String serviceAccountPath;

    @PostConstruct
    public void init() {
        String skip = System.getenv("LOCAL_SKIP_FIREBASE");
        if (skip != null && skip.equalsIgnoreCase("true")) {
            System.out.println("LOCAL_SKIP_FIREBASE=true — skipping Firebase initialization.");
            return;
        }
        try {
            InputStream serviceAccount;
            if (serviceAccountPath == null || serviceAccountPath.isBlank()) {
                // rely on GOOGLE_APPLICATION_CREDENTIALS env var
                serviceAccount = null;
            } else {
                serviceAccount = new FileInputStream(serviceAccountPath);
            }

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

    public Firestore getFirestore() {
        if (FirebaseApp.getApps().isEmpty()) return null;
        return FirestoreClient.getFirestore();
    }
}
