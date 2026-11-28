package com.precisionauto.billing.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.precisionauto.billing.entity.Billing;

public interface BillingRepository extends JpaRepository<Billing, Long> {

    List<Billing> findByCustomerName(String customerName);

    List<Billing> findByCustomerNameOrderByInvoiceDateDescIdDesc(String customerName);

    List<Billing> findAllByOrderByInvoiceDateDescIdDesc();

    Optional<Billing> findFirstByServiceRecordId(Long serviceRecordId);
}