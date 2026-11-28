package com.precisionauto.record.service;

import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import com.precisionauto.record.client.AuthClient;
import com.precisionauto.record.dto.UserEmailResponse;
import com.precisionauto.record.entity.ServiceRecord;
import com.precisionauto.record.repository.ServiceRecordRepository;

@Service
public class EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);

    private final AuthClient authClient;
    private final ServiceRecordRepository repository;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final boolean mailEnabled;
    private final String fromAddress;

    public EmailNotificationService(
            AuthClient authClient,
            ServiceRecordRepository repository,
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${app.mail.enabled:false}") boolean mailEnabled,
            @Value("${app.mail.from:noreply@precisionauto.local}") String fromAddress) {
        this.authClient = authClient;
        this.repository = repository;
        this.mailSenderProvider = mailSenderProvider;
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
    }

    /**
     * Sends a service completion email for the given record.
     * Prevents duplicate sends and catches all exceptions so email failures
     * never delete or invalidate the saved service record.
     */
    public void sendCompletionNotification(ServiceRecord record) {
        if (record == null) {
            return;
        }
        if (Boolean.TRUE.equals(record.getEmailSent())) {
            log.info("Skipping duplicate completion email for service record {}", record.getId());
            return;
        }

        try {
            UserEmailResponse userEmail = authClient.getUserEmail(record.getCustomerName());
            String recipient = userEmail != null ? userEmail.getEmail() : null;

            if (recipient == null || recipient.isBlank()) {
                log.info("No registered email found for customer '{}'; skipping email for record {}",
                        record.getCustomerName(), record.getId());
                record.setEmailSent(false);
                record.setEmailStatus("SKIPPED_NO_EMAIL");
                repository.save(record);
                return;
            }

            String subject = "PrecisionAuto Care - Service Completed (" + safe(record.getVehicleNumber()) + ")";
            String body = buildEmailBody(record);

            JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
            if (!mailEnabled || mailSender == null) {
                log.info("Mail delivery disabled (app.mail.enabled={}); prepared email to {} for record {}: {}",
                        mailEnabled, recipient, record.getId(), subject);
                record.setEmailSent(false);
                record.setEmailStatus("LOGGED_MAIL_DISABLED");
                repository.save(record);
                return;
            }

            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress);
            message.setTo(recipient.trim());
            message.setSubject(subject);
            message.setText(body);

            mailSender.send(message);

            record.setEmailSent(true);
            record.setEmailSentAt(LocalDateTime.now());
            record.setEmailStatus("SENT");
            repository.save(record);
            log.info("Completion email sent to {} for service record {}", recipient, record.getId());
        } catch (Exception ex) {
            log.error("Failed to send completion email for service record {}: {}",
                    record.getId(), ex.getMessage());
            record.setEmailSent(false);
            record.setEmailStatus("FAILED");
            try {
                repository.save(record);
            } catch (Exception saveEx) {
                log.error("Failed to persist email failure status for record {}: {}",
                        record.getId(), saveEx.getMessage());
            }
        }
    }

    private String buildEmailBody(ServiceRecord record) {
        StringBuilder sb = new StringBuilder();
        sb.append("Hello ").append(safe(record.getCustomerName())).append(",\n\n");
        sb.append("Your vehicle servicing at PrecisionAuto Care has been completed.\n\n");
        sb.append("Service Details:\n");
        sb.append("- Vehicle Registration Number: ").append(safe(record.getVehicleNumber())).append("\n");
        sb.append("- Service Date: ").append(record.getServiceDate() != null ? record.getServiceDate() : "N/A").append("\n");
        sb.append("- Service Type: ").append(safe(record.getServiceType())).append("\n");
        sb.append("- Technician Name: ").append(safe(record.getTechnicianName())).append("\n");
        sb.append("- Service Description: ").append(safe(record.getServiceDescription())).append("\n");
        if (record.getNextRecommendedServiceDate() != null) {
            sb.append("- Next Recommended Service Date: ").append(record.getNextRecommendedServiceDate()).append("\n");
        }
        if (record.getServiceCharge() != null) {
            java.math.BigDecimal tax = record.getServiceCharge().multiply(new java.math.BigDecimal("0.18"));
            java.math.BigDecimal total = record.getServiceCharge().add(tax);
            sb.append("- Service Charge: ₹").append(record.getServiceCharge()).append("\n");
            sb.append("- GST (18%): ₹").append(tax).append("\n");
            sb.append("- Total Bill Amount: ₹").append(total).append("\n");
        }
        sb.append("\nThank you for choosing PrecisionAuto Care!\n");
        return sb.toString();
    }

    private String safe(String value) {
        return (value == null || value.isBlank()) ? "N/A" : value;
    }
}
