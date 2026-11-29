# 🦈 Gymshark MERN Stack E-Commerce Platform

A complete, production-ready full-stack **MERN (MongoDB, Express, React, Node.js)** e-commerce application built on the official **Gymshark** design aesthetic.

---

## ⚡ Quick Start

```bash
npm run dev
```

- **Hankook City storefront:** http://localhost:5174
- **Customer account and sign-in:** http://localhost:5174/account.html
- **Admin sign-in and workspace:** http://localhost:5174/admin.html
- **Hankook API:** http://localhost:5050

To run the Gymshark storefront instead:

```bash
npm start
```

- **Gymshark frontend:** http://localhost:5173
- **Gymshark API:** http://localhost:5000

## Hankook City — Korean Food Store

The separate Hankook City storefront lives in `hankook-city/` and does not replace the Gymshark store. It uses the existing Express/MongoDB backend and React portal components for customer accounts, ordering, and the admin workspace.

Make sure MongoDB is running. Add the values from `backend/.env.example` to `backend/.env` without removing the settings already there. Generate a unique local JWT secret with:

```sh
openssl rand -base64 48
```

Set the generated value as `HANKOOK_JWT_SECRET` and choose your admin email and a unique password of at least 12 characters in `backend/.env`. Provision the admin account, then start the app:

```bash
npm run hankook:admin
npm run dev
```

At `/account.html`, customers can create an account, sign in, and view their order history. At `/admin.html`, sign in with the provisioned admin email and password to view order and revenue summaries, manage customer orders and statuses, and browse customer records. Customer registration is public; admin accounts can only be created or promoted through the provisioning command. The Hankook API runs on port 5050 by default, separately from the Gymshark API.

Hankook accounts and orders require a live MongoDB connection; they do not use the Gymshark demo fallback. Prices and dish names are validated against the shared Hankook menu data on the server. Add your own images to `hankook-city/images/` using the filenames listed in `hankook-city/images/README.txt`; local photos replace the sample images. Cart contents are saved in the browser until checkout.

---

## 📦 Project Architecture

```
Gymshark/
├── backend/                        ← Express.js REST API
│   ├── index.js                    ← API server entry point (Port 5000)
│   ├── package.json
│   ├── .env                        ← Environment configuration (PORT, MONGO_URI, JWT_SECRET)
│   └── src/
│       ├── connectToDb.js          ← MongoDB connection with fallback mode
│       ├── fallbackData.js         ← 52 authentic Gymshark fallback products
│       ├── seed.js                 ← MongoDB Seeder script
│       ├── models/                 ← Mongoose Schemas, including HankookUser and HankookOrder
│       └── routes/                 ← Gymshark routes and protected /api/hankook routes
├── frontend/                       ← React 19 + Vite SPA
│   ├── index.html                  ← Mount file with Montserrat fonts & FontAwesome
│   ├── vite.config.js              ← Vite build & proxy config
│   ├── package.json
│   ├── public/image/               ← 104 Gymshark product photos & banners
│   └── src/
│       ├── main.jsx
│       ├── App.jsx                 ← Router & global drawer layout
│       ├── context/ShopContext.jsx ← Shopping Bag, Wishlist, Auth & Filter state
│       ├── components/             ← Header, Footer, ProductCard, CartDrawer, WishlistDrawer, Modals
│       ├── pages/                  ← HomePage, MenPage, WomenPage, AccessoriesPage, ContactPage
│       └── styles/                 ← Exact original Gymshark CSS + App enhancements
├── html/                           ← Original HTML reference files
├── css/                            ← Original CSS reference files
├── start.js                        ← Concurrent process orchestrator
├── start.bat                       ← One-click Windows starter
├── package.json                    ← Root scripts runner
└── README.md                       ← Documentation
```

---

## 🛠️ Available npm Commands

From the root directory:

| Command | Action |
|---|---|
| `npm start` or `npm run dev` | Runs both backend and frontend concurrently |
| `npm run build` | Compiles the production frontend bundle into `frontend/dist/` |
| `npm run seed` | Re-seeds the MongoDB database with all 52 Gymshark products |
| `npm run backend` | Runs only the Express API server on port 5000 |
| `npm run frontend` | Runs only the Vite React dev server on port 5173 |
| `npm run hankook:admin` | Creates or updates the Hankook admin from `backend/.env` |

---

## ✨ Key Features

1. **52 Authentic Gymshark Products:** Pre-seeded across Men's, Women's, and Accessories with real images, fits, colors, prices, and star ratings.
2. **Interactive Shopping Bag:** Real-time quantity controls, subtotal computation, and free delivery progress meter (€75 threshold).
3. **Wishlist System:** Save any item with one click; move items seamlessly from wishlist to cart.
4. **Instant Search:** Live autocomplete dropdown across products, categories, fits, and colors.
5. **Dynamic Filtering & Sorting:** Sort by Price (Low to High / High to Low), Fit (Oversized, Slim, Regular, High Waisted), and Color.
6. **Checkout Simulation:** Complete multi-step order placement saving orders to `/api/orders`.
7. **User Authentication:** Sign in & registration modal with JWT token management.
8. **Contact Form:** Connected to `/api/contact` with instant confirmation alerts.
9. **Zero-Crash In-Memory Fallback:** The backend can run even if MongoDB service is stopped, seamlessly using pre-bundled fallback catalog data.
# Hankook-city
