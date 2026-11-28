package com.precisionauto.record;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.assertThrows;
import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.precisionauto.record.client.BillingClient;
import com.precisionauto.record.entity.ServiceRecord;
import com.precisionauto.record.repository.ServiceRecordRepository;
import com.precisionauto.record.service.EmailNotificationService;
import com.precisionauto.record.service.ServiceRecordService;

@ExtendWith(MockitoExtension.class)
class ServiceRecordServiceTest {

    @Mock
    private ServiceRecordRepository repository;

    @Mock
    private BillingClient billingClient;

    @Mock
    private EmailNotificationService emailNotificationService;

    @InjectMocks
    private ServiceRecordService serviceRecordService;

    @Test
    void shouldCreateCompletedServiceRecord() {

        ServiceRecord record = new ServiceRecord();

        record.setVehicleNumber("AP39XY7890");
        record.setCustomerName("Arjun");
        record.setServiceType("General Service");

        record.setStatus(null);

        when(repository.save(any(ServiceRecord.class)))
                .thenAnswer(invocation -> {

                    ServiceRecord saved =
                            invocation.getArgument(0);

                    saved.setId(1L);

                    return saved;
                });

        ServiceRecord result =
                serviceRecordService.createRecord(record);

        assertEquals(
                "COMPLETED",
                result.getStatus()
        );

        assertEquals(
                "AP39XY7890",
                result.getVehicleNumber()
        );

        assertEquals(
                "Arjun",
                result.getCustomerName()
        );

        verify(repository)
                .save(record);

        verify(billingClient)
                .createBill(any());
    }
    @Test
    void shouldSendCorrectBillingRequest() {

        ServiceRecord record = new ServiceRecord();

        record.setVehicleNumber("AP39XY7890");
        record.setCustomerName("Arjun");
        record.setServiceType("General Service");

        when(repository.save(any(ServiceRecord.class)))
                .thenAnswer(invocation -> {

                    ServiceRecord saved =
                            invocation.getArgument(0);

                    saved.setId(10L);

                    return saved;
                });

        serviceRecordService.createRecord(record);

        verify(billingClient).createBill(
                argThat(request ->
                        request.getServiceRecordId().equals(10L)
                        && request.getVehicleNumber().equals("AP39XY7890")
                        && request.getCustomerName().equals("Arjun")
                        && request.getServiceType().equals("General Service")
                        && request.getServiceCharge()
                                .equals(new BigDecimal("1000"))
                )
        );
    }
    @Test
    void shouldGetRecordById() {

        ServiceRecord record = new ServiceRecord();

        record.setVehicleNumber("AP39XY7890");
        record.setCustomerName("Arjun");
        record.setServiceType("General Service");

        when(repository.findById(1L))
                .thenReturn(java.util.Optional.of(record));

        ServiceRecord result =
                serviceRecordService.getRecordById(1L);

        assertEquals(
                "AP39XY7890",
                result.getVehicleNumber()
        );

        assertEquals(
                "Arjun",
                result.getCustomerName()
        );

        verify(repository)
                .findById(1L);
    }
    @Test
    void shouldThrowExceptionWhenRecordNotFound() {

        when(repository.findById(999L))
                .thenReturn(java.util.Optional.empty());

        RuntimeException exception =
                assertThrows(
                        RuntimeException.class,
                        () -> serviceRecordService.getRecordById(999L)
                );

        assertEquals(
                "Service record not found",
                exception.getMessage()
        );

        verify(repository)
                .findById(999L);
    }

    @Test
    void shouldKeepSavedRecordEvenIfEmailNotificationFails() {

        ServiceRecord record = new ServiceRecord();
        record.setVehicleNumber("AP39XY7890");
        record.setCustomerName("Arjun");
        record.setServiceType("General Service");

        when(repository.save(any(ServiceRecord.class)))
                .thenAnswer(invocation -> {
                    ServiceRecord saved = invocation.getArgument(0);
                    saved.setId(25L);
                    return saved;
                });

        doThrow(new RuntimeException("SMTP unavailable"))
                .when(emailNotificationService)
                .sendCompletionNotification(any(ServiceRecord.class));

        ServiceRecord result = serviceRecordService.createRecord(record);

        assertEquals(25L, result.getId());
        assertEquals("COMPLETED", result.getStatus());
        verify(billingClient).createBill(any());
        verify(emailNotificationService).sendCompletionNotification(result);
    }
}