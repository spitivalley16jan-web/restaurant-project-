# Savora — Customer Food Delivery Portal

A Pinterest-inspired multi-restaurant **Customer Food Delivery Portal** built with **React (Vite + Tailwind CSS)** and **Python FastAPI + PostgreSQL**.

> **Scope Note:** This repository implements **only the Customer Portal** (home discovery feed, restaurant directory, restaurant menus, shopping cart, checkout, order history/cancellation, and customer profile/address management). Admin, restaurant, and delivery rider portals are intentionally excluded.

---

## Key Features

### Frontend (Pinterest-Inspired Editorial UI)
- **Warm Cream, Terracotta & Soft Peach Palette** with `Fraunces` editorial headings and `Plus Jakarta Sans` UI typography.
- **Home Discovery Page (`/`)**: Location selector, live food & restaurant search, horizontal food category strip, promotional editorial hero, trending food collections, popular restaurants, and a **Pinterest-style masonry grid** of recommended dishes with quick **Add to Cart**.
- **Restaurant Listing (`/restaurants`)**: Search and filter by neighborhood, food category, minimum rating (`4.8+`), delivery speed (`Under 30 mins`), and sort order (`Top Rated`, `Fastest Delivery`, `Lowest Delivery Fee`).
- **Restaurant Details (`/restaurants/:id`)**: Full restaurant banner, ratings, delivery estimates, delivery fee, minimum order, category tabs, and menu cards with live cart quantity indicators.
- **Shopping Cart (`/cart`)**: Add/remove items, adjust quantities, clear cart, backend-computed subtotal/delivery fee/total, and a confirmation modal enforcing the **single-restaurant-per-cart** rule.
- **Checkout (`/checkout`)**: Authenticated checkout flow with saved address selection, inline new address creation, **Cash on Delivery** and **Demo Online Payment** options, kitchen/rider notes, and backend price verification.
- **My Orders (`/orders`)**: Order history with status badges, expandable itemized receipts, delivery address snapshot, payment reference, and order cancellation for eligible statuses (`pending`, `confirmed`).
- **User Profile (`/profile`)**: Update personal details, manage saved delivery addresses (add, set default, delete), change password, and log out.
- **Authentication (`/login`, `/register`)**: JWT-based login & registration with automatic syncing of guest cart items on sign-in.

### Backend (FastAPI + SQLAlchemy + PostgreSQL)
- **10 PostgreSQL Tables**:
  1. `users`
  2. `customer_addresses`
  3. `restaurants`
  4. `food_categories`
  5. `food_items`
  6. `carts`
  7. `cart_items`
  8. `orders`
  9. `order_items`
  10. `payments`
- **Enforced Business Rules**:
  - Customers must register or log in before checkout.
  - A cart can contain items from **only one restaurant** at a time (`409 Conflict` prompt if switching kitchens).
  - Order subtotals, delivery fees, and totals are calculated strictly on the backend from database records (frontend prices are never trusted).
  - Unique human-readable order numbers (`SAV-YYYYMMDD-XXXXXX`) are generated on checkout.
  - Customers can access and cancel **only their own orders**, and cannot modify restaurant or admin records.

---

## Project Structure

```text
customer-portal/
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── main.py              # FastAPI app, CORS, table creation & auto-seed
│       ├── config.py            # Environment settings
│       ├── database.py          # SQLAlchemy engine & session dependency
│       ├── models.py            # 10 PostgreSQL ORM models
│       ├── schemas.py           # Pydantic request/response schemas
│       ├── auth.py              # bcrypt hashing & JWT verification
│       ├── seed.py              # Idempotent sample restaurants, dishes & demo user
│       └── routers/
│           ├── auth_router.py
│           ├── user_router.py
│           ├── catalog_router.py
│           ├── cart_router.py
│           └── order_router.py
└── frontend/
    ├── .env.example
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── CartContext.jsx
        │   ├── LocationContext.jsx
        │   └── ToastContext.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── Footer.jsx
        │   ├── FoodPinCard.jsx
        │   ├── RestaurantCard.jsx
        │   ├── ReplaceCartModal.jsx
        │   ├── LoadingSpinner.jsx
        │   └── ToastContainer.jsx
        └── pages/
            ├── HomePage.jsx
            ├── RestaurantsPage.jsx
            ├── RestaurantDetailPage.jsx
            ├── CartPage.jsx
            ├── CheckoutPage.jsx
            ├── OrdersPage.jsx
            ├── ProfilePage.jsx
            ├── LoginPage.jsx
            └── RegisterPage.jsx
```

