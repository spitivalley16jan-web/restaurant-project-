# Savora — Admin Portal (Multi-Restaurant Food Delivery Marketplace)

A Pinterest-inspired **Admin Dashboard** for centralized control over customers, partner restaurants, food categories, orders, delivery partners, and revenue reports.

> **Shared Architecture Note:** This Admin Portal connects to the shared FastAPI + PostgreSQL backend in `../customer-portal/backend` and uses the shared `food_delivery_db` PostgreSQL database. Only the Admin Portal frontend is built here (customer, restaurant, and delivery portals are not duplicated here).

---

## Features & Pages

1. **Admin Login (`/login`)** — Secure JWT authentication strictly enforcing `role === "admin"`.
2. **Dashboard (`/`)** — Real-time PostgreSQL KPIs (Total Sales, Orders, Customers, Restaurants, Delivery Partners, Pending Approvals), 7-day Sales Overview bar chart, recent orders table, and admin activity feed.
3. **Customer Management (`/customers`)** — Search customers, inspect customer details (saved addresses & order history), and activate/deactivate accounts.
4. **Restaurant Management (`/restaurants`)** — View restaurants & submitted verification documents (`restaurant_documents`), approve pending applications, reject applications with recorded reasons, and activate/deactivate restaurants.
5. **Food Category Management (`/categories`)** — Add, edit, and view categories; prevents deletion of categories referenced by historical order items (`409 Conflict`).
6. **Order Management (`/orders`)** — View all orders, search by Order ID (`SAV-...`), filter by status, inspect full receipts & delivery partner assignment, and update order progress.
7. **Delivery Partner Management (`/delivery-partners`)** — Inspect delivery partners & assignments, approve/reject registrations, and activate/deactivate accounts.
8. **Reports (`/reports`)** — Daily orders (14-day chart), monthly orders table, total revenue, average order value, restaurant performance rankings, and order status summary.
9. **Admin Profile (`/profile`)** — Edit admin profile, change password, view timestamped `admin_audit_logs`, and log out.

---

## Shared Database Tables Used

- `users`
- `restaurants`
- `restaurant_documents`
- `food_categories`
- `food_items`
- `orders`
- `order_items`
- `payments`
- `delivery_partners`
- `delivery_assignments`
- `admin_audit_logs`

---

## Setup & Running Locally

### 1. Start the Shared Backend & PostgreSQL
From `../customer-portal/backend`:
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Swagger API documentation is available at: `http://127.0.0.1:8000/docs` (look under the **Admin Portal** tag).

### 2. Start the Admin Portal Frontend
```powershell
cd D:\ANTI GRAVITY\admin-portal
npm install
npm run dev -- --port 5174
```
Open `http://127.0.0.1:5174/` in your browser.

### Demo Admin Credentials
- **Email:** `admin@savora.com`
- **Password:** `admin123`
