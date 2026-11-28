package com.precisionauto.record;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import com.precisionauto.record.client.AuthClient;
import com.precisionauto.record.dto.UserEmailResponse;
import com.precisionauto.record.entity.ServiceRecord;
import com.precisionauto.record.repository.ServiceRecordRepository;
import com.precisionauto.record.service.EmailNotificationService;

@ExtendWith(MockitoExtension.class)
class EmailNotificationServiceTest {

    @Mock
    private AuthClient authClient;

    @Mock
    private ServiceRecordRepository repository;

    @Mock
    private ObjectProvider<JavaMailSender> mailSenderProvider;

    @Mock
    private JavaMailSender mailSender;

    private ServiceRecord sampleRecord() {
        ServiceRecord record = new ServiceRecord();
        record.setId(1L);
        record.setVehicleNumber("AP39XY7890");
        record.setCustomerName("Arjun");
        record.setServiceType("General Service");
        record.setServiceDate(LocalDate.of(2026, 11, 29));
        record.setTechnicianName("Alex");
        record.setServiceDescription("Oil and filter replaced");
        record.setNextRecommendedServiceDate(LocalDate.of(2027, 5, 29));
        record.setStatus("COMPLETED");
        record.setEmailSent(false);
        return record;
    }

    @Test
    void shouldSendEmailWhenEnabledAndCustomerHasEmail() {
        EmailNotificationService service = new EmailNotificationService(
                authClient, repository, mailSenderProvider, true, "noreply@precisionauto.local");

        ServiceRecord record = sampleRecord();
        UserEmailResponse resp = new UserEmailResponse();
        resp.setUsername("Arjun");
        resp.setEmail("arjun@example.com");

        when(authClient.getUserEmail("Arjun")).thenReturn(resp);
        when(mailSenderProvider.getIfAvailable()).thenReturn(mailSender);

        service.sendCompletionNotification(record);

        verify(mailSender).send(any(SimpleMailMessage.class));
        assertTrue(record.getEmailSent());
        assertEquals("SENT", record.getEmailStatus());
        assertNotNull(record.getEmailSentAt());
        verify(repository).save(record);
    }

    @Test
    void shouldPreventDuplicateEmailWhenAlreadySent() {
        EmailNotificationService service = new EmailNotificationService(
                authClient, repository, mailSenderProvider, true, "noreply@precisionauto.local");

        ServiceRecord record = sampleRecord();
        record.setEmailSent(true);

        service.sendCompletionNotification(record);

        verify(authClient, never()).getUserEmail(any());
        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void shouldSkipWhenCustomerEmailIsMissing() {
        EmailNotificationService service = new EmailNotificationService(
                authClient, repository, mailSenderProvider, true, "noreply@precisionauto.local");

        ServiceRecord record = sampleRecord();
        UserEmailResponse resp = new UserEmailResponse();
        resp.setUsername("Arjun");
        resp.setEmail(null);

        when(authClient.getUserEmail("Arjun")).thenReturn(resp);

        service.sendCompletionNotification(record);

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
        assertFalse(record.getEmailSent());
        assertEquals("SKIPPED_NO_EMAIL", record.getEmailStatus());
        verify(repository).save(record);
    }

    @Test
    void shouldNotThrowWhenMailSenderFails() {
        EmailNotificationService service = new EmailNotificationService(
                authClient, repository, mailSenderProvider, true, "noreply@precisionauto.local");

        ServiceRecord record = sampleRecord();
        UserEmailResponse resp = new UserEmailResponse();
        resp.setUsername("Arjun");
        resp.setEmail("arjun@example.com");

        when(authClient.getUserEmail("Arjun")).thenReturn(resp);
        when(mailSenderProvider.getIfAvailable()).thenReturn(mailSender);
        doThrow(new MailSendException("SMTP down")).when(mailSender).send(any(SimpleMailMessage.class));

        service.sendCompletionNotification(record);

        assertFalse(record.getEmailSent());
        assertEquals("FAILED", record.getEmailStatus());
        verify(repository).save(record);
    }
}