---

## Local Setup Instructions

### Prerequisites
- **Python 3.11+**
- **Node.js 18+** & **npm**
- **PostgreSQL 14+**

### 1. Create the PostgreSQL Database
Open `psql` or pgAdmin and create the database:
```sql
CREATE DATABASE food_delivery_db;
```

### 2. Backend Setup (FastAPI)
```bash
cd backend

# Create and activate virtual environment
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env and set DATABASE_URL to your PostgreSQL credentials:
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/food_delivery_db

# Start FastAPI server (auto-creates tables and seeds sample data on first boot)
uvicorn app.main:app --reload --port 8000
```

Interactive Swagger docs will be available at: `http://localhost:8000/docs`

### 3. Frontend Setup (React + Vite)
```bash
cd frontend

# Install packages
npm install

# Start Vite development server
npm run dev
```

Open `http://localhost:5173` in your browser. (Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.)

### Quick Start on Windows (All-in-One Script)
If you use the local PostgreSQL 16 installation in `%LOCALAPPDATA%\Programs\PostgreSQL16`, you can launch PostgreSQL, FastAPI, and Vite together via:
```powershell
powershell -ExecutionPolicy Bypass -File .\start-local.ps1
```

### Demo Customer Credentials
- **Email:** `maya@savora.com`
- **Password:** `customer123`

---

## API Documentation

Base URL: `http://localhost:8000`  
Protected endpoints require header: `Authorization: Bearer <access_token>`

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check (`{"status": "ok"}`) |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new customer (`full_name`, `email`, `phone`, `password`) and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate customer (`email`, `password`) and return JWT |
| `POST` | `/api/auth/logout` | Bearer | Acknowledge logout so client discards token |

### Profile & Addresses (`/api/users`, `/api/addresses`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/me` | Bearer | Get current customer's profile |
| `PUT` | `/api/users/me` | Bearer | Update `full_name` and `phone` |
| `PUT` | `/api/users/me/password` | Bearer | Change password (`current_password`, `new_password`) |
| `GET` | `/api/addresses` | Bearer | List customer's saved delivery addresses |
| `POST` | `/api/addresses` | Bearer | Create a new delivery address |
| `PUT` | `/api/addresses/{id}` | Bearer | Update an existing delivery address |
| `DELETE` | `/api/addresses/{id}` | Bearer | Delete a saved delivery address |

### Catalog & Discovery (`/api`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/locations` | Public | List available delivery neighborhoods/cities |
| `GET` | `/api/categories` | Public | List ordered food categories |
| `GET` | `/api/restaurants` | Public | Search/filter restaurants (`search`, `city`, `cuisine`, `category`, `min_rating`, `max_delivery_time`, `popular_only`, `sort`) |
| `GET` | `/api/restaurants/{id}` | Public | Get restaurant details, categories, and menu items |
| `GET` | `/api/foods` | Public | List food items for Pinterest masonry grid (`search`, `category`, `collection`, `city`, `restaurant_id`, `recommended_only`, `vegetarian_only`) |
| `GET` | `/api/foods/{id}` | Public | Get details for a single food item |

### Shopping Cart (`/api/cart`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/cart` | Bearer | Retrieve cart with backend-calculated `subtotal`, `delivery_fee`, and `total_amount` |
| `POST` | `/api/cart/items` | Bearer | Add item (`food_item_id`, `quantity`, `replace_cart`). Returns `409` if cart has items from another restaurant and `replace_cart` is `false` |
| `PUT` | `/api/cart/items/{item_id}` | Bearer | Update item quantity (`0` removes item) |
| `DELETE` | `/api/cart/items/{item_id}` | Bearer | Remove a single item from cart |
| `DELETE` | `/api/cart` | Bearer | Clear entire cart |

### Checkout & Orders (`/api/orders`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders/checkout` | Bearer | Place order (`address_id`, `payment_method`: `cash_on_delivery` or `demo_online`, `special_instructions`). Computes totals server-side, creates `orders`, `order_items`, `payments`, and clears cart |
| `GET` | `/api/orders` | Bearer | List authenticated customer's own orders (newest first) |
| `GET` | `/api/orders/{id}` | Bearer | Get single order detail (owner only) |
| `POST` | `/api/orders/{id}/cancel` | Bearer | Cancel eligible order (`pending` or `confirmed`) and refund demo online payment if paid |
