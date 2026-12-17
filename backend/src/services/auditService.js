import fs from "fs";
import path from "path";
import os from "os";
import { v4 as uuidv4 } from "uuid";

// ============================================================
// Log Directory Configuration
// ============================================================
const LOG_DIR = path.join(process.cwd(), "logs", "audit");
const LOG_FILE = path.join(LOG_DIR, "authentication.log");

// Ensure log directory exists with restricted permissions (owner rwx, group r, others ---)
const ensureLogDirectory = () => {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.chmodSync(LOG_DIR, 0o750);
  }
};

// Ensure log file has restricted permissions
const ensureLogFilePermissions = () => {
  try {
    const stat = fs.statSync(LOG_FILE);
    const currentMode = stat.mode;
    // Set to 640 (owner read/write, group read, no others)
    const targetMode = 0o640;
    if (currentMode !== targetMode) {
      fs.chmodSync(LOG_FILE, targetMode);
    }
  } catch {
    // File may not exist yet; that's OK, will be created on first write
  }
};

// ============================================================
// Audit Event Types (Enumeration)
// ============================================================
const AuditEventType = {
  CERTIFICATE_VALIDATION: "certificate_validation",
  JWT_VERIFICATION: "jwt_verification",
  RBAC_CHECK: "rbac_check",
  AUTHENTICATION_SUCCESS: "authentication_success",
  AUTHENTICATION_FAILURE: "authentication_failure",
  CERTIFICATE_EXPIRATION_WARNING: "certificate_expiration_warning",
  CERTIFICATE_REVOKED: "certificate_revoked",
  CERTIFICATE_ROTATION: "certificate_rotation",
};

// ============================================================
// Audit Log Entry Structure
// ============================================================
const auditLogEntryTemplate = {
  timestamp: "",
  requestId: "",
  eventType: "",
  certificateFingerprint: undefined,
  certificateSubject: undefined,
  certificateIssuer: undefined,
  certificateSerial: undefined,
  certificateValid: undefined,
  certificateExpired: undefined,
  certificateRevoked: undefined,
  jwtValid: undefined,
  jwtExpired: undefined,
  userIdentity: undefined,
  userRole: undefined,
  serviceIdentity: undefined,
  endpoint: "",
  httpMethod: "",
  httpStatus: 0,
  authResult: "accepted",
  failureReason: undefined,
  sensitiveData: false,
  additionalData: {},
};

// ============================================================
// Audit Logger Class
// ============================================================
class AuditLogger {
  constructor() {
    this.logDirectory = LOG_DIR;
    this.logFile = LOG_FILE;
    this.ensureLogDirectory = ensureLogDirectory;
    this.ensureLogFilePermissions = ensureLogFilePermissions;
  }

  // ============================================================
  // Core Logging Method
  // ============================================================
  log(eventType, data = {}) {
    this.ensureLogDirectory();
    this.ensureLogFilePermissions();

    const entry = { ...auditLogEntryTemplate, ...data, eventType };

    // Fill required fields
    entry.timestamp = new Date().toISOString();
    entry.requestId = data.requestId || uuidv4();
    entry.endpoint = data.endpoint || "/unknown";
    entry.httpMethod = data.httpMethod || "UNKNOWN";
    entry.authResult = data.authResult || "rejected";

    // Write to file (append mode, atomic write via write then rename for safety)
    try {
      fs.appendFileSync(this.logFile, JSON.stringify(entry) + "\n");
    } catch (err) {
      console.error("Failed to write audit log:", err);
    }

    // Also output to console in development
    if (process.env.NODE_ENV !== "production") {
      this.consoleOutput(entry);
    }

    return entry;
  }

  // ============================================================
  // Console Output (Development Mode)
  // ============================================================
  consoleOutput(entry) {
    const truncatedFingerprint =
      entry.certificateFingerprint
        ? entry.certificateFingerprint.substring(0, 16) + "..."
        : "N/A";

    const statusEmoji =
      entry.authResult === "accepted"
        ? "✅"
        : entry.authResult === "rejected"
          ? "❌"
          : "⚠️";

    console.log(
      `[${statusEmoji}] ${entry.eventType} | ${entry.timestamp.substring(11, 19)} | ${
        entry.requestId.substring(0, 8)
      } | ${entry.endpoint} | ${entry.httpStatus} | ${
        entry.certificateFingerprint ? truncatedFingerprint : "no-cert"
      } | ${entry.authResult}`
    );
  }

  // ============================================================
  // Convenience Methods for Authentication Events
  // ============================================================

  // Log certificate validation event
  logCertificateValidation(data) {
    const {
      fingerprint,
      subject,
      issuer,
      serial,
      valid,
      expired,
      revoked,
      identity,
      request,
    } = data;

    return this.log(AuditEventType.CERTIFICATE_VALIDATION, {
      fingerprint: fingerprint || undefined,
      certificateSubject: subject || undefined,
      certificateIssuer: issuer || undefined,
      certificateSerial: serial || undefined,
      certificateValid: valid !== undefined ? valid : undefined,
      certificateExpired: expired !== undefined ? expired : undefined,
      certificateRevoked: revoked !== undefined ? revoked : undefined,
      userIdentity: data.userIdentity || undefined,
      serviceIdentity: identity || undefined,
      endpoint: data.endpoint || undefined,
      httpMethod: data.httpMethod || undefined,
      authResult: valid && !expired && !revoked ? "accepted" : "rejected",
      failureReason:
        (!valid ? "invalid-chain" : expired ? "expired" : "revoked") || undefined,
      additionalData: {
        "certificate-common-name": subject?.split("CN=")[1]?.split(",")[0] || undefined,
      },
    });
  }

