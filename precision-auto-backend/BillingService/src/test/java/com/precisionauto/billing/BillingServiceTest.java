package com.precisionauto.billing;


import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.precisionauto.billing.entity.Billing;
import com.precisionauto.billing.repository.BillingRepository;
import com.precisionauto.billing.service.BillingService;
@ExtendWith(MockitoExtension.class)
class BillingServiceTest {

    @Mock
    private BillingRepository repository;

    @InjectMocks
    private BillingService billingService;

    @Test
    void shouldGenerateBillWithTaxAndTotal() {

        Billing bill = new Billing();

        bill.setCustomerName("Test User");
        bill.setVehicleNumber("TEST123");
        bill.setServiceType("General Service");
        bill.setServiceCharge(new BigDecimal("1000"));

        when(repository.save(any(Billing.class)))
                .thenReturn(bill);

        Billing result =
                billingService.createBill(bill);

        assertEquals(
                new BigDecimal("1000"),
                result.getServiceCharge()
        );

        assertEquals(
                new BigDecimal("180.00"),
                result.getTax()
        );

        assertEquals(
                new BigDecimal("1180.00"),
                result.getTotalAmount()
        );

        assertEquals(
                "GENERATED",
                result.getStatus()
        );

        verify(repository)
                .save(bill);
    }
    @Test
    void shouldSetDefaultServiceChargeWhenMissing() {

        Billing bill = new Billing();

        bill.setCustomerName("Default Charge Test");
        bill.setVehicleNumber("TEST456");
        bill.setServiceType("Oil Change");

        // Service charge intentionally not set

        when(repository.save(any(Billing.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Billing result =
                billingService.createBill(bill);

        assertEquals(
                new BigDecimal("1000"),
                result.getServiceCharge()
        );

        assertEquals(
                new BigDecimal("180.00"),
                result.getTax()
        );

        assertEquals(
                new BigDecimal("1180.00"),
                result.getTotalAmount()
        );

        assertEquals(
                "GENERATED",
                result.getStatus()
        );

        verify(repository)
                .save(bill);
    }
    @Test
    void shouldGetBillById() {

        Billing bill = new Billing();
        bill.setCustomerName("Test User");
        bill.setVehicleNumber("TEST789");

        when(repository.findById(1L))
                .thenReturn(java.util.Optional.of(bill));

        Billing result =
                billingService.getBillById(1L);

        assertEquals(
                "Test User",
                result.getCustomerName()
        );

        assertEquals(
                "TEST789",
                result.getVehicleNumber()
        );

        verify(repository)
                .findById(1L);
    }
    @Test
    void shouldThrowExceptionWhenBillNotFound() {

        when(repository.findById(999L))
                .thenReturn(java.util.Optional.empty());

        RuntimeException exception =
                assertThrows(
                        RuntimeException.class,
                        () -> billingService.getBillById(999L)
                );

        assertEquals(
                "Bill not found",
                exception.getMessage()
        );

        verify(repository)
                .findById(999L);
    }
}