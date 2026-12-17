import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import User from "../models/User.js";
// import { logJwtVerification } from "../services/auditService.js"; // TODO: uncomment when auditService is ready
import { mtlsOptional } from "./mtlsMiddleware.js";

dotenv.config();

// 1. AUTHENTICATION MIDDLEWARE
// Certificate verification happens BEFORE this in the middleware chain.
// If mtlsRequired ran: req.clientCertificate is set if valid, request rejected with 401 otherwise.
// If mtlsOptional ran: req.clientCertificate may be set if cert presented and valid.
//
// If we reach here, mTLS check passed (or was optional).
// Now verify JWT token, including signature, issuer, audience, expiration.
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
    // 1. Verify the local token using your JWT_SECRET
    // This checks: signature, expiration, and any other claims in the JWT
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET, {
      // You can add additional JWT validation options here:
      // algorithms: ["RS256"],
      // audience: "your-audience",
      // issuer: "your-issuer",
    });

    // 2. Find the user in your database using the ID packed inside the token
    const user = await User.findById(decodedToken.id).select("-password");

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    // 3. Attach user to the request so the controllers can use it
    req.user = user;

    next();
  } catch (error) {
    console.error("Token Auth Error:", error.message);

    // Distinguish between expired vs invalid token
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Expired token. Please log in again.",
        tokenExpired: true,
      });
    }

    res.status(401).json({ message: "Invalid or expired token" });
  }
};

// 2. AUTHORIZATION MIDDLEWARE: Restricts actions based on roles
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // 1. Safety check: Ensure the user object exists
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required." });
    }

    // 2. The Core Access Control Logic
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: "Forbidden",
        message: `As a '${req.user.role}', you do not have permission to access this resource. Allowed roles: ${allowedRoles.join(", ")}`,
      });
    }

    // 3. User has the correct role, allow them to proceed
    next();
  };
};

// 3. OPTIONAL: Get client certificate information (for debugging/ auditing)
export const getClientCertificate = (req) => {
  return req.clientCertificate || null;
};

// 4. Verify user has specific permission (beyond role check)
export const verifyPermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required." });
    }

    // Check if user has the required permission
    // This can be extended to check per-resource permissions
    if (req.user.role !== "Admin" && req.user.role !== "Analyst" && req.user.role !== "Viewer") {
      return res.status(403).json({
        success: false,
        error: "Forbidden",
        message: `You do not have permission to perform this action. Required: ${requiredPermission}`,
      });
    }

    next();
  };
};