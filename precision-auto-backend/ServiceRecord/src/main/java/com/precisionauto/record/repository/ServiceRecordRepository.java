package com.precisionauto.record.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.precisionauto.record.entity.ServiceRecord;

public interface ServiceRecordRepository
        extends JpaRepository<ServiceRecord, Long> {

    List<ServiceRecord> findByCustomerName(String customerName);

    List<ServiceRecord> findByCustomerNameOrderByServiceDateDescIdDesc(String customerName);

    List<ServiceRecord> findByCustomerNameAndVehicleNumberIgnoreCaseOrderByServiceDateDescIdDesc(
            String customerName,
            String vehicleNumber);

    List<ServiceRecord> findAllByOrderByServiceDateDescIdDesc();

    List<ServiceRecord> findByVehicleNumberIgnoreCaseOrderByServiceDateDescIdDesc(String vehicleNumber);
}