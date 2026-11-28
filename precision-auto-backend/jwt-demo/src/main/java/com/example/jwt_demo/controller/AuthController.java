package com.example.jwt_demo.controller;

import com.example.jwt_demo.entity.User;
import com.example.jwt_demo.repository.UserRepository;
import com.example.jwt_demo.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    public AuthController(AuthService authService, UserRepository userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody User user) {

        try {
            User savedUser = authService.register(user);

            savedUser.setPassword(null);

            return ResponseEntity.ok(savedUser);

        } catch (RuntimeException ex) {
            return ResponseEntity.badRequest()
                    .body(ex.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody Map<String, String> request) {

        try {
            String token = authService.login(
                    request.get("username"),
                    request.get("password")
            );

            return ResponseEntity.ok(
                    Map.of(
                            "token", token,
                            "message", "Login successful"
                    )
            );

        } catch (RuntimeException ex) {
            return ResponseEntity
                    .status(401)
                    .body(ex.getMessage());
        }
    }

    @GetMapping("/users/{username}/email")
    public ResponseEntity<?> getUserEmail(@PathVariable String username) {
        return userRepository.findByUsername(username)
                .<ResponseEntity<?>>map(user -> {
                    Map<String, Object> body = new HashMap<>();
                    body.put("username", user.getUsername());
                    body.put("email", user.getEmail());
                    return ResponseEntity.ok(body);
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "User not found")));
    }
}