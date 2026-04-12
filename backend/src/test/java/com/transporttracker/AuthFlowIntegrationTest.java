package com.transporttracker;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
public class AuthFlowIntegrationTest {

    @LocalServerPort
    int port;

    @Autowired
    TestRestTemplate restTemplate;

    @Test
    void defaultAdminLoginReturnsTokenAndIdentity() {
        ResponseEntity<Map> response = restTemplate.postForEntity(
                baseUrl("/auth/login"),
                Map.of("email", "admin@admin", "password", "admin@123"),
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsKeys("token", "role", "userId", "name");
        assertThat(response.getBody().get("role")).isEqualTo("ADMIN");
    }

    @Test
    void passengerRegistrationCreatesPassengerAccount() {
        Credentials passenger = registerPassenger("Passenger User");

        ResponseEntity<Map> response = restTemplate.postForEntity(
                baseUrl("/auth/login"),
                Map.of("email", passenger.email(), "password", passenger.password()),
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsEntry("role", "PASSENGER");
    }

    @Test
    void passengerCanSearchBusesWithTimingAndIntermediateStops() throws Exception {
        Credentials passenger = registerPassenger("Search Passenger");
        Session passengerSession = loginAndExtractToken(passenger.email(), passenger.password());

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(passengerSession.token());
        HttpEntity<Void> request = new HttpEntity<>(headers);
        ResponseEntity<Map> busesResponse = restTemplate.exchange(
                baseUrl("/buses"),
                HttpMethod.GET,
                request,
                Map.class
        );

        assertThat(busesResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        var allBuses = (java.util.List<Map<String, Object>>) busesResponse.getBody().get("buses");
        Map<String, Object> datasetBus = allBuses.stream()
                .filter(bus -> "GL123".equals(String.valueOf(bus.get("busNumber"))))
                .findFirst()
                .orElseThrow();
        assertThat(datasetBus).containsEntry("from", "Najafgarh Terminal");
        assertThat(datasetBus).containsEntry("to", "Galib Pur Village");

        URI searchUri = UriComponentsBuilder
                .fromHttpUrl(baseUrl("/buses/search"))
                .queryParam("source", "Najafgarh Terminal")
                .queryParam("destination", "Galib Pur Village")
                .build()
                .encode()
                .toUri();

        ResponseEntity<Map> response = restTemplate.exchange(
                searchUri,
                HttpMethod.GET,
                request,
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsKey("buses");

        var buses = (java.util.List<Map<String, Object>>) response.getBody().get("buses");
        assertThat(buses).isNotEmpty();
        assertThat(buses.get(0)).containsEntry("busNumber", "GL123");
        assertThat(buses.get(0)).containsEntry("boardingTime", "12:50");
        assertThat(buses.get(0)).containsEntry("arrivalTime", "13:59");
        assertThat(buses.get(0)).containsEntry("totalJourneyTime", "1 hr 09 min");
        assertThat(String.valueOf(buses.get(0).get("intermediateStops"))).contains("Jharoda Crossing");
    }

    @Test
    void registrationRejectsNonPassengerRoles() {
        ResponseEntity<Map> response = restTemplate.postForEntity(
                baseUrl("/auth/register"),
                Map.of(
                        "name", "Conductor User",
                        "email", "conductor+" + UUID.randomUUID() + "@tracker.com",
                        "password", "pass1234",
                        "role", "CONDUCTOR"
                ),
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).containsEntry("error", "only passengers can register here");
    }

    @Test
    void adminEndpointRejectsAnonymousRequests() {
        ResponseEntity<Map> response = restTemplate.getForEntity(baseUrl("/admin/crowd-logs"), Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(response.getBody()).containsEntry("error", "unauthorized");
    }

    @Test
    void conductorTokenCannotAccessAdminEndpoint() {
        Session adminSession = loginAndExtractToken("admin@admin", "admin@123");
        CreatedConductor conductor = createConductor(adminSession.token(), "Conductor User", "conductor-1", "cond1234");
        String conductorToken = loginAndExtractToken(conductor.loginId(), "cond1234").token();

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(conductorToken);
        HttpEntity<Void> request = new HttpEntity<>(headers);

        ResponseEntity<Map> response = restTemplate.exchange(
                baseUrl("/admin/crowd-logs"),
                HttpMethod.GET,
                request,
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(response.getBody()).containsEntry("error", "admin access required");
    }

    @Test
    void conductorCanAccessAssignedBusEndpoint() {
        Session adminSession = loginAndExtractToken("admin@admin", "admin@123");
        CreatedConductor conductor = createConductor(adminSession.token(), "Route Conductor", "route-42", "cond1234");
        Session conductorSession = loginAndExtractToken(conductor.loginId(), "cond1234");

        HttpHeaders adminHeaders = new HttpHeaders();
        adminHeaders.setBearerAuth(adminSession.token());

        HttpEntity<Map<String, Object>> addBusRequest = new HttpEntity<>(Map.of(
                "busNumber", "KA-01-2001",
                "routeNumber", "42A",
                "from", "Majestic",
                "to", "Electronic City"
        ), adminHeaders);
        ResponseEntity<Map> addBusResponse = restTemplate.exchange(
                baseUrl("/admin/add-bus"),
                HttpMethod.POST,
                addBusRequest,
                Map.class
        );

        assertThat(addBusResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        String busId = String.valueOf(addBusResponse.getBody().get("id"));

        HttpEntity<Map<String, String>> assignRequest = new HttpEntity<>(Map.of(
                "busId", busId,
                "conductorId", conductor.loginId()
        ), adminHeaders);
        ResponseEntity<Map> assignResponse = restTemplate.exchange(
                baseUrl("/admin/assign-conductor"),
                HttpMethod.POST,
                assignRequest,
                Map.class
        );

        assertThat(assignResponse.getStatusCode()).isEqualTo(HttpStatus.OK);

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(conductorSession.token());
        HttpEntity<Void> request = new HttpEntity<>(headers);

        ResponseEntity<Map> response = restTemplate.exchange(
                baseUrl("/conductor/assigned-bus"),
                HttpMethod.GET,
                request,
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsEntry("busNumber", "KA-01-2001");
        assertThat(response.getBody()).containsEntry("routeNumber", "42A");
        assertThat(response.getBody()).containsEntry("from", "Majestic");
        assertThat(response.getBody()).containsEntry("to", "Electronic City");
    }

    @Test
    void conductorCanShareLiveLocationForAssignedBus() {
        Session adminSession = loginAndExtractToken("admin@admin", "admin@123");
        CreatedConductor conductor = createConductor(adminSession.token(), "Live Conductor", "live-route", "cond1234");
        Session conductorSession = loginAndExtractToken(conductor.loginId(), "cond1234");

        HttpHeaders adminHeaders = new HttpHeaders();
        adminHeaders.setBearerAuth(adminSession.token());

        HttpEntity<Map<String, Object>> addBusRequest = new HttpEntity<>(Map.of(
                "busNumber", "KA-01-5001",
                "routeNumber", "55D",
                "from", "Indiranagar",
                "to", "Hebbal"
        ), adminHeaders);
        ResponseEntity<Map> addBusResponse = restTemplate.exchange(
                baseUrl("/admin/add-bus"),
                HttpMethod.POST,
                addBusRequest,
                Map.class
        );

        assertThat(addBusResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        String busId = String.valueOf(addBusResponse.getBody().get("id"));

        HttpEntity<Map<String, String>> assignRequest = new HttpEntity<>(Map.of(
                "busId", busId,
                "conductorId", conductor.loginId()
        ), adminHeaders);
        ResponseEntity<Map> assignResponse = restTemplate.exchange(
                baseUrl("/admin/assign-conductor"),
                HttpMethod.POST,
                assignRequest,
                Map.class
        );

        assertThat(assignResponse.getStatusCode()).isEqualTo(HttpStatus.OK);

        HttpHeaders conductorHeaders = new HttpHeaders();
        conductorHeaders.setBearerAuth(conductorSession.token());
        HttpEntity<Map<String, Object>> locationRequest = new HttpEntity<>(Map.of(
                "busId", busId,
                "latitude", 12.9716,
                "longitude", 77.5946
        ), conductorHeaders);

        ResponseEntity<Map> locationResponse = restTemplate.exchange(
                baseUrl("/conductor/location"),
                HttpMethod.POST,
                locationRequest,
                Map.class
        );

        assertThat(locationResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(locationResponse.getBody()).containsEntry("status", "updated");
        assertThat(String.valueOf(locationResponse.getBody().get("busId"))).isEqualTo(busId);

        ResponseEntity<Map> busResponse = restTemplate.exchange(
                baseUrl("/bus/" + busId),
                HttpMethod.GET,
                new HttpEntity<>(conductorHeaders),
                Map.class
        );

        assertThat(busResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(Double.parseDouble(String.valueOf(busResponse.getBody().get("latitude")))).isEqualTo(12.9716);
        assertThat(Double.parseDouble(String.valueOf(busResponse.getBody().get("longitude")))).isEqualTo(77.5946);
        assertThat(busResponse.getBody()).containsEntry("lastLocationUpdatedBy", conductor.loginId());
        assertThat(busResponse.getBody()).containsKey("lastLocationUpdatedAt");
    }

    @Test
    void adminCanDeleteConductorAndClearBusAssignment() {
        Session adminSession = loginAndExtractToken("admin@admin", "admin@123");
        CreatedConductor conductor = createConductor(adminSession.token(), "Delete Conductor", "delete-me", "cond1234");

        HttpHeaders adminHeaders = new HttpHeaders();
        adminHeaders.setBearerAuth(adminSession.token());

        HttpEntity<Map<String, Object>> addBusRequest = new HttpEntity<>(Map.of(
                "busNumber", "KA-01-3001",
                "routeNumber", "77B",
                "from", "Silk Board",
                "to", "Airport"
        ), adminHeaders);
        ResponseEntity<Map> addBusResponse = restTemplate.exchange(
                baseUrl("/admin/add-bus"),
                HttpMethod.POST,
                addBusRequest,
                Map.class
        );

        String busId = String.valueOf(addBusResponse.getBody().get("id"));

        HttpEntity<Map<String, String>> assignRequest = new HttpEntity<>(Map.of(
                "busId", busId,
                "conductorId", conductor.loginId()
        ), adminHeaders);
        ResponseEntity<Map> assignResponse = restTemplate.exchange(
                baseUrl("/admin/assign-conductor"),
                HttpMethod.POST,
                assignRequest,
                Map.class
        );

        assertThat(assignResponse.getStatusCode()).isEqualTo(HttpStatus.OK);

        HttpEntity<Void> deleteRequest = new HttpEntity<>(adminHeaders);
        ResponseEntity<Map> deleteResponse = restTemplate.exchange(
                baseUrl("/admin/conductors/" + conductor.userId()),
                HttpMethod.DELETE,
                deleteRequest,
                Map.class
        );

        assertThat(deleteResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(deleteResponse.getBody()).containsEntry("status", "deleted");

        ResponseEntity<Map> busResponse = restTemplate.exchange(
                baseUrl("/bus/" + busId),
                HttpMethod.GET,
                new HttpEntity<>(adminHeaders),
                Map.class
        );
        assertThat(busResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(busResponse.getBody().get("conductorId")).isNull();
        assertThat(busResponse.getBody()).containsEntry("busNumber", "KA-01-3001");

        ResponseEntity<Map> conductorsResponse = restTemplate.exchange(
                baseUrl("/admin/conductors"),
                HttpMethod.GET,
                new HttpEntity<>(adminHeaders),
                Map.class
        );
        assertThat(conductorsResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(String.valueOf(conductorsResponse.getBody().get("conductors"))).doesNotContain(conductor.loginId());
    }

    @Test
    void adminCanDeleteBus() {
        Session adminSession = loginAndExtractToken("admin@admin", "admin@123");

        HttpHeaders adminHeaders = new HttpHeaders();
        adminHeaders.setBearerAuth(adminSession.token());

        HttpEntity<Map<String, Object>> addBusRequest = new HttpEntity<>(Map.of(
                "busNumber", "KA-01-4001",
                "routeNumber", "99C",
                "from", "Whitefield",
                "to", "Majestic"
        ), adminHeaders);
        ResponseEntity<Map> addBusResponse = restTemplate.exchange(
                baseUrl("/admin/add-bus"),
                HttpMethod.POST,
                addBusRequest,
                Map.class
        );

        String busId = String.valueOf(addBusResponse.getBody().get("id"));

        HttpEntity<Void> deleteRequest = new HttpEntity<>(adminHeaders);
        ResponseEntity<Map> deleteResponse = restTemplate.exchange(
                baseUrl("/admin/buses/" + busId),
                HttpMethod.DELETE,
                deleteRequest,
                Map.class
        );

        assertThat(deleteResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(deleteResponse.getBody()).containsEntry("status", "deleted");

        ResponseEntity<Map> busResponse = restTemplate.exchange(
                baseUrl("/bus/" + busId),
                HttpMethod.GET,
                new HttpEntity<>(adminHeaders),
                Map.class
        );
        assertThat(busResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    private Credentials registerPassenger(String name) {
        String email = "user+" + UUID.randomUUID() + "@tracker.com";
        String password = "pass1234";

        ResponseEntity<Map> response = restTemplate.postForEntity(
                baseUrl("/auth/register"),
                Map.of(
                        "name", name,
                        "email", email,
                        "password", password
                ),
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsEntry("role", "PASSENGER");
        return new Credentials(name, email, password, "PASSENGER");
    }

    private CreatedConductor createConductor(String adminToken, String name, String loginId, String password) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(adminToken);
        HttpEntity<Map<String, String>> request = new HttpEntity<>(Map.of(
                "name", name,
                "loginId", loginId,
                "password", password
        ), headers);

        ResponseEntity<Map> response = restTemplate.exchange(
                baseUrl("/admin/create-conductor"),
                HttpMethod.POST,
                request,
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        return new CreatedConductor(
                String.valueOf(response.getBody().get("loginId")),
                Long.valueOf(String.valueOf(response.getBody().get("userId")))
        );
    }

    private Session loginAndExtractToken(String email, String password) {
        ResponseEntity<Map> response = restTemplate.postForEntity(
                baseUrl("/auth/login"),
                Map.of("email", email, "password", password),
                Map.class
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsKeys("token", "userId");
        return new Session(
                String.valueOf(response.getBody().get("token")),
                Long.valueOf(String.valueOf(response.getBody().get("userId")))
        );
    }

    private String baseUrl(String path) {
        return "http://localhost:" + port + path;
    }

    private record Credentials(String name, String email, String password, String role) {}

    private record Session(String token, Long userId) {}

    private record CreatedConductor(String loginId, Long userId) {}
}
