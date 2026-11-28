package com.precisionauto.booking.controller;

import java.util.List;
import java.util.Set;


import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.precisionauto.booking.dto.ServiceRecordRequest;
import com.precisionauto.booking.entity.Appointment;
import com.precisionauto.booking.service.BookingService;

import org.springframework.web.server.ResponseStatusException;
@RestController
@RequestMapping("/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<?> createBooking(
            @RequestBody Appointment appointment,
            org.springframework.security.core.Authentication authentication) {

        try {
        	appointment.setCustomerName(authentication.getName());
            Appointment savedAppointment =
                    bookingService.createAppointment(appointment);

            return ResponseEntity.ok(savedAppointment);

        } catch (RuntimeException ex) {

            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body(ex.getMessage());
        }
    }

    @GetMapping
    public List<Appointment> getAllBookings(
            org.springframework.security.core.Authentication authentication) {

        boolean technician =
                authentication.getAuthorities()
                        .stream()
                        .anyMatch(a ->
                                Set.of("ROLE_TECHNICIAN", "ROLE_SERVICE_ADVISOR", "ROLE_ADMIN").contains(a.getAuthority()));

        if (technician) {
            return bookingService.getAllAppointments();
        }

        return bookingService.getAppointmentsForUser(
                authentication.getName()
        );
    }

    @GetMapping("/{id}")
    public Appointment getBooking(
            @PathVariable Long id,
            org.springframework.security.core.Authentication authentication) {

        Appointment appointment =
                bookingService.getAppointmentById(id);

        boolean technician = authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        Set.of("ROLE_TECHNICIAN", "ROLE_SERVICE_ADVISOR", "ROLE_ADMIN")
                                .contains(authority.getAuthority()));

        if (technician) {
            return appointment;
        }

        if (!appointment.getCustomerName()
                .equals(authentication.getName())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to access this booking"
            );
        }

        return appointment;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> cancelBooking(
            @PathVariable Long id,
            org.springframework.security.core.Authentication authentication) {

        try {

            Appointment appointment =
                    bookingService.getAppointmentById(id);

            boolean technician =
                    authentication.getAuthorities()
                            .stream()
                            .anyMatch(a ->
                                    Set.of("ROLE_TECHNICIAN", "ROLE_SERVICE_ADVISOR", "ROLE_ADMIN").contains(a.getAuthority())
                            );

            if (!technician &&
                    !appointment.getCustomerName()
                            .equals(authentication.getName())) {

                return ResponseEntity
                        .status(HttpStatus.FORBIDDEN)
                        .body("You are not allowed to cancel this booking");
            }

            bookingService.cancelAppointment(id);

            return ResponseEntity.ok(
                    "Booking cancelled successfully"
            );

        } catch (RuntimeException ex) {

            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(ex.getMessage());
        }
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<?> completeBooking(
            @PathVariable Long id,
            @RequestBody ServiceRecordRequest request,
            org.springframework.security.core.Authentication authentication) {

        boolean authorized = authentication.getAuthorities()
                .stream()
                .anyMatch(a -> Set.of(
                        "ROLE_TECHNICIAN",
                        "ROLE_SERVICE_ADVISOR",
                        "ROLE_ADMIN"
                ).contains(a.getAuthority()));

        if (!authorized) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only authorized staff can complete a service");
        }

        try {
            Object record = bookingService.completeAppointment(id, request);
            return ResponseEntity.ok(record);
        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ex.getMessage());
        }
    }
}