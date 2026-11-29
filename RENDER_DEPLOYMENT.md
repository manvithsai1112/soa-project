# PrecisionAuto Care – Render Free Plan Deployment Guide

## 1. Render Free Plan Architecture
On Render's Free plan, web services sleep after 15 minutes of inactivity and share 750 free instance hours/month. Therefore:
- **EurekaServer is NOT deployed on Render** (`EUREKA_ENABLED=false` on all backend services).
- **ApiGateway** routes directly to each backend service's public `https://<service>.onrender.com` URL.
- **BookingService** and **ServiceRecord** call downstream services via OpenFeign direct `url` properties (`SERVICE_RECORD_URL`, `AUTH_SERVICE_URL`, `BILLING_SERVICE_URL`).
- **Frontend** is deployed as a **Render Static Site** (always awake, free CDN, zero sleep time) with `VITE_API_BASE_URL` pointing to `ApiGateway`.
- **Local Docker Compose** continues to use `EUREKA_ENABLED=true` and `lb://` service discovery unchanged.

## 2. Service Creation Order
Deploy in this exact order so downstream URLs are known when configuring upstream services:
1. **PostgreSQL** (`precision-auto-db`, already created with `precision_auth`, `precision_booking`, `precision_record`, `precision_billing`)
2. **Auth Service** (`jwt-demo`) — Docker Web Service
3. **Billing Service** (`BillingService`) — Docker Web Service
4. **Service Record** (`ServiceRecord`) — Docker Web Service (needs `AUTH_SERVICE_URL` and `BILLING_SERVICE_URL`)
5. **Booking Service** (`BookingService`) — Docker Web Service (needs `SERVICE_RECORD_URL`)
6. **API Gateway** (`ApiGateway`) — Docker Web Service (needs all 4 backend URLs + `CORS_ALLOWED_ORIGINS` updated after step 7)
7. **Frontend** (`precision-auto-frontend`) — **Static Site** (needs `VITE_API_BASE_URL` = API Gateway URL)
8. **Update `CORS_ALLOWED_ORIGINS`** on **API Gateway** to `https://<your-frontend>.onrender.com`

## 3. Build Contexts & Dockerfile Paths
| Render Service | Type | Root Directory (Build Context) | Dockerfile Path |
| :--- | :--- | :--- | :--- |
| Auth Service | Web Service (Docker) | `precision-auto-backend/jwt-demo` | `Dockerfile` |
| Billing Service | Web Service (Docker) | `precision-auto-backend/BillingService` | `Dockerfile` |
| Service Record | Web Service (Docker) | `precision-auto-backend/ServiceRecord` | `Dockerfile` |
| Booking Service | Web Service (Docker) | `precision-auto-backend/BookingService` | `Dockerfile` |
| API Gateway | Web Service (Docker) | `precision-auto-backend/ApiGateway` | `Dockerfile` |
| Frontend | Static Site | `precision-auto-frontend` | Build: `npm install && npm run build`, Publish: `dist` |

> **Important**: For the Static Site, add a Rewrite Rule in Render (**Redirects/Rewrites**): Source `/*` → Destination `/index.html` (Action: **Rewrite**) so React Router routes (`/dashboard`, `/bookings`, `/records`, `/invoices`) work on page refresh.
