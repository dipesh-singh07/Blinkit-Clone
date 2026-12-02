# 🛒 Blinkit Full-Stack Quick-Commerce Clone

A beginner-friendly **Quick-Commerce Grocery Delivery** web application inspired by Blinkit, built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **EJS**, **JWT HTTP-only cookies**, and **Vanilla CSS/JavaScript**.

---

## ✨ Features

- **Customer Storefront (`/`, `/products`, `/products/:id`):**
  - Category browsing, instant keyword search, and price/newest sorting.
  - Live stock badges (`In Stock`, `Low Stock`, `Out of Stock`).
  - Client-side `localStorage` shopping cart (`blinkit_cart`) with `[ ADD ]` / `[ - qty + ]` steppers, stock limits, and custom confirmation modals.
- **Checkout & Order Lifecycle (`/cart`, `/checkout`, `/orders`):**
  - Backend authoritative pricing and atomic stock verification/decrement on order placement.
  - Automatic stock restoration when an order is cancelled.
- **Account & Profile (`/register`, `/login`, `/dashboard`):**
  - `bcrypt` password hashing and JWT sessions in HTTP-only cookies (`SameSite=lax`).
  - Public registration creates `customer` accounts; customers can update their name and default delivery address from `/dashboard`.
- **Admin Portal (`/admin`):**
  - Store summary metrics (total orders, active orders, revenue, low-stock count).
  - Create/edit/delete products (including stock quantity) and categories (with product-link safety checks).
  - Update order statuses and assign delivery partners (`deliveryUser`).
- **Delivery Partner Portal (`/delivery`):**
  - View assigned or available confirmed/preparing orders and transition orders to `out_for_delivery` and `delivered` (with rider ownership checks).

---

## 🛠️ Tech Stack

- **Runtime & Framework:** Node.js, Express.js (`^4.19.2`)
- **Database:** MongoDB & Mongoose (`^8.4.1`)
- **Auth & Security:** `jsonwebtoken`, `bcrypt`, `cookie-parser`
- **Templating & UI:** EJS (`^3.1.10`), Vanilla CSS, Vanilla JavaScript
- **Dev Tools:** `dotenv`, `nodemon`

---

## 📁 Project Structure

```
Blinkit-Clone/
├── config/db.js                  # MongoDB connection (with optional local dev fallback)
├── controllers/
│   ├── authController.js         # Register, login, logout, dashboard & profile update
│   ├── productController.js      # Home, catalog, search, sort, product/category CRUD
│   ├── cartController.js         # Cart page & /api/cart, /cart/* endpoints
│   └── orderController.js        # Checkout stock validation, cancel restore, admin & delivery
├── middleware/
│   ├── auth.js                   # JWT auth & optionalAuth (API JSON 401 vs browser redirect)
│   ├── authorizeRoles.js         # Role-based access control
│   └── errorHandler.js           # Centralized JSON & HTML error handling
├── models/                       # User, Category, Product, Cart, Order
├── routers/                      # authRoutes, productRoutes, cartRoutes, orderRoutes
├── utils/
│   ├── cartHelper.js             # Shared pick() and getCartCount() helpers
│   └── seed.js                   # Sample categories, products, and demo accounts
├── public/css/style.css          # Responsive Blinkit theme, modals, toasts
├── public/js/script.js           # LocalStorage cart, modals, toasts, role dashboard actions
├── views/                        # EJS pages + partials + 404.ejs & error.ejs
├── .env.example
├── package.json
└── server.js
```

---

## ⚙️ Installation & Setup

### 1. Prerequisites
- Node.js (v18+)
- MongoDB (Atlas or local MongoDB Community Server)

### 2. Install Dependencies
```bash
cd Blinkit-Clone
npm install
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```

`.env` variables:
```env
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/blinkit?retryWrites=true&w=majority
MONGO_FALLBACK_URI=mongodb://127.0.0.1:27017/blinkit
JWT_SECRET=replace_with_a_strong_secret
```

### 4. Seed Sample Data
```bash
npm run seed
```

Demo accounts created by `npm run seed` (password for all: `password123`):
- **Customer:** `customer@blinkit.com`
- **Admin:** `admin@blinkit.com`
- **Delivery Partner:** `delivery@blinkit.com`

---

## 🚀 Running the Application

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

Open `http://localhost:3000` in your browser.
