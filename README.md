# PrecisionAuto Care – Vehicle Service Management System

Full-stack Service-Oriented Architecture (SOA) application built with Spring Boot microservices, Spring Cloud (Eureka + API Gateway + OpenFeign), PostgreSQL, JWT authentication, and a React + Vite frontend.

## Architecture & Services

| Service | `spring.application.name` | Port | Database (`localhost:5433`) |
| :--- | :--- | :--- | :--- |
| Eureka Server | `eureka-server` | `8761` | — |
| API Gateway | `API-GATEWAY` | `8080` | — |
| Booking Service | `BOOKING-SERVICE` | `8081` | `precision_booking` |
| Service Record | `SERVICE-RECORD` | `8082` | `precision_record` |
| Billing Service | `BILLING-SERVICE` | `8083` | `precision_billing` |
| Auth Service (`jwt-demo`) | `AUTH-SERVICE` | `8084` | `precision_auth` |
| Frontend | React + Vite | `5173` | — |

## Key Features
- **Role-Based JWT Authentication** (`CUSTOMER`, `TECHNICIAN`, `SERVICE_ADVISOR`, `ADMIN`)
- **Bay-Aware Appointment Booking** with conflict detection
- **Booking → Service Record → Billing Workflow** via OpenFeign + `FeignAuthInterceptor`
- **Vehicle Service History** on Customer Dashboard & `/records` with per-vehicle filtering
- **Automatic Email Notifications** on service completion (with duplicate prevention & non-blocking failure handling)
- **Automatic Invoice Generation** with 18% GST calculation and printable receipts

## Running with Docker Compose (Recommended)
```bash
docker compose up -d --build
```
- Web Application: `http://localhost` (and `http://localhost:5173`)
- API Gateway: `http://localhost:8080`
- Eureka Dashboard: `http://localhost:8761`

## Cloud Deployment with Terraform (AWS EC2 + Docker)
```bash
cd terraform
terraform init
terraform apply -auto-approve
```
Terraform provisions an Ubuntu EC2 instance, installs Docker & Docker Compose, clones this repository, and prints the live `application_url`.

## Running Locally (Without Docker)
1. Start PostgreSQL on port `5433` with databases: `precision_auth`, `precision_booking`, `precision_record`, `precision_billing`.
2. Start `EurekaServer` (`8761`), then `ApiGateway` (`8080`), `jwt-demo` (`8084`), `BookingService` (`8081`), `ServiceRecord` (`8082`), and `BillingService` (`8083`) using `.\mvnw.cmd spring-boot:run`.
   - To enable live SMTP emails in `ServiceRecord`, set `MAIL_ENABLED=true`, `MAIL_USERNAME`, and `MAIL_PASSWORD`.
3. Start the frontend:
   ```bash
   cd precision-auto-frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.