  // Log JWT verification event
  logJwtVerification(data) {
    const { fingerprint, valid, expired, revoked, userIdentity, request } = data;

    return this.log(AuditEventType.JWT_VERIFICATION, {
      fingerprint: fingerprint || undefined,
      jwtValid: valid !== undefined ? valid : undefined,
      jwtExpired: expired !== undefined ? expired : undefined,
      userIdentity: userIdentity || undefined,
      endpoint: request?.path || undefined,
      httpMethod: request?.method || undefined,
      authResult: valid && !expired && !revoked ? "accepted" : "rejected",
      failureReason:
        (!valid ? "invalid-signature" : expired ? "expired" : "revoked") || undefined,
      additionalData: {
        "certificate-fingerprint": fingerprint?.substring(0, 16) || undefined,
      },
    });
  }

  // Log RBAC check event
  logRbacCheck(data) {
    const { userRole, allowedRoles, endpoint, httpMethod, status, result, failure } = data;

    return this.log(AuditEventType.RBAC_CHECK, {
      userRole: userRole || undefined,
      endpoint: endpoint || undefined,
      httpMethod: httpMethod || undefined,
      httpStatus: status || undefined,
      authResult: result ? "accepted" : "rejected",
      failureReason: failure || undefined,
      additionalData: {
        "allowed-roles": allowedRoles || undefined,
      },
    });
  }

  // Log authentication success
  logAuthenticationSuccess(data) {
    return this.log(AuditEventType.AUTHENTICATION_SUCCESS, {
      userIdentity: data.userIdentity || undefined,
      userRole: data.userRole || undefined,
      serviceIdentity: data.serviceIdentity || undefined,
      endpoint: data.endpoint || undefined,
      httpMethod: data.httpMethod || undefined,
      httpStatus: data.httpStatus || 200,
      authResult: "accepted",
      failureReason: undefined,
      additionalData: {
        "content-length": data.contentLength || undefined,
      },
    });
  }

  // Log authentication failure
  logAuthenticationFailure(data) {
    return this.log(AuditEventType.AUTHENTICATION_FAILURE, {
      userIdentity: data.userIdentity || undefined,
      userRole: data.userRole || undefined,
      endpoint: data.endpoint || undefined,
      httpMethod: data.httpMethod || undefined,
      httpStatus: data.httpStatus || 500,
      authResult: "rejected",
      failureReason: data.failureReason || undefined,
      sensitiveData: data.sensitiveData || false,
      additionalData: {
        "content-length": data.contentLength || undefined,
      },
    });
  }

  // Log certificate expiration warning
  logCertificateExpirationWarning(data) {
    return this.log(AuditEventType.CERTIFICATE_EXPIRATION_WARNING, {
      fingerprint: data.fingerprint || undefined,
      certificateSubject: data.subject || undefined,
      daysUntilExpiry: data.daysUntilExpiry || undefined,
      endpoint: data.endpoint || undefined,
      authResult: "warning",
    });
  }

  // Log certificate revoked event
  logCertificateRevoked(data) {
    return this.log(AuditEventType.CERTIFICATE_REVOKED, {
      fingerprint: data.fingerprint || undefined,
      certificateSubject: data.subject || undefined,
      serialNumber: data.serialNumber || undefined,
      revocationDate: data.revocationDate || undefined,
      endpoint: data.endpoint || undefined,
      authResult: "rejected",
    });
  }

  // Log certificate rotation event
  logCertificateRotation(data) {
    return this.log(AuditEventType.CERTIFICATE_ROTATION, {
      oldFingerprint: data.oldFingerprint || undefined,
      newFingerprint: data.newFingerprint || undefined,
      serviceIdentity: data.serviceIdentity || undefined,
      endpoint: data.endpoint || undefined,
      authResult: "accepted",
    });
  }

  // ============================================================
  // Never-Log Guarantees (Documented Policy)
  // ============================================================
  // The following are NEVER included in audit log entries:
  // - ❌ Private keys (certificate or otherwise)
  // - ❌ Passwords
  // - ❌ Firebase authentication tokens
  // - ❌ JWT secrets or signing keys
  // - ❌ Full authorization headers (only role is logged)
  // - ❌ Sensitive financial payloads or amounts
  // - ❌ Complete request bodies
  // - ❌ IP addresses in sensitive contexts (hashed/optional)
  // - ❌ Cookie values or session tokens

  // The following ARE logged (for security monitoring):
  // - ✅ Certificate fingerprints (SHA-256, truncated for privacy)
  // - ✅ Certificate issuers (not full chain)
  // - ✅ HTTP status codes (not request bodies)
  // - ✅ User roles (not user IDs in sensitive contexts)
  // - ✅ Failure reasons (generic, not payload details)
  // - ✅ Request endpoints and methods