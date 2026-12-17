import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import User from "../models/User.js";
import { mtlsOptional } from "./mtlsMiddleware.js";

dotenv.config();

export const authenticate = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  try {
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decodedToken.id).select("-password");

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Token Auth Error:", error.message);

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Expired token. Please log in again.",
        tokenExpired: true,
      });
    }

    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required." });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: "Forbidden",
        message: `As a '${req.user.role}', you do not have permission to access this resource. Allowed roles: ${allowedRoles.join(", ")}`,
      });
    }

    next();
  };
};

export const getClientCertificate = (req) => {
  return req.clientCertificate || null;
};

export const verifyPermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required." });
    }

    if (
      req.user.role !== "Admin" &&
      req.user.role !== "Analyst" &&
      req.user.role !== "Viewer"
    ) {
      return res.status(403).json({
        success: false,
        error: "Forbidden",
        message: `You do not have permission to perform this action. Required: ${requiredPermission}`,
      });
    }

    next();
  };
};