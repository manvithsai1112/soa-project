package com.precisionauto.billing.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;

import com.precisionauto.billing.entity.Billing;
import com.precisionauto.billing.repository.BillingRepository;

@Service
public class BillingService {

    private final BillingRepository repository;

    public BillingService(BillingRepository repository) {
        this.repository = repository;
    }

    public Billing createBill(Billing bill) {

        if (bill.getServiceRecordId() != null) {
            Billing existing = repository.findFirstByServiceRecordId(bill.getServiceRecordId())
                    .orElse(null);
            if (existing != null) {
                return existing;
            }
        }

        if (bill.getServiceCharge() == null) {
            bill.setServiceCharge(
                    new BigDecimal("1000")
            );
        }

        BigDecimal taxRate =
                new BigDecimal("0.18");

        BigDecimal tax =
                bill.getServiceCharge()
                        .multiply(taxRate);

        BigDecimal total =
                bill.getServiceCharge()
                        .add(tax);

        bill.setTax(tax);
        bill.setTotalAmount(total);
        bill.setInvoiceDate(LocalDate.now());
        bill.setStatus("GENERATED");

        return repository.save(bill);
    }
    public List<Billing> getAllBills() {
        return repository.findAllByOrderByInvoiceDateDescIdDesc();
    }

    public List<Billing> getBillsForUser(String username) {
        return repository.findByCustomerNameOrderByInvoiceDateDescIdDesc(username);
    }
    public Billing getBillById(Long id) {

        return repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Bill not found"
                        )
                );
    }

    public void deleteBill(Long id) {

        Billing bill =
                getBillById(id);

        repository.delete(bill);
    }
}