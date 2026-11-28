package com.precisionauto.record.controller;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import com.precisionauto.record.entity.ServiceRecord;
import com.precisionauto.record.service.ServiceRecordService;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/records")
public class ServiceRecordController {

    private final ServiceRecordService service;

    public ServiceRecordController(ServiceRecordService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<ServiceRecord> createRecord(
            @RequestBody ServiceRecord record) {

        return ResponseEntity.ok(service.createRecord(record));
    }

    @GetMapping
    public List<ServiceRecord> getAllRecords(
            @RequestParam(required = false) String vehicleNumber,
            org.springframework.security.core.Authentication authentication) {

        boolean technician =
                authentication.getAuthorities()
                        .stream()
                        .anyMatch(a ->
                                Set.of("ROLE_TECHNICIAN", "ROLE_SERVICE_ADVISOR", "ROLE_ADMIN").contains(a.getAuthority()));

        if (technician) {
            return service.getAllRecords(vehicleNumber);
        }

        return service.getRecordsForUser(
                authentication.getName(),
                vehicleNumber
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getRecord(
            @PathVariable Long id,
            org.springframework.security.core.Authentication authentication) {

        ServiceRecord record = service.getRecordById(id);

        boolean technician =
                authentication.getAuthorities()
                        .stream()
                        .anyMatch(a ->
                                Set.of("ROLE_TECHNICIAN", "ROLE_SERVICE_ADVISOR", "ROLE_ADMIN").contains(a.getAuthority()));

        if (!technician &&
                !record.getCustomerName()
                        .equals(authentication.getName())) {

            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body("You are not allowed to access this service record");
        }

        return ResponseEntity.ok(record);
    }

    @DeleteMapping("/{id}")
    public String deleteRecord(@PathVariable Long id) {
        service.deleteRecord(id);
        return "Service record deleted successfully";
    }
}