package com.example.jwt_demo.service;

import com.example.jwt_demo.entity.User;
import com.example.jwt_demo.repository.UserRepository;
import com.example.jwt_demo.security.JwtService;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public User register(User user) {
        if (user.getUsername() == null || user.getUsername().isBlank()) {
            throw new RuntimeException("Username is required");
        }
        if (user.getPassword() == null || user.getPassword().length() < 8) {
            throw new RuntimeException("Password must contain at least 8 characters");
        }
        user.setUsername(user.getUsername().trim());
        if (user.getEmail() != null) {
            String trimmedEmail = user.getEmail().trim();
            user.setEmail(trimmedEmail.isEmpty() ? null : trimmedEmail);
        }
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            throw new RuntimeException("Username already exists");
        }

        // Public registration must never grant privileged roles.
        // Admins assign staff roles through the protected user-management API.
        user.setRole("CUSTOMER");
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    public String login(String username, String password) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Invalid username or password"
                        )
                );

        if (!passwordEncoder.matches(
                password,
                user.getPassword())) {

            throw new RuntimeException(
                    "Invalid username or password"
            );
        }

        String role = user.getRole() == null
                ? "CUSTOMER"
                : user.getRole().trim().toUpperCase();

        return jwtService.generateToken(
                user.getUsername(),
                role
        );
    }
}