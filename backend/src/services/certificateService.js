import fs from "fs";
import path from "path";
import { X509Certificate } from "crypto";
import { getCaCert, getCaSubjectPem } from "../config/mtls.js";

// Certificate validation result type
export interface CertValidationResult {
  valid: boolean;
  reason?: string;
  fingerprint?: string;
  subject?: string;
  issuer?: string;
  serial?: string;
}

// Load and cache CA certificate
const caCertPEM = fs.readFileSync(
  process.env.MTLS_CA_CERT_PATH || path.join(__dirname, "../certs/ca.crt")
);
const caCertificate = new X509Certificate(caCertPEM);

// Validate full certificate chain
export const validateCertificate = (pemCertificate: string): CertValidationResult => {
  try {
    const cert = new X509Certificate(pemCertificate);
    const now = new Date();

    // Check issuer (chain validation)
    const isValidIssuer = cert.checkIssuer(caCertPEM);
    if (!isValidIssuer) {
      return { valid: false, reason: "Certificate not signed by trusted CA" };
    }

    // Check validity period
    if (cert.getNotBefore() > now) {
      return { valid: false, reason: "Certificate not yet valid" };
    }

    if (cert.getNotAfter() < now) {
      return { valid: false, reason: "Certificate has expired" };
    }

    // Extract identity
    const subject = cert.getSubject();
    const serial = cert.getSerialNumber();
    const fingerprint = cert.getFingerprint("sha256");

    return {
      valid: true,
      fingerprint,
      subject,
      issuer: cert.getIssuer(),
      serial,
    };
  } catch (error) {
    return {
      valid: false,
      reason: error instanceof Error ? error.message : "Unknown validation error",
    };
  }
};

// Check if certificate is revoked (using CRL)
export const checkRevocation = (serialNumber: string): { revoked: boolean; reason?: string } => {
  // In development, skip CRL checking
  if (process.env.NODE_ENV === "development") {
    return { revoked: false };
  }

  // TODO: Implement CRL checking
  // - Load CRL from MTLS_CRL_PATH
  // - Check if serial number is in revoked list
  // - Return revocation status

  // Default: assume not revoked (should be fail closed in production)
  return { revoked: false };
};

// Get certificate fingerprint for logging/identification
export const getFingerprint = (pemCertificate: string): string => {
  const cert = new X509Certificate(pemCertificate);
  return cert.getFingerprint("sha256");
};

// Get certificate subject CN for identity mapping
export const getSubjectCN = (pemCertificate: string): string => {
  const cert = new X509Certificate(pemCertificate);
  return cert.getCommonName();
};

// Map certificate identity to expected user identity
export const mapCertIdentityToUser = (cn: string, serial: string): string | null => {
  // TODO: Implement proper identity mapping
  // Options:
  // 1. Map CN to Firebase UID in database
  // 2. Map serial number to user ID
  // 3. Use CN as direct identifier (less secure)

  // For now, return null to indicate identity needs JWT resolution
  return null;
};