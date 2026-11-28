package com.precisionauto.booking.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.precisionauto.booking.client.ServiceRecordClient;
import com.precisionauto.booking.dto.ServiceRecordRequest;
import com.precisionauto.booking.entity.Appointment;
import com.precisionauto.booking.repository.AppointmentRepository;

@Service
public class BookingService {

    private final AppointmentRepository appointmentRepository;
    private final ServiceRecordClient serviceRecordClient;

    public BookingService(
            AppointmentRepository appointmentRepository,
            ServiceRecordClient serviceRecordClient) {

        this.appointmentRepository = appointmentRepository;
        this.serviceRecordClient = serviceRecordClient;
    }

    public Appointment createAppointment(Appointment appointment) {

        if (appointment.getAppointmentDate() == null
                || appointment.getStartTime() == null
                || appointment.getEndTime() == null
                || appointment.getBayNumber() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment date, start time, end time and bay number are required"
            );
        }

        List<Appointment> existingAppointments =
                appointmentRepository.findAll();

        for (Appointment existing : existingAppointments) {

            if (existing.getAppointmentDate() == null
                    || existing.getStartTime() == null
                    || existing.getEndTime() == null
                    || existing.getBayNumber() == null) {
                continue;
            }

            boolean sameDate =
                    existing.getAppointmentDate()
                            .equals(appointment.getAppointmentDate());

            boolean sameBay =
                    existing.getBayNumber()
                            .equals(appointment.getBayNumber());

            boolean timeOverlap =
                    appointment.getStartTime()
                            .isBefore(existing.getEndTime())
                    &&
                    appointment.getEndTime()
                            .isAfter(existing.getStartTime());

            boolean activeBooking =
                    !"CANCELLED".equals(existing.getStatus());
            if (sameDate
                    && sameBay
                    && timeOverlap
                    && activeBooking) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Service bay is already booked for this time"
                );
            }
        }

        appointment.setStatus("BOOKED");

        return appointmentRepository.save(appointment);
    }

    public List<Appointment> getAllAppointments() {
        return appointmentRepository.findAll();
    }

    public List<Appointment> getAppointmentsForUser(String username) {
        return appointmentRepository.findByCustomerName(username);
    }
    public Appointment getAppointmentById(Long id) {

        return appointmentRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Appointment not found"
                        )
                );
    }

    public void cancelAppointment(Long id) {

        Appointment appointment =
                getAppointmentById(id);

        appointment.setStatus("CANCELLED");

        appointmentRepository.save(appointment);
    }

    public Object completeAppointment(
            Long id,
            ServiceRecordRequest request) {

    	Appointment appointment =
    	        getAppointmentById(id);

    	if ("COMPLETED".equals(appointment.getStatus())) {
    	    throw new RuntimeException(
    	            "Booking is already completed"
    	    );
    	}

    	if ("CANCELLED".equals(appointment.getStatus())) {
            throw new RuntimeException(
                    "Cancelled booking cannot be completed"
            );
        }

        // Create the service record (which generates the bill) before
        // marking the booking complete. If the downstream call fails,
        // the booking remains available for retry.
        request.setVehicleNumber(appointment.getVehicleNumber());
        request.setCustomerName(appointment.getCustomerName());
        request.setServiceType(appointment.getServiceType());
        request.setServiceDate(appointment.getAppointmentDate());

        Object record = serviceRecordClient.createServiceRecord(request);
        appointment.setStatus("COMPLETED");
        appointmentRepository.save(appointment);
        return record;
    }
}