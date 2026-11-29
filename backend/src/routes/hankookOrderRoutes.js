import { randomBytes } from "node:crypto";
import { Router } from "express";
import mongoose from "mongoose";
import HankookOrder from "../models/HankookOrder.js";
import HankookUser from "../models/HankookUser.js";
import { hankookMenuCatalog, legacyHankookDishIds } from "../data/hankookCatalog.js";
import { requireHankookAuth, requireHankookRole } from "../middleware/hankookAuth.js";

const router = Router();
const orderStatuses = ["Pending", "Confirmed", "Preparing", "Ready for pickup", "Completed", "Cancelled"];

export function buildOrderItems(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 30) return null;

  const quantities = new Map();
  for (const item of input) {
    if (!item || typeof item.dishId !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1) {
      return null;
    }
    const dishId = legacyHankookDishIds.get(item.dishId) || item.dishId;
    const quantity = (quantities.get(dishId) || 0) + item.quantity;
    if (quantity > 20 || !hankookMenuCatalog.has(dishId)) return null;
    quantities.set(dishId, quantity);
  }

  return [...quantities.entries()].map(([dishId, quantity]) => {
    const dish = hankookMenuCatalog.get(dishId);
    const lineTotal = Number((dish.price * quantity).toFixed(2));
    return { dishId, name: dish.name, unitPrice: dish.price, quantity, lineTotal };
  });
}

router.post("/", requireHankookAuth, requireHankookRole("customer"), async (req, res) => {
  const items = buildOrderItems(req.body?.items);
  if (!items) {
    return res.status(400).json({ message: "Choose valid menu items and quantities to place your order." });
  }

  const deliveryType = req.body?.deliveryType;
  if (!["Delivery", "Pickup"].includes(deliveryType)) {
    return res.status(400).json({ message: "Choose delivery or pickup." });
  }

  const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
  if (phone.length < 7 || phone.length > 30) {
    return res.status(400).json({ message: "Enter a valid phone number." });
  }

  let deliveryAddress;
  if (deliveryType === "Delivery") {
    const street = typeof req.body?.deliveryAddress?.street === "string" ? req.body.deliveryAddress.street.trim() : "";
    const city = typeof req.body?.deliveryAddress?.city === "string" ? req.body.deliveryAddress.city.trim() : "";
    const postalCode = typeof req.body?.deliveryAddress?.postalCode === "string" ? req.body.deliveryAddress.postalCode.trim() : "";
    if (!street || !city || !postalCode || street.length > 160 || city.length > 80 || postalCode.length > 20) {
      return res.status(400).json({ message: "Enter a street, city, and postal code for delivery." });
    }
    deliveryAddress = { street, city, postalCode };
  }

  const totalAmount = Number(items.reduce((total, item) => total + item.lineTotal, 0).toFixed(2));
  try {
    const order = await HankookOrder.create({
      orderNumber: `HK-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`,
      customerId: req.hankookUser._id,
      customerName: req.hankookUser.name,
      customerEmail: req.hankookUser.email,
      phone,
      deliveryType,
      deliveryAddress,
      items,
      totalAmount,
      paymentMethod: deliveryType === "Delivery" ? "Cash on Delivery" : "Pay at Pickup",
    });
    return res.status(201).json({ message: "Your order has been placed.", order });
  } catch (error) {
    console.error("Hankook order creation failed:", error.message);
    return res.status(500).json({ message: "Unable to place your order right now." });
  }
});

router.get("/mine", requireHankookAuth, requireHankookRole("customer"), async (req, res) => {
  try {
    const orders = await HankookOrder.find({ customerId: req.hankookUser._id }).sort({ createdAt: -1 }).limit(50);
    return res.json({ orders });
  } catch (error) {
    console.error("Hankook customer order lookup failed:", error.message);
    return res.status(500).json({ message: "Unable to load your orders right now." });
  }
});

router.get("/admin/summary", requireHankookAuth, requireHankookRole("admin"), async (_req, res) => {
  try {
    const [orderCount, customerCount, openOrderCount, revenueResult] = await Promise.all([
      HankookOrder.countDocuments(),
      HankookUser.countDocuments({ role: "customer" }),
      HankookOrder.countDocuments({ status: { $nin: ["Completed", "Cancelled"] } }),
      HankookOrder.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
    ]);

    return res.json({
      orderCount,
      customerCount,
      openOrderCount,
      revenue: revenueResult[0]?.total || 0,
    });
  } catch (error) {
    console.error("Hankook admin summary failed:", error.message);
    return res.status(500).json({ message: "Unable to load the dashboard summary right now." });
  }
});

router.get("/admin/orders", requireHankookAuth, requireHankookRole("admin"), async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : "";
  if (status && !orderStatuses.includes(status)) {
    return res.status(400).json({ message: "Choose a valid order status." });
  }

  try {
    const filter = status ? { status } : {};
    const orders = await HankookOrder.find(filter).sort({ createdAt: -1 }).limit(200);
    return res.json({ orders, statuses: orderStatuses });
  } catch (error) {
    console.error("Hankook admin order lookup failed:", error.message);
    return res.status(500).json({ message: "Unable to load customer orders right now." });
  }
});

router.patch("/admin/orders/:id/status", requireHankookAuth, requireHankookRole("admin"), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "That order could not be found." });
  }
  if (!orderStatuses.includes(status)) {
    return res.status(400).json({ message: "Choose a valid order status." });
  }

  try {
    const order = await HankookOrder.findByIdAndUpdate(id, { status }, { returnDocument: "after", runValidators: true });
    if (!order) return res.status(404).json({ message: "That order could not be found." });
    return res.json({ order });
  } catch (error) {
    console.error("Hankook order status update failed:", error.message);
    return res.status(500).json({ message: "Unable to update that order right now." });
  }
});

router.get("/admin/customers", requireHankookAuth, requireHankookRole("admin"), async (_req, res) => {
  try {
    const [users, orderTotals] = await Promise.all([
      HankookUser.find({ role: "customer" }).select("name email createdAt").sort({ createdAt: -1 }).limit(500),
      HankookOrder.aggregate([
        { $group: { _id: "$customerId", orderCount: { $sum: 1 }, totalSpent: { $sum: "$totalAmount" } } },
      ]),
    ]);
    const totalsByCustomer = new Map(orderTotals.map((entry) => [entry._id.toString(), entry]));
    const customers = users.map((user) => {
      const totals = totalsByCustomer.get(user._id.toString());
      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        orderCount: totals?.orderCount || 0,
        totalSpent: totals?.totalSpent || 0,
      };
    });
    return res.json({ customers });
  } catch (error) {
    console.error("Hankook customer directory lookup failed:", error.message);
    return res.status(500).json({ message: "Unable to load customers right now." });
  }
});

export default router;
