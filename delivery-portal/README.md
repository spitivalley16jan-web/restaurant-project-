# Savora — Delivery Partner Portal

A Pinterest-inspired mobile-friendly **Delivery Partner Dashboard** for viewing available pickup assignments, accepting deliveries, updating live delivery milestones, tracking history, and reviewing earnings.

> **Shared Architecture Note:** Connects to the shared FastAPI + PostgreSQL backend in `../customer-portal/backend` (`food_delivery_db`).

---

## Features & Pages

1. **Delivery Partner Registration (`/register`)** — Submit full name, email, phone, password, address, city, vehicle type, and vehicle registration number (`approval_status = "pending"` until approved by an Administrator).
2. **Delivery Partner Login (`/login`)** — JWT authentication restricted to `role == "delivery_partner"`.
3. **Dashboard (`/`)** — Today's deliveries, completed deliveries, pending deliveries, total earnings, and an Online/Offline availability switch.
4. **Delivery Assignments (`/assignments`)** — View orders ready for pickup with restaurant name & address, customer name & delivery address, order ID, delivery fee, and exclusive **Accept Assignment** action (`409 Conflict` if already claimed by another partner).
5. **Active Delivery (`/active`)** — Step-by-step progression: **Mark as Picked Up** → **Mark Out for Delivery** → **Mark as Delivered** (cannot mark delivered before pickup; every transition is stored in `order_status_history`).
6. **Delivery History (`/history`)** — Completed deliveries with order details, delivery timestamps, and earnings per trip.
7. **Earnings (`/earnings`)** — 14-day daily earnings chart, weekly earnings, total earnings, and completed delivery count calculated from completed deliveries.
8. **Profile (`/profile`)** — Update personal & vehicle details, change password, and log out.

---

## Business Rules Enforced

- Delivery partners must be approved by an administrator before accepting or updating deliveries.
- Only the assigned delivery partner can update a delivery (`403 Forbidden` otherwise).
- A delivery assignment cannot be accepted by multiple partners (`409 Conflict` with row-level lock).
- A delivery cannot be marked delivered before pickup (`400 Bad Request`).
- All delivery status transitions are recorded in `order_status_history`.
- Earnings are calculated strictly from completed deliveries (`order.delivery_fee`).
- Delivery partners cannot modify customer orders or restaurant menus.

---

## Setup & Running Locally

### 1. Start the Shared Backend & PostgreSQL
From `../customer-portal/backend`:
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Swagger API documentation: `http://127.0.0.1:8000/docs` (under **Delivery Partner Portal**).

### 2. Start the Delivery Partner Portal
```powershell
cd D:\ANTI GRAVITY\delivery-portal
npm install
npm run dev -- --port 5176
```
Open `http://127.0.0.1:5176/` in your browser.

### Demo Delivery Partner Credentials (Approved Rider)
- **Email:** `lucas.rider@savora.com`
- **Password:** `delivery123`
