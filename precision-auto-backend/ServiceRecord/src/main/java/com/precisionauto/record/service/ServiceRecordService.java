package com.precisionauto.record.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.precisionauto.record.client.BillingClient;
import com.precisionauto.record.dto.BillingRequest;
import com.precisionauto.record.entity.ServiceRecord;
import com.precisionauto.record.repository.ServiceRecordRepository;

@Service
public class ServiceRecordService {

    private final ServiceRecordRepository repository;
    private final BillingClient billingClient;
    private final EmailNotificationService emailNotificationService;

    public ServiceRecordService(
            ServiceRecordRepository repository,
            BillingClient billingClient,
            EmailNotificationService emailNotificationService) {

        this.repository = repository;
        this.billingClient = billingClient;
        this.emailNotificationService = emailNotificationService;
    }

    public ServiceRecord createRecord(ServiceRecord record) {

        record.setStatus("COMPLETED");
        if (record.getEmailSent() == null) {
            record.setEmailSent(false);
        }
        if (record.getEmailStatus() == null) {
            record.setEmailStatus("PENDING");
        }

        ServiceRecord savedRecord =
                repository.save(record);

        BillingRequest billRequest =
                new BillingRequest();

        billRequest.setServiceRecordId(
                savedRecord.getId()
        );

        billRequest.setVehicleNumber(
                savedRecord.getVehicleNumber()
        );

        billRequest.setCustomerName(
                savedRecord.getCustomerName()
        );

        billRequest.setTechnicianName(
                savedRecord.getTechnicianName()
        );

        billRequest.setServiceType(
                savedRecord.getServiceType()
        );

        java.math.BigDecimal charge =
                savedRecord.getServiceCharge() != null
                        && savedRecord.getServiceCharge().compareTo(java.math.BigDecimal.ZERO) > 0
                        ? savedRecord.getServiceCharge()
                        : new java.math.BigDecimal("1000");

        savedRecord.setServiceCharge(charge);
        billRequest.setServiceCharge(charge);

        billingClient.createBill(billRequest);

        if (emailNotificationService != null) {
            try {
                emailNotificationService.sendCompletionNotification(savedRecord);
            } catch (Exception ignored) {
                // Notification errors must never invalidate the saved service record.
            }
        }

        return savedRecord;
    }

    public List<ServiceRecord> getAllRecords() {
        return repository.findAllByOrderByServiceDateDescIdDesc();
    }

    public List<ServiceRecord> getAllRecords(String vehicleNumber) {
        if (vehicleNumber != null && !vehicleNumber.isBlank()) {
            return repository.findByVehicleNumberIgnoreCaseOrderByServiceDateDescIdDesc(vehicleNumber.trim());
        }
        return getAllRecords();
    }

    public List<ServiceRecord> getRecordsForUser(String username) {
        return repository.findByCustomerNameOrderByServiceDateDescIdDesc(username);
    }

    public List<ServiceRecord> getRecordsForUser(String username, String vehicleNumber) {
        if (vehicleNumber != null && !vehicleNumber.isBlank()) {
            return repository.findByCustomerNameAndVehicleNumberIgnoreCaseOrderByServiceDateDescIdDesc(
                    username, vehicleNumber.trim());
        }
        return getRecordsForUser(username);
    }

    public ServiceRecord getRecordById(Long id) {

        return repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Service record not found"
                        )
                );
    }

    public void deleteRecord(Long id) {

        ServiceRecord record =
                getRecordById(id);

        repository.delete(record);
    }
}