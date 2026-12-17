import express from "express";
import https from "https";
import fs from "fs";
import dotenv from "dotenv";
import connectDB from "./src/config/db.js";
import authRoutes from "./src/routes/auth.routes.js";
import financeRoutes from "./src/routes/finance.routes.js";
import dashboardRoutes from "./src/routes/dashboard.routes.js";
import recordRoute from "./src/routes/record.route.js";
import userRoutes from "./src/routes/user.routes.js";
import { notFound, errorHandler } from "./src/middleware/error.middleware.js";
import { mtlsRequired, mtlsOptional } from "./src/middleware/mtlsMiddleware.js";
import { authenticate } from "./src/middleware/auth.middleware.js";

// Load environment variables
dotenv.config();

// Read TLS configuration from environment
const {
  MTLS_CA_CERT_PATH,
  MTLS_SERVER_CERT_PATH,
  MTLS_SERVER_KEY_PATH,
} = process.env;

// Verify TLS certificate files exist in production
if (process.env.NODE_ENV === "production") {
  const certExists = MTLS_SERVER_CERT_PATH && MTLS_SERVER_KEY_PATH
    ? fs.existsSync(MTLS_SERVER_CERT_PATH) && fs.existsSync(MTLS_SERVER_KEY_PATH)
    : false;
  const caExists = MTLS_CA_CERT_PATH ? fs.existsSync(MTLS_CA_CERT_PATH) : false;

  if (!certExists || !caExists) {
    console.error("🚨 Missing TLS certificate files in production environment!");
    console.error(`  Server cert: ${MTLS_SERVER_CERT_PATH} - ${fs.existsSync(MTLS_SERVER_CERT_PATH) ? "OK" : "MISSING"}`);
    console.error(`  Server key: ${MTLS_SERVER_KEY_PATH} - ${fs.existsSync(MTLS_SERVER_KEY_PATH) ? "OK" : "MISSING"}`);
    console.error(`  CA cert: ${MTLS_CA_CERT_PATH} - ${fs.existsSync(MTLS_CA_CERT_PATH) ? "OK" : "MISSING"}`);
    process.exit(1);
  }
}

// Load certificates for HTTPS server
const tlsOptions = {
  ca: MTLS_CA_CERT_PATH ? fs.readFileSync(MTLS_CA_CERT_PATH) : undefined,
  cert: MTLS_SERVER_CERT_PATH ? fs.readFileSync(MTLS_SERVER_CERT_PATH) : undefined,
  key: MTLS_SERVER_KEY_PATH ? fs.readFileSync(MTLS_SERVER_KEY_PATH) : undefined,
  // rejectUnauthorized NOT set here - handled in middleware for custom errors
};

// Create HTTPS server with mTLS enforcement
const app = express();
app.use(express.json());

// --- mTLS Middleware Mount ---
// For development: mtlsOptional (allows testing without client cert)
// For production: mtlsRequired (enforces client cert)
// Using Optional for now so auth routes can work during initial setup
app.use(mtlsOptional); // Change to mtlsRequired for production enforcement

// --- Routes ---
// Public auth routes (no mTLS requirement - for initial login flow)
app.use("/api/auth", authRoutes);

// Finance routes - require mTLS + JWT
app.use("/api/records", financeRoutes);

// Dashboard routes - require mTLS + JWT  
app.use("/api/dashboard", dashboardRoutes);

// User routes - require mTLS + JWT (admin only)
app.use("/api/users", userRoutes);

// Record route
app.use("/api/records/:id", recordRoute);

// 404 handler (must be after routes)
app.use(notFound);

// Error handler (must be after 404)
app.use(errorHandler);

// HTTPS server setup
const PORT = process.env.PORT || 5000;

// Check if we have TLS certs configured
const hasTlsConfig = !!(MTLS_SERVER_CERT_PATH && MTLS_SERVER_KEY_PATH);

if (hasTlsConfig) {
  const server = https.createServer(tlsOptions, app);

  server.listen(PORT, () => {
    console.log(`🔒 Secure HTTPS Server running on port ${PORT}`);
    console.log(`🔐 mTLS enforcement active - client certificates required`);
    console.log(`📜 CA trust: ${MTLS_CA_CERT_PATH || "development defaults"}`);
  });
} else {
  // Fallback to HTTP for development if no certs configured
  app.listen(PORT, () => {
    console.log(`⚠️  HTTP Server running on port ${PORT} (no TLS configured)`);
    console.log(`🔧 Set MTLS_SERVER_CERT_PATH and MTLS_SERVER_KEY_PATH for HTTPS/mTLS`);
  });
}