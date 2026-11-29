package com.precisionauto.record.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.precisionauto.record.dto.BillingRequest;

@FeignClient(name = "BILLING-SERVICE", url = "${BILLING_SERVICE_URL:}")
public interface BillingClient {

    @PostMapping("/billing")
    Object createBill(@RequestBody BillingRequest request);
}