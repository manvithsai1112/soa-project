package com.precisionauto.booking.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.precisionauto.booking.entity.Appointment;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    List<Appointment> findByCustomerName(String customerName);

}