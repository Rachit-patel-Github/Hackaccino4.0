package com.transporttracker.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.transporttracker.service.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Map;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    private static final String ROLE_ADMIN = "ADMIN";
    private static final String ROLE_CONDUCTOR = "CONDUCTOR";
    private static final String ROLE_PASSENGER = "PASSENGER";

    private final JwtService jwtService;
    private final ObjectMapper objectMapper;

    public AuthInterceptor(JwtService jwtService, ObjectMapper objectMapper) {
        this.jwtService = jwtService;
        this.objectMapper = objectMapper;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String path = request.getRequestURI();
        if (isPublicPath(path) || HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }

        String authHeader = request.getHeader("Authorization");
        String role;
        Long userId;
        try {
            userId = jwtService.extractUserId(authHeader);
            role = jwtService.extractRole(authHeader);
        } catch (Exception ex) {
            writeError(response, HttpServletResponse.SC_UNAUTHORIZED, "unauthorized");
            return false;
        }

        request.setAttribute("authenticatedUserId", userId);
        request.setAttribute("authenticatedUserRole", role);

        if (path.startsWith("/admin/") && !ROLE_ADMIN.equals(role)) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, "admin access required");
            return false;
        }

        if ((path.startsWith("/conductor/") || "/crowd/update".equals(path)) && !ROLE_CONDUCTOR.equals(role)) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, "conductor access required");
            return false;
        }

        if (!isKnownRole(role)) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, "invalid role");
            return false;
        }

        return true;
    }

    private boolean isPublicPath(String path) {
        return path.equals("/health")
                || path.startsWith("/auth/")
                || path.startsWith("/buses/stops/suggestions")
                || path.startsWith("/swagger-ui")
                || path.startsWith("/v3/api-docs")
                || path.startsWith("/h2-console");
    }

    private boolean isKnownRole(String role) {
        return ROLE_ADMIN.equals(role) || ROLE_CONDUCTOR.equals(role) || ROLE_PASSENGER.equals(role);
    }

    private void writeError(HttpServletResponse response, int statusCode, String error) throws Exception {
        response.setStatus(statusCode);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write(objectMapper.writeValueAsString(Map.of("error", error)));
    }
}
