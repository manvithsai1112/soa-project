package com.precisionauto.record.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.precisionauto.record.dto.UserEmailResponse;

@FeignClient(name = "AUTH-SERVICE", url = "${AUTH_SERVICE_URL:}")
public interface AuthClient {

    @GetMapping("/auth/users/{username}/email")
    UserEmailResponse getUserEmail(@PathVariable("username") String username);
}
