# Savora — Restaurant Management Portal

A Pinterest-inspired **Restaurant Partner Dashboard** for managing restaurant profiles, food photography & menus, incoming kitchen orders, and daily/monthly sales reports.

> **Shared Architecture Note:** This portal connects to the shared FastAPI + PostgreSQL backend in `../customer-portal/backend` and uses the shared `food_delivery_db` database.

---

## Features & Pages

1. **Restaurant Registration (`/register`)** — Register owner & restaurant details (`approval_status = "pending"`, hidden from Customer Portal until approved by an Administrator).
2. **Restaurant Login (`/login`)** — JWT authentication restricted to `role == "restaurant_owner"`.
3. **Dashboard (`/`)** — Total orders, today's orders, completed orders, pending orders, total sales, recent orders, and admin approval status banner.
4. **Restaurant Profile (`/profile`)** — Edit restaurant name, cuisine, description, address, phone, cover/banner image (URL or local file upload), opening hours, and open/closed toggle.
5. **Food Menu Management (`/menu`)** — Add dishes, upload food images (PNG/JPG/WEBP or URL), select category, set backend-validated prices, edit dishes, toggle availability, and remove dishes while preserving historical `order_items`.
6. **Order Management (`/orders`)** — View incoming orders, inspect details & status timeline, confirm Accept or Reject with clear dialogs, mark Preparing, and mark Ready for Pickup.
7. **Sales Reports (`/reports`)** — 14-day Daily Sales chart, Monthly Sales table, Total Completed Orders, and Best-Selling Dishes ranking.
8. **Account Settings (`/settings`)** — View account information, change password, and log out.

---

## Shared Database Tables Used

- `users`
- `restaurants`
- `restaurant_documents`
- `food_categories`
- `food_items`
- `food_images`
- `orders`
- `order_items`
- `payments`
- `order_status_history`

---

## Setup & Running Locally

### 1. Start the Shared Backend & PostgreSQL
From `../customer-portal/backend`:
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Swagger API documentation: `http://127.0.0.1:8000/docs` (see **Restaurant Portal** endpoints).

### 2. Start the Restaurant Partner Portal
```powershell
cd D:\ANTI GRAVITY\restaurant-portal
npm install
npm run dev -- --port 5175
```
Open `http://127.0.0.1:5175/` in your browser.

### Demo Partner Credentials (Approved Kitchen)
- **Email:** `marco@osteriaterracotta.com`
- **Password:** `restaurant123`
