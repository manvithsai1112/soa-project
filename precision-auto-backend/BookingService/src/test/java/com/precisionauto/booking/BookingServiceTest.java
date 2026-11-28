package com.precisionauto.booking;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import com.precisionauto.booking.client.ServiceRecordClient;
import com.precisionauto.booking.entity.Appointment;
import com.precisionauto.booking.repository.AppointmentRepository;
import com.precisionauto.booking.service.BookingService;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private ServiceRecordClient serviceRecordClient;

    @InjectMocks
    private BookingService bookingService;

    private Appointment existingAppointment;
    private Appointment newAppointment;

    @BeforeEach
    void setUp() {

        existingAppointment = new Appointment();

        existingAppointment.setAppointmentDate(
                LocalDate.of(2026, 9, 20));

        existingAppointment.setStartTime(
                LocalTime.of(10, 0));

        existingAppointment.setEndTime(
                LocalTime.of(11, 0));

        existingAppointment.setBayNumber("BAY-1");

        existingAppointment.setStatus("BOOKED");


        newAppointment = new Appointment();

        newAppointment.setAppointmentDate(
                LocalDate.of(2026, 9, 20));

        newAppointment.setStartTime(
                LocalTime.of(10, 30));

        newAppointment.setEndTime(
                LocalTime.of(11, 30));

        newAppointment.setBayNumber("BAY-2");
    }

    @Test
    void shouldAllowBookingInDifferentBay() {

        when(appointmentRepository.findAll())
                .thenReturn(List.of(existingAppointment));

        when(appointmentRepository.save(any(Appointment.class)))
                .thenReturn(newAppointment);

        Appointment result =
                bookingService.createAppointment(newAppointment);

        assertEquals("BOOKED", result.getStatus());

        verify(appointmentRepository)
                .save(newAppointment);
    }

    @Test
    void shouldRejectOverlappingBooking() {

        // Same bay as existing booking
        newAppointment.setBayNumber("BAY-1");

        when(appointmentRepository.findAll())
                .thenReturn(List.of(existingAppointment));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> bookingService.createAppointment(newAppointment)
                );

        assertEquals(
                409,
                exception.getStatusCode().value()
        );

        verify(appointmentRepository, never())
                .save(any(Appointment.class));
    }
    @Test
    void shouldAllowBookingWhenExistingBookingIsCancelled() {

        existingAppointment.setStatus("CANCELLED");

        newAppointment.setBayNumber("BAY-1");

        when(appointmentRepository.findAll())
                .thenReturn(List.of(existingAppointment));

        when(appointmentRepository.save(any(Appointment.class)))
                .thenReturn(newAppointment);

        Appointment result =
                bookingService.createAppointment(newAppointment);

        assertEquals("BOOKED", result.getStatus());

        verify(appointmentRepository)
                .save(newAppointment);
    }
    @Test
    void shouldRejectBookingWithoutBayNumber() {

        newAppointment.setBayNumber(null);

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> bookingService.createAppointment(newAppointment)
                );

        assertEquals(
                400,
                exception.getStatusCode().value()
        );

        verify(appointmentRepository, never())
                .findAll();

        verify(appointmentRepository, never())
                .save(any(Appointment.class));
    }
}