import fs from "fs";
import path from "path";

// Load Root CA certificate at startup
const CA_PATH =
  process.env.MTLS_CA_CERT_PATH || path.join(__dirname, "../certs/ca.crt");
const caCert = fs.readFileSync(CA_PATH);

// Export CA cert PEM for middleware use
export const getCaCert = () => caCert;

// Export CA subject PEM for identity comparison
export const getCaSubjectPem = () => {
  const crypto = require("crypto");
  return crypto.createPublicKey(caCert).export({ type: "spki", format: "pem" });
};

// mTLS validation options export
export const mtlsOptions = {
  ca: caCert,
  rejectUnauthorized: true, // Fail closed - default strict mode
  // Note: We handle client cert verification manually in middleware
  // to capture detailed audit logs and custom error messages
};
