package com.precisionauto.booking.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.precisionauto.booking.dto.ServiceRecordRequest;

@FeignClient(name = "SERVICE-RECORD", url = "${SERVICE_RECORD_URL:}")
public interface ServiceRecordClient {

    @PostMapping("/records")
    Object createServiceRecord(
            @RequestBody ServiceRecordRequest request
    );
}