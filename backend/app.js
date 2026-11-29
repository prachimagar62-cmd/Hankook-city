import express, { json } from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import connectToDb from "./src/connectToDb.js";
import productRoutes from "./src/routes/productRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import orderRoutes from "./src/routes/orderRoutes.js";
import contactRoutes from "./src/routes/contactRoutes.js";
import hankookAuthRoutes from "./src/routes/hankookAuthRoutes.js";
import hankookOrderRoutes from "./src/routes/hankookOrderRoutes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(json());

let connectionPromise;
app.use(async (req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();

  connectionPromise ??= connectToDb().finally(() => {
    connectionPromise = undefined;
  });

  if (req.path.startsWith("/api/hankook/")) {
    await connectionPromise;
  } else {
    void connectionPromise;
  }
  next();
});

const imagePath = path.join(__dirname, "..", "html", "image");
app.use("/image", express.static(imagePath));

app.use("/api/products", productRoutes);
app.use("/api/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/hankook/auth", hankookAuthRoutes);
app.use("/api/hankook/orders", hankookOrderRoutes);

app.get("/api/health", (_req, res) => {
  res.json({
    status: "online",
    app: "Gymshark MERN Stack Backend",
    timestamp: new Date().toISOString(),
  });
});

app.get("/", (_req, res) => {
  res.json({
    message: "Gymshark MERN API is running!",
    endpoints: {
      products: "/api/products",
      users: "/api/users",
      orders: "/api/orders",
      contact: "/api/contact",
      health: "/api/health",
    },
  });
});

export default app;
