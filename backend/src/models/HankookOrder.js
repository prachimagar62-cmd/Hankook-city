import { Schema, model } from "mongoose";

const orderItemSchema = new Schema(
  {
    dishId: { type: String, required: true },
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 20 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const hankookOrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: "HankookUser", required: true, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    deliveryType: { type: String, enum: ["Delivery", "Pickup"], required: true },
    deliveryAddress: {
      street: { type: String, trim: true },
      city: { type: String, trim: true },
      postalCode: { type: String, trim: true },
    },
    items: { type: [orderItemSchema], required: true, validate: [(items) => items.length > 0, "An order needs at least one dish."] },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ["Cash on Delivery", "Pay at Pickup"], required: true },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Preparing", "Ready for pickup", "Completed", "Cancelled"],
      default: "Pending",
      index: true,
    },
  },
  { timestamps: true, collection: "hankook_orders" }
);

const HankookOrder = model("HankookOrder", hankookOrderSchema);
export default HankookOrder;
