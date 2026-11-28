package com.example.jwt_demo.controller;

import com.example.jwt_demo.entity.User;
import com.example.jwt_demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/admin/users")
public class AdminUserController {

    private static final Set<String> ALLOWED_ROLES =
            Set.of("CUSTOMER", "TECHNICIAN", "SERVICE_ADVISOR", "ADMIN");

    private final UserRepository userRepository;

    public AdminUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<Map<String, Object>> listUsers() {
        return userRepository.findAll().stream()
                .map(this::safeUser)
                .toList();
    }

    @PutMapping("/{username}/role")
    public ResponseEntity<?> updateRole(
            @PathVariable String username,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        String role = request.getOrDefault("role", "").trim().toUpperCase();
        if (!ALLOWED_ROLES.contains(role)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Role must be CUSTOMER, TECHNICIAN, SERVICE_ADVISOR, or ADMIN"));
        }

        if (authentication.getName().equals(username) && !role.equals("ADMIN")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "You cannot remove your own administrator role."));
        }

        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "User not found"));
        }

        user.setRole(role);
        return ResponseEntity.ok(safeUser(userRepository.save(user)));
    }

    private Map<String, Object> safeUser(User user) {
        return Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "role", user.getRole(),
                "email", user.getEmail() != null ? user.getEmail() : ""
        );
    }
}
