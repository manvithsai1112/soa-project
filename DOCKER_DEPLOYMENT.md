# PrecisionAuto Care – Docker Deployment Guide

## 1. Prerequisites
- **Docker Desktop** (or Docker Engine + Docker Compose v2+)
- At least **4 GB–6 GB RAM** allocated to Docker (runs PostgreSQL, 6 Spring Boot services, and Nginx)

## 2. Docker Architecture
All containers run on the shared Docker Compose bridge network and communicate using Docker service names (no `localhost` between containers):

| Container | Service Name | Internal Port | Host Port | Database |
| :--- | :--- | :--- | :--- | :--- |
| `precision-postgres` | `postgres` | `5432` | `5434` | `precision_auth`, `precision_booking`, `precision_record`, `precision_billing` |
| `precision-eureka` | `eureka-server` | `8761` | `8761` | — |
| `precision-auth` | `auth-service` | `8084` | `8084` | `precision_auth` |
| `precision-booking` | `booking-service` | `8081` | `8081` | `precision_booking` |
| `precision-record` | `service-record` | `8082` | `8082` | `precision_record` |
| `precision-billing` | `billing-service` | `8083` | `8083` | `precision_billing` |
| `precision-gateway` | `api-gateway` | `8080` | `8080` | — |
| `precision-frontend` | `frontend` | `80` | `80`, `5173` | — |

- `frontend` (Nginx) serves the compiled React 19 + Vite bundle and proxies `/auth-service/`, `/booking-service/`, `/service-record/`, and `/billing-service/` to `http://api-gateway:8080/`.
- `api-gateway` routes requests via Eureka (`lb://AUTH-SERVICE`, `lb://BOOKING-SERVICE`, `lb://SERVICE-RECORD`, `lb://BILLING-SERVICE`).
- `infra/postgres/init-dbs.sql` initializes all four databases on first container startup.

### Multi-Stage Build Process (Render & GitHub Compatible)
Each backend `Dockerfile` builds its own JAR directly from source—**no prebuilt `target/*.jar` files are required in GitHub**:
1. **Build Stage (`maven:3.9.9-eclipse-temurin-17-alpine`)**:
   - Configures a fast Maven Central mirror (`maven-central.storage-download.googleapis.com`) to prevent `429 Too Many Requests` rate limits during parallel builds.
   - Copies `pom.xml` and runs `mvn dependency:go-offline -B` with BuildKit cache (`/root/.m2`) so dependencies are cached across builds.
   - Copies `src` and runs `mvn package -DskipTests -B`.
2. **Runtime Stage (`eclipse-temurin:17-jre-alpine`)**:
   - Copies only the compiled JAR from `/app/target/*.jar` to `/app/app.jar` and starts the Spring Boot service.

The frontend `Dockerfile` similarly uses a multi-stage `node:22-alpine` build (`npm ci && npm run build`) followed by `nginx:1.27-alpine`.

## 3. Configure Environment Variables
1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Edit `.env` with your desired PostgreSQL password, JWT secret (minimum 32 characters), and optional SMTP credentials (`MAIL_ENABLED=true`, `MAIL_USERNAME`, `MAIL_PASSWORD`).

## 4. Build and Start Containers
```powershell
docker compose up -d --build
```
Check container status:
```powershell
docker compose ps
```

## 5. Stop Containers
Stop containers (keeps database data):
```powershell
docker compose down
```
Stop containers and remove database volume (fresh reset):
```powershell
docker compose down -v
```

## 6. View Logs
All services:
```powershell
docker compose logs -f
```
Single service (e.g., `service-record` or `api-gateway`):
```powershell
docker compose logs -f service-record
```

## 7. Local URLs
- **Frontend Web App**: http://localhost:5173 (or http://localhost)
- **API Gateway**: http://localhost:8080
- **Eureka Service Registry**: http://localhost:8761

## 8. Troubleshooting
- **Docker daemon not running**: Start Docker Desktop and wait until the Linux Engine is running before executing `docker compose`.
- **Port conflict on `5433`, `8080`, `8081–8084`, `8761`, or `5173`**: Stop any locally running PostgreSQL, Spring Boot, or Vite processes using those ports before starting Docker Compose.
- **Database not initialized**: If you previously started `postgres` with an empty volume before `init-dbs.sql`, run `docker compose down -v` and then `docker compose up -d --build`.
- **Services not visible in Eureka immediately**: Spring Boot services take ~15–30 seconds after startup to register with `eureka-server`. Wait ~30 seconds and refresh http://localhost:8761.
