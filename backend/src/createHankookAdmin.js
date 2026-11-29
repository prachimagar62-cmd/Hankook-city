import bcrypt from "bcrypt";
import mongoose from "mongoose";
import HankookUser from "./models/HankookUser.js";
import { getHankookJwtSecret } from "./middleware/hankookAuth.js";

const email = typeof process.env.HANKOOK_ADMIN_EMAIL === "string"
  ? process.env.HANKOOK_ADMIN_EMAIL.trim().toLowerCase()
  : "";
const name = typeof process.env.HANKOOK_ADMIN_NAME === "string"
  ? process.env.HANKOOK_ADMIN_NAME.trim()
  : "Hankook City Admin";
const password = process.env.HANKOOK_ADMIN_PASSWORD || "";

try {
  getHankookJwtSecret();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set a valid HANKOOK_ADMIN_EMAIL before provisioning an admin.");
  }
  if (name.length < 2 || name.length > 80) {
    throw new Error("HANKOOK_ADMIN_NAME must be between 2 and 80 characters.");
  }
  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("HANKOOK_ADMIN_PASSWORD must be at least 12 characters and no more than 72 bytes.");
  }

  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/gymshark");
  const passwordHash = await bcrypt.hash(password, 12);
  await HankookUser.findOneAndUpdate(
    { email },
    { $set: { name, passwordHash, role: "admin" } },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  console.log(`Hankook City admin provisioned for ${email}.`);
} catch (error) {
  console.error("Hankook admin provisioning failed:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
