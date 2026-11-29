import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import HankookUser from "../models/HankookUser.js";
import {
  getHankookJwtSecret,
  HankookAuthConfigurationError,
  isHankookDatabaseReady,
  requireHankookAuth,
} from "../middleware/hankookAuth.js";

const router = Router();

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function issueToken(user, secret) {
  return jwt.sign({ sub: user._id.toString() }, secret, {
    expiresIn: "12h",
    issuer: "hankook-city",
  });
}

function unavailableResponse(res) {
  if (!isHankookDatabaseReady()) {
    res.status(503).json({ message: "Hankook accounts are unavailable until MongoDB is connected." });
    return true;
  }
  return false;
}

router.post("/register", async (req, res) => {
  if (unavailableResponse(res)) return;

  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (name.length < 2 || name.length > 80) {
    return res.status(400).json({ message: "Enter a name between 2 and 80 characters." });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ message: "Your password must be at least 8 characters and no more than 72 bytes." });
  }

  let secret;
  try {
    secret = getHankookJwtSecret();
  } catch (error) {
    if (error instanceof HankookAuthConfigurationError) {
      return res.status(503).json({ message: error.message });
    }
    throw error;
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await HankookUser.create({ name, email, passwordHash, role: "customer" });
    return res.status(201).json({ token: issueToken(user, secret), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with that email already exists." });
    }
    console.error("Hankook customer registration failed:", error.message);
    return res.status(500).json({ message: "Unable to create your account right now." });
  }
});

router.post("/login", async (req, res) => {
  if (unavailableResponse(res)) return;

  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || !password) {
    return res.status(400).json({ message: "Enter your email and password." });
  }

  let secret;
  try {
    secret = getHankookJwtSecret();
  } catch (error) {
    if (error instanceof HankookAuthConfigurationError) {
      return res.status(503).json({ message: error.message });
    }
    throw error;
  }

  try {
    const user = await HankookUser.findOne({ email }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    return res.json({ token: issueToken(user, secret), user: publicUser(user) });
  } catch (error) {
    console.error("Hankook sign-in failed:", error.message);
    return res.status(500).json({ message: "Unable to sign in right now." });
  }
});

router.get("/me", requireHankookAuth, (req, res) => {
  res.json({ user: publicUser(req.hankookUser) });
});

export default router;
