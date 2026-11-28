package com.precisionauto.billing.controller;

import com.precisionauto.billing.entity.Billing;
import com.precisionauto.billing.service.BillingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/billing")
public class BillingController {

    private final BillingService service;

    public BillingController(BillingService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Billing> createBill(
            @RequestBody Billing bill) {

        return ResponseEntity.ok(service.createBill(bill));
    }

    @GetMapping
    public List<Billing> getAllBills(
            org.springframework.security.core.Authentication authentication) {

        boolean technician =
                authentication.getAuthorities()
                        .stream()
                        .anyMatch(a ->
                                Set.of("ROLE_TECHNICIAN", "ROLE_SERVICE_ADVISOR", "ROLE_ADMIN").contains(a.getAuthority()));

        if (technician) {
            return service.getAllBills();
        }

        return service.getBillsForUser(
                authentication.getName()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getBill(
            @PathVariable Long id,
            org.springframework.security.core.Authentication authentication) {

        Billing bill = service.getBillById(id);

        boolean technician =
                authentication.getAuthorities()
                        .stream()
                        .anyMatch(a ->
                                Set.of("ROLE_TECHNICIAN", "ROLE_SERVICE_ADVISOR", "ROLE_ADMIN").contains(a.getAuthority()));

        if (!technician &&
                !bill.getCustomerName()
                        .equals(authentication.getName())) {

            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body("You are not allowed to access this invoice");
        }

        return ResponseEntity.ok(bill);
    }

    @DeleteMapping("/{id}")
    public String deleteBill(@PathVariable Long id) {
        service.deleteBill(id);
        return "Bill deleted successfully";
    }
}