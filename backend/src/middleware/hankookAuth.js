import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import HankookUser from "../models/HankookUser.js";

export class HankookAuthConfigurationError extends Error {}

export function getHankookJwtSecret() {
  const secret = process.env.HANKOOK_JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new HankookAuthConfigurationError(
      "Set HANKOOK_JWT_SECRET to a unique secret of at least 32 characters."
    );
  }
  return secret;
}

export function isHankookDatabaseReady() {
  return mongoose.connection.readyState === 1;
}

export async function requireHankookAuth(req, res, next) {
  if (!isHankookDatabaseReady()) {
    return res.status(503).json({ message: "Hankook accounts are unavailable until MongoDB is connected." });
  }

  const match = /^Bearer ([^\s]+)$/.exec(req.get("authorization") || "");
  if (!match) {
    return res.status(401).json({ message: "Sign in to continue." });
  }

  try {
    const payload = jwt.verify(match[1], getHankookJwtSecret(), { issuer: "hankook-city" });
    if (typeof payload !== "object" || typeof payload.sub !== "string") {
      return res.status(401).json({ message: "Your session is invalid. Please sign in again." });
    }

    const user = await HankookUser.findById(payload.sub).select("name email role createdAt");
    if (!user) {
      return res.status(401).json({ message: "Your account could not be found. Please sign in again." });
    }

    req.hankookUser = user;
    return next();
  } catch (error) {
    if (error instanceof HankookAuthConfigurationError) {
      return res.status(503).json({ message: error.message });
    }
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ message: "Your session has expired. Please sign in again." });
    }

    console.error("Hankook authentication failed:", error.message);
    return res.status(500).json({ message: "Unable to verify your account right now." });
  }
}

export function requireHankookRole(role) {
  return (req, res, next) => {
    if (!req.hankookUser) {
      return res.status(401).json({ message: "Sign in to continue." });
    }
    if (req.hankookUser.role !== role) {
      return res.status(403).json({ message: "You do not have permission to access this page." });
    }
    return next();
  };
}
