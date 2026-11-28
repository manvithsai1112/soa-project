package com.precisionauto.booking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class ServiceRecordRequest {

    private String vehicleNumber;
    private String customerName;
    private String serviceType;
    private LocalDate serviceDate;
    private String technicianName;
    private String serviceDescription;
    private LocalDate nextRecommendedServiceDate;
    private BigDecimal serviceCharge;

    public ServiceRecordRequest() {
    }

    public String getVehicleNumber() {
        return vehicleNumber;
    }

    public void setVehicleNumber(String vehicleNumber) {
        this.vehicleNumber = vehicleNumber;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getServiceType() {
        return serviceType;
    }

    public void setServiceType(String serviceType) {
        this.serviceType = serviceType;
    }

    public LocalDate getServiceDate() {
        return serviceDate;
    }

    public void setServiceDate(LocalDate serviceDate) {
        this.serviceDate = serviceDate;
    }

    public String getTechnicianName() {
        return technicianName;
    }

    public void setTechnicianName(String technicianName) {
        this.technicianName = technicianName;
    }

    public String getServiceDescription() {
        return serviceDescription;
    }

    public void setServiceDescription(String serviceDescription) {
        this.serviceDescription = serviceDescription;
    }

    public LocalDate getNextRecommendedServiceDate() {
        return nextRecommendedServiceDate;
    }

    public void setNextRecommendedServiceDate(LocalDate nextRecommendedServiceDate) {
        this.nextRecommendedServiceDate = nextRecommendedServiceDate;
    }

    public BigDecimal getServiceCharge() {
        return serviceCharge;
    }

    public void setServiceCharge(BigDecimal serviceCharge) {
        this.serviceCharge = serviceCharge;
    }
}